/*
  # 维修工单闭环：修复越权 + 管理员派单 + 状态流转 + 自动通知

  背景：用户能提交维修工单（repair_orders，status=matching），追踪页也能展示状态，
  但存在两个问题：
  1) RLS 允许用户 UPDATE 自己的工单全部字段 —— 用户可把自己工单直接改成 completed，
     与原实名认证自批同一类越权漏洞；
  2) 管理员没有任何派单/推进状态的入口，工单永远停在 matching。
  本迁移收回越权、补齐受控状态流转，并接入站内信通知。

  ## Changes Made

  ### 1. Security
    - 删除「Users can update own repair orders」策略，用户只能查看/创建工单
    - 管理员查看全部工单：复用 admin_users 白名单
    - 所有状态变更走 SECURITY DEFINER RPC，函数内二次鉴权

  ### 2. 状态机
    - matching → accepted（派单）→ in_progress（上门）→ completed（完成）
    - 任意非终态可 → cancelled（取消）
    - 终态不可回退；行锁 FOR UPDATE 防并发

  ### 3. 自动通知 + 进度
    - 状态变更触发器写 repair 通知（带维修类型 + 师傅姓名）
    - 同时写一条 repair_progress_updates，追踪页时间线可见

  ### 4. 通知扩展
    - notifications.type CHECK 增加 'repair'
    - notifications 增加 related_repair_id 列

  幂等：全部 CREATE IF NOT EXISTS / OR REPLACE / DROP IF EXISTS，可安全重复执行。
*/

-- ============================================================
-- 1. 收回用户 UPDATE 越权 + 管理员查看策略
-- ============================================================
DROP POLICY IF EXISTS "Users can update own repair orders" ON repair_orders;

DROP POLICY IF EXISTS "Admins can view all repair orders" ON repair_orders;
CREATE POLICY "Admins can view all repair orders"
  ON repair_orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- 进度表管理员可读
DROP POLICY IF EXISTS "Admins can view all repair progress" ON repair_progress_updates;
CREATE POLICY "Admins can view all repair progress"
  ON repair_progress_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- ============================================================
-- 2. 扩展 notifications 支持维修类型
-- ============================================================
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('order', 'verification', 'system', 'rental', 'repair'));
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_repair_id uuid;

-- ============================================================
-- 3. 状态机校验
-- ============================================================
CREATE OR REPLACE FUNCTION public.repair_status_can_transition(p_from text, p_to text)
RETURNS boolean
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_from = p_to THEN false
    WHEN p_from = 'matching'    AND p_to IN ('accepted', 'cancelled') THEN true
    WHEN p_from = 'accepted'    AND p_to IN ('in_progress', 'cancelled') THEN true
    WHEN p_from = 'in_progress' AND p_to IN ('completed', 'cancelled') THEN true
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.repair_status_can_transition(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.repair_status_can_transition(text, text) TO authenticated;

-- ============================================================
-- 4. 管理员推进工单状态（含派单）
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_repair_order(
  p_order_id uuid,
  p_status text,
  p_technician_id uuid DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_old   text;
  v_tech  text;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM admin_users WHERE user_id = v_uid) THEN
    RAISE EXCEPTION '无维修工单管理权限';
  END IF;
  IF p_status NOT IN ('accepted', 'in_progress', 'completed', 'cancelled') THEN
    RAISE EXCEPTION '无效的目标状态';
  END IF;

  SELECT status INTO v_old FROM repair_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '工单不存在';
  END IF;
  IF NOT repair_status_can_transition(v_old, p_status) THEN
    RAISE EXCEPTION '不允许从 % 变更为 %', v_old, p_status;
  END IF;

  -- 派单时必须选技师
  IF p_status = 'accepted' AND p_technician_id IS NULL THEN
    RAISE EXCEPTION '派单时必须选择维修师傅';
  END IF;
  IF p_technician_id IS NOT NULL THEN
    SELECT name INTO v_tech FROM technicians WHERE id = p_technician_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION '维修师傅不存在';
    END IF;
  END IF;

  UPDATE repair_orders
  SET status = p_status,
      technician_id = COALESCE(p_technician_id, technician_id),
      estimated_arrival = CASE WHEN p_status = 'accepted' THEN now() + interval '1 day' ELSE estimated_arrival END,
      actual_arrival = CASE WHEN p_status = 'in_progress' THEN now() ELSE actual_arrival END,
      completion_time = CASE WHEN p_status = 'completed' THEN now() ELSE completion_time END,
      updated_at = now()
  WHERE id = p_order_id;

  -- 写进度记录
  INSERT INTO repair_progress_updates (order_id, status, message)
  VALUES (
    p_order_id,
    p_status,
    COALESCE(NULLIF(btrim(p_note), ''),
      CASE p_status
        WHEN 'accepted' THEN '已为您匹配维修师傅，即将上门'
        WHEN 'in_progress' THEN '维修师傅已上门，正在检修'
        WHEN 'completed' THEN '维修已完成'
        WHEN 'cancelled' THEN '工单已取消'
        ELSE '状态已更新'
      END)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_repair_order(uuid, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_repair_order(uuid, text, uuid, text) TO authenticated;

-- ============================================================
-- 5. 用户取消自己的未完成工单
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_repair_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
  v_old text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  SELECT status INTO v_old
  FROM repair_orders
  WHERE id = p_order_id AND user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '工单不存在或不属于您';
  END IF;
  IF v_old NOT IN ('matching', 'accepted') THEN
    RAISE EXCEPTION '当前状态不可自行取消，请联系客服';
  END IF;

  UPDATE repair_orders
  SET status = 'cancelled', updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO repair_progress_updates (order_id, status, message)
  VALUES (p_order_id, 'cancelled', '用户主动取消工单');
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_repair_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_repair_order(uuid) TO authenticated;

-- ============================================================
-- 6. 状态变更 → 自动写维修通知
-- ============================================================
CREATE OR REPLACE FUNCTION public._notify_repair_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title   text;
  v_content text;
  v_tech    text;
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.technician_id IS NOT NULL THEN
    SELECT name INTO v_tech FROM technicians WHERE id = NEW.technician_id;
  END IF;

  CASE NEW.status
    WHEN 'accepted' THEN
      v_title := '维修师傅已接单';
      v_content := '您的「' || NEW.machinery_type || '」维修工单已派单'
        || CASE WHEN v_tech IS NOT NULL THEN '，师傅：' || v_tech ELSE '' END
        || '，预计一天内上门';
    WHEN 'in_progress' THEN
      v_title := '维修正在进行';
      v_content := '您的「' || NEW.machinery_type || '」维修师傅已上门，正在检修';
    WHEN 'completed' THEN
      v_title := '维修已完成';
      v_content := '您的「' || NEW.machinery_type || '」维修已完成，请查看维修明细';
    WHEN 'cancelled' THEN
      v_title := '维修工单已取消';
      v_content := '您的「' || NEW.machinery_type || '」维修工单已取消';
    ELSE
      RETURN NEW;
  END CASE;

  INSERT INTO notifications (user_id, type, title, content, related_repair_id)
  VALUES (NEW.user_id, 'repair', v_title, v_content, NEW.id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._notify_repair_status_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_repair_status_notify ON repair_orders;
CREATE TRIGGER trg_repair_status_notify
  AFTER UPDATE OF status ON repair_orders
  FOR EACH ROW
  EXECUTE FUNCTION public._notify_repair_status_change();
