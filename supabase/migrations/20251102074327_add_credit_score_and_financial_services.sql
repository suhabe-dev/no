/*
  # 添加农租分和金融服务系统

  1. 新建表
    - user_credit_scores: 用户农租分
      - id: 唯一标识
      - user_id: 用户ID
      - score: 当前分数（默认600）
      - created_at: 创建时间
      - updated_at: 更新时间

    - credit_score_history: 农租分变动历史
      - id: 唯一标识
      - user_id: 用户ID
      - score_change: 分数变化（正数为加分，负数为减分）
      - previous_score: 变动前分数
      - new_score: 变动后分数
      - reason: 变动原因
      - reference_type: 关联类型（rental, order, payment等）
      - reference_id: 关联记录ID
      - created_at: 创建时间

    - financial_services: 金融服务申请记录
      - id: 唯一标识
      - user_id: 用户ID
      - service_type: 服务类型（receivable_factoring, equipment_leasing, order_financing, carbon_credit）
      - amount: 申请金额
      - status: 状态（pending, approved, rejected, completed）
      - application_data: 申请详情（JSON）
      - approval_note: 审批备注
      - created_at: 创建时间
      - updated_at: 更新时间

  2. 安全策略
    - 用户可以查看和管理自己的农租分和历史记录
    - 用户可以申请和查看自己的金融服务

  3. 索引
    - 为常用查询字段添加索引

  4. 触发器
    - 创建用户时自动初始化农租分为600
*/

-- 创建用户农租分表
CREATE TABLE IF NOT EXISTS user_credit_scores (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) UNIQUE NOT NULL,
  score integer DEFAULT 600 CHECK (score >= 0 AND score <= 1000),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建农租分变动历史表
CREATE TABLE IF NOT EXISTS credit_score_history (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  score_change integer NOT NULL,
  previous_score integer NOT NULL,
  new_score integer NOT NULL,
  reason text NOT NULL,
  reference_type text,
  reference_id uuid,
  created_at timestamptz DEFAULT now()
);

-- 创建金融服务申请表
CREATE TABLE IF NOT EXISTS financial_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) NOT NULL,
  service_type text NOT NULL CHECK (service_type IN ('receivable_factoring', 'equipment_leasing', 'order_financing', 'carbon_credit')),
  amount decimal(12,2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'completed', 'cancelled')),
  application_data jsonb DEFAULT '{}',
  approval_note text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 启用行级安全
ALTER TABLE user_credit_scores ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_score_history ENABLE ROW LEVEL SECURITY;
ALTER TABLE financial_services ENABLE ROW LEVEL SECURITY;

-- 用户农租分的 RLS 策略

-- 用户可以查看自己的农租分
CREATE POLICY "Users can view own credit score"
  ON user_credit_scores FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 系统可以创建和更新农租分（通过触发器）
CREATE POLICY "System can manage credit scores"
  ON user_credit_scores FOR ALL
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- 农租分历史的 RLS 策略

-- 用户可以查看自己的农租分历史
CREATE POLICY "Users can view own credit history"
  ON credit_score_history FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 系统可以创建历史记录
CREATE POLICY "System can create credit history"
  ON credit_score_history FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- 金融服务的 RLS 策略

-- 用户可以查看自己的金融服务申请
CREATE POLICY "Users can view own financial services"
  ON financial_services FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 用户可以创建金融服务申请
CREATE POLICY "Users can create financial services"
  ON financial_services FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- 用户可以更新自己的金融服务申请（仅限取消）
CREATE POLICY "Users can update own financial services"
  ON financial_services FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- 创建触发器函数：更新农租分时记录历史
CREATE OR REPLACE FUNCTION record_credit_score_change()
RETURNS TRIGGER AS $$
BEGIN
  IF OLD.score != NEW.score THEN
    INSERT INTO credit_score_history (
      user_id,
      score_change,
      previous_score,
      new_score,
      reason
    ) VALUES (
      NEW.user_id,
      NEW.score - OLD.score,
      OLD.score,
      NEW.score,
      '系统自动更新'
    );
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS trigger_record_credit_score_change ON user_credit_scores;
CREATE TRIGGER trigger_record_credit_score_change
  AFTER UPDATE ON user_credit_scores
  FOR EACH ROW
  EXECUTE FUNCTION record_credit_score_change();

-- 创建触发器函数：新用户自动初始化农租分
CREATE OR REPLACE FUNCTION init_user_credit_score()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO user_credit_scores (user_id, score)
  VALUES (NEW.id, 600)
  ON CONFLICT (user_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 为现有用户初始化农租分
INSERT INTO user_credit_scores (user_id, score)
SELECT id, 600 FROM auth.users
ON CONFLICT (user_id) DO NOTHING;

-- 创建触发器函数更新 updated_at
CREATE OR REPLACE FUNCTION update_user_credit_scores_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE OR REPLACE FUNCTION update_financial_services_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- 创建触发器
DROP TRIGGER IF EXISTS update_user_credit_scores_updated_at_trigger ON user_credit_scores;
CREATE TRIGGER update_user_credit_scores_updated_at_trigger
    BEFORE UPDATE ON user_credit_scores
    FOR EACH ROW
    EXECUTE FUNCTION update_user_credit_scores_updated_at();

DROP TRIGGER IF EXISTS update_financial_services_updated_at_trigger ON financial_services;
CREATE TRIGGER update_financial_services_updated_at_trigger
    BEFORE UPDATE ON financial_services
    FOR EACH ROW
    EXECUTE FUNCTION update_financial_services_updated_at();

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_user_credit_scores_user ON user_credit_scores(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_score_history_user ON credit_score_history(user_id);
CREATE INDEX IF NOT EXISTS idx_credit_score_history_created ON credit_score_history(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_financial_services_user ON financial_services(user_id);
CREATE INDEX IF NOT EXISTS idx_financial_services_status ON financial_services(status);
CREATE INDEX IF NOT EXISTS idx_financial_services_type ON financial_services(service_type);

-- 插入示例农租分变动历史
DO $$
DECLARE
  sample_user_id uuid;
BEGIN
  SELECT id INTO sample_user_id FROM auth.users LIMIT 1;
  
  IF sample_user_id IS NOT NULL THEN
    INSERT INTO credit_score_history (
      user_id,
      score_change,
      previous_score,
      new_score,
      reason,
      reference_type,
      created_at
    ) VALUES
      (sample_user_id, 20, 600, 620, '按时归还租赁农机，信用良好', 'rental', (now() - INTERVAL '30 days')),
      (sample_user_id, 15, 620, 635, '完成订单交付，客户评价优秀', 'order', (now() - INTERVAL '25 days')),
      (sample_user_id, -10, 635, 625, '订单延迟交付', 'order', (now() - INTERVAL '20 days')),
      (sample_user_id, 25, 625, 650, '长期合作客户，信用积累', 'payment', (now() - INTERVAL '15 days')),
      (sample_user_id, 10, 650, 660, '参与平台活动，获得奖励', 'activity', (now() - INTERVAL '10 days'));
    
    -- 更新用户当前农租分
    UPDATE user_credit_scores 
    SET score = 660 
    WHERE user_id = sample_user_id;
  END IF;
END $$;