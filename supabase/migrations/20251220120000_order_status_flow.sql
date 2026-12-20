/*
  # 订单状态流转闭环（发货 / 完成 / 取消 + 库存回滚）

  背景：checkout_from_cart 能下单并扣减库存，但此后订单状态永远停在 pending——
  用户看不到进展、管理员没有发货入口、取消订单也不退库存（库存被永久占用）。
  本迁移补齐状态机、时间线字段与三个受控 RPC，让订单从下单到完结全程闭环。

  ## Changes Made

  ### 1. orders 增加时间线字段
    - shipped_at / completed_at / cancelled_at：各阶段时间戳，前端据此画进度
    - admin_note：管理员操作备注（如发货物流单号）

  ### 2. RLS
    - 管理员可查看全部订单及其明细（用户仍只能看自己的，两条 SELECT 策略 OR 关系）

  ### 3. 三个 SECURITY DEFINER RPC（函数内强制鉴权，不信任前端）
    - cancel_order(p_order_id)：用户取消自己的 pending/paid 订单，并回滚库存
    - confirm_receipt(p_order_id)：用户确认收货 shipped → completed
    - admin_update_order_status(p_order_id, p_status, p_note)：管理员推进状态

  ### 4. 状态机（拒绝跳跃与回退）
    pending  → shipped | cancelled
    paid     → shipped | cancelled
    shipped  → completed
    completed / cancelled 为终态

  库存回滚仅在 cancelled 时执行；行锁 + 终态校验保证同一订单只回滚一次。

  幂等：ALTER ... ADD COLUMN IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS，
  可安全重复执行。
*/

-- ============================================================
-- 1. 订单时间线字段
-- ============================================================
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note text;

-- ============================================================
-- 2. 管理员可查看全部订单 / 明细
-- ============================================================
DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
CREATE POLICY "Admins can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can view all order items" ON order_items;
CREATE POLICY "Admins can view all order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- ============================================================
-- 3. 公共内部函数：按状态机判定迁移是否合法
-- ============================================================
CREATE OR REPLACE FUNCTION public.order_status_can_transition(
  p_from text,
  p_to text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_from IN ('pending', 'paid') AND p_to IN ('shipped', 'cancelled') THEN true
    WHEN p_from = 'shipped' AND p_to = 'completed' THEN true
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.order_status_can_transition(text, text) FROM PUBLIC;

-- ============================================================
-- 4. 内部函数：取消订单时回滚库存（只由上面两个 RPC 调用）
-- ============================================================
CREATE OR REPLACE FUNCTION public._restore_order_stock(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item record;
BEGIN
  FOR v_item IN
    SELECT product_id, quantity FROM order_items WHERE order_id = p_order_id
  LOOP
    UPDATE agricultural_supplies
    SET stock_quantity = COALESCE(stock_quantity, 0) + v_item.quantity
    WHERE id = v_item.product_id;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public._restore_order_stock(uuid) FROM PUBLIC;

-- ============================================================
-- 5. 用户取消订单（pending / paid），回滚库存
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  -- 行锁：防止并发取消/发货交错
  SELECT user_id, status INTO v_owner, v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF v_owner <> v_uid THEN
    RAISE EXCEPTION '无权操作该订单';
  END IF;
  IF v_status NOT IN ('pending', 'paid') THEN
    RAISE EXCEPTION '当前状态（%）不可取消，仅未发货订单可取消', v_status;
  END IF;

  PERFORM public._restore_order_stock(p_order_id);

  UPDATE orders
  SET status = 'cancelled', cancelled_at = now(), updated_at = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid) TO authenticated;

-- ============================================================
-- 6. 用户确认收货（shipped → completed）
-- ============================================================
CREATE OR REPLACE FUNCTION public.confirm_receipt(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  SELECT user_id, status INTO v_owner, v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF v_owner <> v_uid THEN
    RAISE EXCEPTION '无权操作该订单';
  END IF;
  IF v_status <> 'shipped' THEN
    RAISE EXCEPTION '仅配送中的订单可确认收货（当前：%）', v_status;
  END IF;

  UPDATE orders
  SET status = 'completed', completed_at = now(), updated_at = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_receipt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_receipt(uuid) TO authenticated;

-- ============================================================
-- 7. 管理员推进状态（含发货 / 完成 / 取消）
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_status   text,
  p_note     text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin     uuid := auth.uid();
  v_is_admin  boolean;
  v_status    text;
BEGIN
  IF v_admin IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  -- 管理员身份二次校验（不信任前端）
  SELECT EXISTS(SELECT 1 FROM admin_users WHERE user_id = v_admin) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION '无订单管理权限';
  END IF;

  IF p_status NOT IN ('shipped', 'completed', 'cancelled') THEN
    RAISE EXCEPTION '目标状态无效';
  END IF;

  -- 行锁 + 状态机校验
  SELECT status INTO v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF NOT public.order_status_can_transition(v_status, p_status) THEN
    RAISE EXCEPTION '不允许从「%」变更为「%」', v_status, p_status;
  END IF;

  -- 取消需回滚库存
  IF p_status = 'cancelled' THEN
    PERFORM public._restore_order_stock(p_order_id);
  END IF;

  UPDATE orders
  SET status       = p_status,
      admin_note   = CASE WHEN p_note IS NULL THEN admin_note ELSE btrim(p_note) END,
      shipped_at   = CASE WHEN p_status = 'shipped' THEN now() ELSE shipped_at END,
      completed_at = CASE WHEN p_status = 'completed' THEN now() ELSE completed_at END,
      cancelled_at = CASE WHEN p_status = 'cancelled' THEN now() ELSE cancelled_at END,
      updated_at   = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(uuid, text, text) TO authenticated;

-- 说明：状态机校验函数在 public schema 下供 SECURITY DEFINER 函数调用；
-- 已 REVOKE PUBLIC，仅函数所有者/管理员角色可执行，前端无法直接调用绕过状态机。
