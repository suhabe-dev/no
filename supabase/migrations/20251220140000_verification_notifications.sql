/*
  # 实名审核结果接入站内信

  背景：实名审核后台能通过/驳回申请，但申请人只能自己打开租车页才发现结果。
  站内信 notifications 表已建好且 type 预留了 verification，本迁移用触发器
  把审核结果自动推送给申请人，与订单通知统一入口。

  ## Changes Made
    - 触发器函数 _notify_verification_result()：
        AFTER UPDATE OF verification_status ON credit_verifications，
        仅当状态从 pending 变为 approved / rejected 时写通知
    - 通过：标题「实名认证已通过」，提醒可正常使用租车
    - 驳回：标题「实名认证未通过」，内容附带驳回原因（verification_notes）

  复用 notifications 表与其 RLS，不新增表、不改前端。
  幂等：CREATE OR REPLACE / DROP TRIGGER IF EXISTS，可安全重复执行。
*/

CREATE OR REPLACE FUNCTION public._notify_verification_result()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title   text;
  v_content text;
BEGIN
  -- 状态未真正变化则不通知
  IF NEW.verification_status = OLD.verification_status THEN
    RETURN NEW;
  END IF;

  -- 只处理审核动作：pending → approved / rejected
  IF OLD.verification_status <> 'pending' THEN
    RETURN NEW;
  END IF;

  IF NEW.verification_status = 'approved' THEN
    v_title := '实名认证已通过';
    v_content := '您的实名认证材料已审核通过，现在可以正常使用农机租赁等服务。';
  ELSIF NEW.verification_status = 'rejected' THEN
    v_title := '实名认证未通过';
    v_content := '您的实名认证材料未通过审核'
      || CASE WHEN NEW.verification_notes IS NOT NULL AND btrim(NEW.verification_notes) <> ''
              THEN '，原因：' || btrim(NEW.verification_notes) ELSE '' END
      || '。请修改后重新提交。';
  ELSE
    RETURN NEW;
  END IF;

  INSERT INTO notifications (user_id, type, title, content, related_order_id)
  VALUES (NEW.user_id, 'verification', v_title, v_content, NULL);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._notify_verification_result() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_verification_result_notify ON credit_verifications;
CREATE TRIGGER trg_verification_result_notify
  AFTER UPDATE OF verification_status ON credit_verifications
  FOR EACH ROW
  EXECUTE FUNCTION public._notify_verification_result();

-- 说明：review_verification() 已更新 verification_status 与 verification_notes，
-- 触发器在 UPDATE 后触发，能读取到最新的驳回原因，无需改动审核函数本身。
