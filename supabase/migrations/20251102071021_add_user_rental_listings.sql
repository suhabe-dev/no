/*
  # 添加用户自主发布农机租赁功能

  1. 表结构变更
    - 在 machinery 表中添加新字段以支持用户发布租赁信息
    - contact_name: 联系人姓名
    - contact_phone: 联系电话
    - contact_wechat: 微信号（可选）
    - rental_period_start: 可租起始时间
    - rental_period_end: 可租结束时间
    - machinery_status: 农机使用状况详细说明
    - required_credit_score: 要求租方的农租分最低分数
    - is_user_posted: 标识是否为用户发布
    - status: 发布状态
    - rejection_reason: 审核拒绝原因（可选）
    - updated_at: 更新时间

  2. 安全策略
    - 用户可以查看所有已审核通过的设备
    - 用户可以创建自己的租赁发布
    - 用户可以查看和编辑自己发布的设备
    - 用户可以删除自己发布的设备

  3. 索引
    - 为状态和用户发布标识添加索引以提高查询性能
*/

-- 添加新字段到 machinery 表
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS contact_name text;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS contact_phone text;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS contact_wechat text;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS rental_period_start date;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS rental_period_end date;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS machinery_status text;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS required_credit_score integer DEFAULT 0;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS is_user_posted boolean DEFAULT false;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS status text DEFAULT 'approved' CHECK (status IN ('pending_review', 'approved', 'rejected', 'offline'));
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS rejection_reason text;
ALTER TABLE machinery ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- 更新现有数据，将已有设备标记为平台官方设备
UPDATE machinery SET is_user_posted = false WHERE is_user_posted IS NULL;
UPDATE machinery SET status = 'approved' WHERE status IS NULL;

-- 创建更新时间的触发器函数
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 为 machinery 表创建触发器
DROP TRIGGER IF EXISTS update_machinery_updated_at ON machinery;
CREATE TRIGGER update_machinery_updated_at
    BEFORE UPDATE ON machinery
    FOR EACH ROW
    EXECUTE FUNCTION update_updated_at_column();

-- 删除旧的策略
DROP POLICY IF EXISTS "Anyone can view machinery" ON machinery;
DROP POLICY IF EXISTS "Owners can manage their machinery" ON machinery;

-- 创建新的 RLS 策略

-- 查看策略：所有认证用户可以查看已审核通过的设备
CREATE POLICY "Users can view approved machinery"
  ON machinery FOR SELECT
  TO authenticated
  USING (status = 'approved');

-- 查看策略：用户可以查看自己发布的所有设备（包括待审核、已拒绝等）
CREATE POLICY "Users can view own machinery"
  ON machinery FOR SELECT
  TO authenticated
  USING (auth.uid() = owner_id);

-- 插入策略：认证用户可以创建租赁发布
CREATE POLICY "Users can create rental listings"
  ON machinery FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = owner_id AND
    is_user_posted = true AND
    status = 'pending_review'
  );

-- 更新策略：用户可以更新自己发布的设备
CREATE POLICY "Users can update own machinery"
  ON machinery FOR UPDATE
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 删除策略：用户可以删除自己发布的设备
CREATE POLICY "Users can delete own machinery"
  ON machinery FOR DELETE
  TO authenticated
  USING (auth.uid() = owner_id AND is_user_posted = true);

-- 创建索引以提高查询性能
CREATE INDEX IF NOT EXISTS idx_machinery_status ON machinery(status);
CREATE INDEX IF NOT EXISTS idx_machinery_is_user_posted ON machinery(is_user_posted);
CREATE INDEX IF NOT EXISTS idx_machinery_updated_at ON machinery(updated_at DESC);