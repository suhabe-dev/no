/*
  # 管理员审核后台（实名认证）

  背景：此前实名认证收紧为 pending 后，审核只能靠管理员在 Supabase SQL Editor
  手动 UPDATE，运营无法闭环。本迁移提供一套「白名单管理员 + 审核 RPC + 前端页面」
  所需的安全基础设施。

  设计要点（防提权）：
  1. 管理员身份用独立白名单表 admin_users，而不是给 users 加 role 字段——
     因为 users 表存在「Users can update own profile」策略，加 role 会让用户自己提权。
  2. admin_users 只开放 SELECT（用户仅能判断自己是否在表内），
     不开放 INSERT/UPDATE/DELETE 给前端，只有 service_role（SQL Editor）能加人。
  3. 审核动作走 SECURITY DEFINER 函数，函数内二次校验管理员身份，
     且只允许处理 pending 记录，杜绝前端直接改认证状态。

  ## 如何设置管理员（在 Supabase SQL Editor 执行）
    INSERT INTO admin_users (user_id)
    SELECT id FROM users WHERE email = '管理员邮箱@example.com'
    ON CONFLICT (user_id) DO NOTHING;

  ## 如何撤销管理员
    DELETE FROM admin_users WHERE user_id = (SELECT id FROM users WHERE email = '管理员邮箱@example.com');
*/

-- ============================================================
-- 1. 管理员白名单表
-- ============================================================
CREATE TABLE IF NOT EXISTS admin_users (
  user_id uuid PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE admin_users ENABLE ROW LEVEL SECURITY;

-- 用户只能查询「自己这条记录是否存在」，用于前端判断是否管理员。
-- 刻意不建 INSERT/UPDATE/DELETE 策略：普通用户无任何写权限，
-- 只有 service_role（绕过 RLS）能增删管理员。
DROP POLICY IF EXISTS "Users can check own admin status" ON admin_users;
CREATE POLICY "Users can check own admin status"
  ON admin_users FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- ============================================================
-- 2. 认证记录：管理员可查看全部（用户仍只能看自己的）
-- ============================================================
DROP POLICY IF EXISTS "Admins can view all verifications" ON credit_verifications;
CREATE POLICY "Admins can view all verifications"
  ON credit_verifications FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- 说明：用户原本的 "Users can view own verifications" SELECT 策略保留，
-- 两条 SELECT 策略是 OR 关系：用户看自己的，管理员看全部。

-- ============================================================
-- 3. 认证材料：管理员可读取私有 bucket 内全部文件（用于审核预览）
-- ============================================================
DROP POLICY IF EXISTS "Admins can read all verification docs" ON storage.objects;
CREATE POLICY "Admins can read all verification docs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'verification-docs'
    AND EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- 说明：普通用户的 "Users can read own verification docs" 策略保留，
-- 两条 SELECT 策略 OR 关系：用户读自己目录，管理员读全部。

-- ============================================================
-- 4. 审核函数
-- ============================================================
CREATE OR REPLACE FUNCTION public.review_verification(
  p_verification_id uuid,
  p_decision text,
  p_notes text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin       uuid := auth.uid();
  v_status      text;
  v_is_admin    boolean;
BEGIN
  -- 登录校验
  IF v_admin IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  -- 管理员身份校验（函数内二次确认，不信任前端）
  SELECT EXISTS(SELECT 1 FROM admin_users WHERE user_id = v_admin) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION '无审核权限';
  END IF;

  -- 决定值校验
  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION '审核结果无效';
  END IF;

  -- 驳回必须填原因
  IF p_decision = 'rejected' AND (p_notes IS NULL OR btrim(p_notes) = '') THEN
    RAISE EXCEPTION '驳回时必须填写原因';
  END IF;

  -- 锁定记录并校验状态：只允许处理 pending
  SELECT verification_status INTO v_status
  FROM credit_verifications
  WHERE id = p_verification_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '审核记录不存在';
  END IF;
  IF v_status <> 'pending' THEN
    RAISE EXCEPTION '该记录已审核（当前状态：%），不能重复处理', v_status;
  END IF;

  IF p_decision = 'approved' THEN
    UPDATE credit_verifications
    SET verification_status = 'approved',
        id_card_verified = true,
        face_verified = true,
        verified_at = now(),
        verification_notes = NULL
    WHERE id = p_verification_id;
  ELSE
    UPDATE credit_verifications
    SET verification_status = 'rejected',
        id_card_verified = false,
        face_verified = false,
        verification_notes = btrim(p_notes)
    WHERE id = p_verification_id;
  END IF;
END;
$$;

REVOKE ALL ON FUNCTION public.review_verification(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.review_verification(uuid, text, text) TO authenticated;

-- 附：审核通过后，用户前端 checkCreditVerification 会读到 approved 从而放行租车，
-- 无需改动前端租车逻辑。
