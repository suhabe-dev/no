-- 修复实名认证自批漏洞
-- 目标：用户只能提交认证材料（pending），不能自行把状态改成 approved
-- 审核由管理员在 Supabase 后台手动执行（见文末说明）

-- 1. 创建私有 Storage bucket 存放认证材料（身份证正反面、人脸照片）
-- 敏感材料不能放 public bucket，管理员用 service_role 在后台查看
INSERT INTO storage.buckets (id, name, public)
VALUES ('verification-docs', 'verification-docs', false)
ON CONFLICT (id) DO NOTHING;

-- 2. Storage 策略：用户只能上传/读取自己 uid 目录下的文件
DROP POLICY IF EXISTS "Users can upload own verification docs" ON storage.objects;
CREATE POLICY "Users can upload own verification docs"
  ON storage.objects FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'verification-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

DROP POLICY IF EXISTS "Users can read own verification docs" ON storage.objects;
CREATE POLICY "Users can read own verification docs"
  ON storage.objects FOR SELECT
  TO authenticated
  USING (
    bucket_id = 'verification-docs'
    AND (storage.foldername(name))[1] = auth.uid()::text
  );

-- 3. 收紧 credit_verifications：删除"用户可更新"策略（这是自批漏洞的根源）
DROP POLICY IF EXISTS "Users can update own verifications" ON credit_verifications;

-- 4. 收紧 INSERT：用户提交时必须是 pending，认证字段必须为 false，且不能自带审核时间
DROP POLICY IF EXISTS "Users can create own verifications" ON credit_verifications;
CREATE POLICY "Users can submit own verifications for review"
  ON credit_verifications FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = user_id
    AND verification_status = 'pending'
    AND id_card_verified = false
    AND face_verified = false
    AND verified_at IS NULL
  );

-- 5. SELECT 策略保持不变（用户只能看自己的审核记录）
-- 原 "Users can view own verifications" 策略已存在，不重复创建

-- ============================================================
-- 管理员审核操作（在 Supabase SQL Editor 手动执行，不在前端暴露）
-- 通过：
--   UPDATE credit_verifications
--   SET verification_status = 'approved',
--       id_card_verified = true,
--       face_verified = true,
--       verified_at = now()
--   WHERE id = '<审核记录ID>';
-- 驳回：
--   UPDATE credit_verifications
--   SET verification_status = 'rejected',
--       verification_notes = '<驳回原因>'
--   WHERE id = '<审核记录ID>';
-- 注意：管理员用 service_role 绕过 RLS，普通用户无任何 UPDATE 权限。
-- 历史遗留：迁移前已存在的 approved 记录不会被自动撤销，
-- 若需作废请在后台手动复核。
-- ============================================================
