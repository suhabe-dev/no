/*
  # 农机租赁闭环：修复前端字段 + 状态流转 + 自动通知

  背景：用户能预约农机（写 machinery_rentals，status=pending），但
  1) 前端提交了 rental_type 字段，表里没有 → PostgREST 直接 400，预约其实一直失败；
  2) 用户没有任何入口查看自己的租赁记录；
  3) 管理员没有接单/完成入口，状态永远停在 pending。
  本迁移修复字段缺失，并补齐与订单系统同构的状态流转 + 站内信通知。

  ## Changes Made

  ### 1. 修复字段
    - machinery_rentals 补 rental_type (daily/monthly)，与前端提交对齐
    - 补 confirmed_at / completed_at / cancelled_at / admin_note 状态时间线字段

  ### 2. 通知扩展
    - notifications.type CHECK 增加 'rental'
    - notifications 增加 related_rental_id 列，前端点击可跳到租赁页

  ### 3. Security
    - 管理员查看全部租赁：复用 admin_users 白名单
    - update_rental_status / cancel_rental 均为 SECURITY DEFINER，函数内二次鉴权
    - 状态机严格校验，终态不可回退；用户只能取消自己的 pending 租赁

  ### 4. 自动通知
    - 触发器 AFTER UPDATE OF status：confirmed/completed/cancelled 时写 rental 通知

  幂等：全部 CREATE IF NOT EXISTS / OR REPLACE / DROP IF EXISTS，可安全重复执行。
*/

-- ============================================================
-- 1. 修复字段缺失 + 状态时间线
-- ============================================================
ALTER TABLE machinery_rentals
  ADD COLUMN IF NOT EXISTS rental_type text DEFAULT 'daily'
    CHECK (rental_type IN ('daily', 'monthly'));
ALTER TABLE machinery_rentals
  ADD COLUMN IF NOT EXISTS confirmed_at timestamptz;
ALTER TABLE machinery_rentals
  ADD COLUMN IF NOT EXISTS completed_at timestamptz;
ALTER TABLE machinery_rentals
  ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE machinery_rentals
  ADD COLUMN IF NOT EXISTS admin_note text;

CREATE INDEX IF NOT EXISTS idx_rentals_renter ON machinery_rentals(renter_id);
CREATE INDEX IF NOT EXISTS idx_rentals_status ON machinery_rentals(status);

-- ============================================================
-- 2. 扩展 notifications 支持租赁类型
-- ============================================================
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('order', 'verification', 'system', 'rental'));
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_rental_id uuid;

-- ============================================================
-- 3. 管理员查看全部租赁（复用 admin_users 白名单）
-- ============================================================
DROP POLICY IF EXISTS "Admins can view all rentals" ON machinery_rentals;
CREATE POLICY "Admins can view all rentals"
  ON machinery_rentals FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- ============================================================
-- 4. 状态机校验
-- ============================================================
CREATE OR REPLACE FUNCTION public.rental_status_can_transition(p_from text, p_to text)
RETURNS boolean
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_from = p_to THEN false
    WHEN p_from = 'pending'   AND p_to IN ('confirmed', 'cancelled') THEN true
    WHEN p_from = 'confirmed' AND p_to IN ('completed', 'cancelled') THEN true
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.rental_status_can_transition(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.rental_status_can_transition(text, text) TO authenticated;

-- ============================================================
-- 5. 管理员推进状态
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_rental_status(
  p_rental_id uuid,
  p_status text,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_old    text;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM admin_users WHERE user_id = v_uid) THEN
    RAISE EXCEPTION '无租赁管理权限';
  END IF;
  IF p_status NOT IN ('confirmed', 'completed', 'cancelled') THEN
    RAISE EXCEPTION '无效的目标状态';
  END IF;

  SELECT status INTO v_old FROM machinery_rentals WHERE id = p_rental_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '租赁记录不存在';
  END IF;
  IF NOT rental_status_can_transition(v_old, p_status) THEN
    RAISE EXCEPTION '不允许从 % 变更为 %', v_old, p_status;
  END IF;

  UPDATE machinery_rentals
  SET status = p_status,
      admin_note = CASE WHEN p_note IS NULL OR btrim(p_note) = '' THEN admin_note ELSE btrim(p_note) END,
      confirmed_at = CASE WHEN p_status = 'confirmed' THEN now() ELSE confirmed_at END,
      completed_at = CASE WHEN p_status = 'completed' THEN now() ELSE completed_at END,
      cancelled_at = CASE WHEN p_status = 'cancelled' THEN now() ELSE cancelled_at END
  WHERE id = p_rental_id;
END;
$$;

REVOKE ALL ON FUNCTION public.update_rental_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_rental_status(uuid, text, text) TO authenticated;

-- ============================================================
-- 6. 用户取消自己的待确认租赁
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_rental(p_rental_id uuid)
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
  FROM machinery_rentals
  WHERE id = p_rental_id AND renter_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '租赁记录不存在或不属于您';
  END IF;
  IF v_old <> 'pending' THEN
    RAISE EXCEPTION '只有待确认的租赁可以取消';
  END IF;

  UPDATE machinery_rentals
  SET status = 'cancelled', cancelled_at = now()
  WHERE id = p_rental_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_rental(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_rental(uuid) TO authenticated;

-- ============================================================
-- 7. 状态变更 → 自动写租赁通知
-- ============================================================
CREATE OR REPLACE FUNCTION public._notify_rental_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title   text;
  v_content text;
  v_machine text;
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  SELECT name INTO v_machine FROM machinery WHERE id = NEW.machinery_id;
  v_machine := COALESCE(v_machine, '农机');

  CASE NEW.status
    WHEN 'confirmed' THEN
      v_title := '租赁已确认';
      v_content := '您预约的「' || v_machine || '」已确认，请按约定时间前往'
        || CASE WHEN NEW.admin_note IS NOT NULL AND btrim(NEW.admin_note) <> ''
                THEN '（备注：' || btrim(NEW.admin_note) || '）' ELSE '' END;
    WHEN 'completed' THEN
      v_title := '租赁已完成';
      v_content := '您预约的「' || v_machine || '」已完成，感谢使用';
    WHEN 'cancelled' THEN
      v_title := '租赁已取消';
      v_content := '您预约的「' || v_machine || '」已取消';
    ELSE
      RETURN NEW;
  END CASE;

  INSERT INTO notifications (user_id, type, title, content, related_rental_id)
  VALUES (NEW.renter_id, 'rental', v_title, v_content, NEW.id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._notify_rental_status_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_rental_status_notify ON machinery_rentals;
CREATE TRIGGER trg_rental_status_notify
  AFTER UPDATE OF status ON machinery_rentals
  FOR EACH ROW
  EXECUTE FUNCTION public._notify_rental_status_change();
