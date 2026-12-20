/*
  # 站内信通知系统（订单状态变更自动通知）

  背景：订单状态流转已闭环，但用户不主动打开订单页就不知道「已发货 / 已完成」，
  管理员也没有便捷的触达手段。本迁移建立轻量站内信：订单状态一变，
  触发器自动给下单用户写一条通知，前端铃铛角标 + 通知中心即可感知。

  ## Changes Made

  ### 1. notifications 表
    - type: order / verification / system，便于日后扩展（实名审核结果等）
    - related_order_id: 关联订单，前端点击可跳转
    - is_read: 未读标记

  ### 2. Security
    - RLS：用户只能 SELECT 自己的通知
    - 不开放 INSERT/UPDATE/DELETE 给前端：写入全靠 SECURITY DEFINER 函数/触发器，
      标记已读走受控 RPC（只改 is_read 且校验 owner），杜绝篡改通知内容

  ### 3. 自动通知触发器
    - AFTER UPDATE OF status ON orders：状态真正变化时才写通知
    - 覆盖所有路径：用户取消、用户确认收货、管理员发货/完成/取消
    - 订单号与物流备注（admin_note）写入通知内容

  ### 4. 受控 RPC
    - mark_notification_read(p_id)：标记单条已读（校验归属）
    - mark_notifications_read_all()：全部标为已读

  幂等：CREATE TABLE IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS /
  DROP TRIGGER IF EXISTS，可安全重复执行。
*/

-- ============================================================
-- 1. 通知表
-- ============================================================
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  type text NOT NULL DEFAULT 'order'
    CHECK (type IN ('order', 'verification', 'system')),
  title text NOT NULL,
  content text,
  related_order_id uuid,
  is_read boolean NOT NULL DEFAULT false,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- 用户只能读自己的通知
DROP POLICY IF EXISTS "Users can view own notifications" ON notifications;
CREATE POLICY "Users can view own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 有意不建 INSERT/UPDATE/DELETE 策略：写入走触发器，已读走下方 RPC

CREATE INDEX IF NOT EXISTS idx_notifications_user ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_unread ON notifications(user_id, is_read, created_at DESC);

-- ============================================================
-- 2. 订单状态变更 → 自动写通知（触发器）
-- ============================================================
CREATE OR REPLACE FUNCTION public._notify_order_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title   text;
  v_content text;
BEGIN
  -- 状态未真正变化则不通知（避免 updated_at 等无关更新触发）
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  CASE NEW.status
    WHEN 'shipped' THEN
      v_title := '订单已发货';
      v_content := '订单 ' || NEW.order_no || ' 已发货，请注意查收'
        || CASE WHEN NEW.admin_note IS NOT NULL AND btrim(NEW.admin_note) <> ''
                THEN '（物流：' || btrim(NEW.admin_note) || '）' ELSE '' END;
    WHEN 'completed' THEN
      v_title := '订单已完成';
      v_content := '订单 ' || NEW.order_no || ' 已完成，感谢您的购买';
    WHEN 'cancelled' THEN
      v_title := '订单已取消';
      v_content := '订单 ' || NEW.order_no || ' 已取消，占用的库存已退回';
    ELSE
      -- paid 等其它状态暂不通知
      RETURN NEW;
  END CASE;

  INSERT INTO notifications (user_id, type, title, content, related_order_id)
  VALUES (NEW.user_id, 'order', v_title, v_content, NEW.id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._notify_order_status_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_order_status_notify ON orders;
CREATE TRIGGER trg_order_status_notify
  AFTER UPDATE OF status ON orders
  FOR EACH ROW
  EXECUTE FUNCTION public._notify_order_status_change();

-- ============================================================
-- 3. 受控「标记已读」RPC
-- ============================================================
CREATE OR REPLACE FUNCTION public.mark_notification_read(p_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  UPDATE notifications
  SET is_read = true
  WHERE id = p_id AND user_id = v_uid;
  -- 非本人记录不匹配，静默无操作，不泄露他人通知是否存在
END;
$$;

REVOKE ALL ON FUNCTION public.mark_notification_read(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_notification_read(uuid) TO authenticated;

CREATE OR REPLACE FUNCTION public.mark_notifications_read_all()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid uuid := auth.uid();
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  UPDATE notifications SET is_read = true
  WHERE user_id = v_uid AND is_read = false;
END;
$$;

REVOKE ALL ON FUNCTION public.mark_notifications_read_all() FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.mark_notifications_read_all() TO authenticated;

-- 说明：管理员侧「实名审核结果」通知可在 review_verification 内追加，
-- 本迁移先聚焦订单闭环；type 字段已预留 verification 类型。
