/*
  # 添加采购订单对接系统

  1. 新建表
    - purchase_orders: 采购方发布的采购需求
      - id: 唯一标识
      - buyer_id: 采购方用户ID
      - product_name: 产品名称
      - product_category: 产品类别
      - quantity: 需求数量
      - unit: 单位
      - target_price: 目标价格
      - max_price: 最高价格
      - quality_requirements: 质量要求
      - delivery_location: 交货地点
      - delivery_deadline: 交货期限
      - purchase_date: 预计采购日期
      - description: 详细描述
      - contact_name: 联系人
      - contact_phone: 联系电话
      - status: 状态（open, in_progress, completed, cancelled）
      - created_at: 创建时间
      - updated_at: 更新时间

    - order_intentions: 农户意向接单记录
      - id: 唯一标识
      - purchase_order_id: 采购订单ID
      - farmer_id: 农户用户ID
      - status: 状态（interested, negotiating, accepted, rejected）
      - introduction: 农户自我介绍
      - land_info: 土地情况
      - advantages: 优势介绍
      - proposed_price: 报价
      - created_at: 创建时间
      - updated_at: 更新时间

    - order_messages: 订单对话消息
      - id: 唯一标识
      - order_intention_id: 意向接单ID
      - sender_id: 发送者用户ID
      - message: 消息内容
      - created_at: 创建时间

  2. 安全策略
    - 所有认证用户可以查看开放的采购订单
    - 用户可以创建和管理自己的采购订单
    - 农户可以创建意向接单
    - 相关方可以查看和发送对话消息

  3. 索引
    - 为常用查询字段添加索引
*/

-- 创建采购订单表
CREATE TABLE IF NOT EXISTS purchase_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  buyer_id uuid REFERENCES auth.users(id) NOT NULL,
  product_name text NOT NULL,
  product_category text NOT NULL,
  quantity decimal(10,2) NOT NULL,
  unit text NOT NULL,
  target_price decimal(10,2) NOT NULL,
  max_price decimal(10,2),
  quality_requirements text,
  delivery_location text NOT NULL,
  delivery_deadline date,
  purchase_date date NOT NULL,
  description text,
  contact_name text NOT NULL,
  contact_phone text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- 创建意向接单表
CREATE TABLE IF NOT EXISTS order_intentions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  purchase_order_id uuid REFERENCES purchase_orders(id) ON DELETE CASCADE NOT NULL,
  farmer_id uuid REFERENCES auth.users(id) NOT NULL,
  status text DEFAULT 'interested' CHECK (status IN ('interested', 'negotiating', 'accepted', 'rejected')),
  introduction text NOT NULL,
  land_info text,
  advantages text,
  proposed_price decimal(10,2),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(purchase_order_id, farmer_id)
);

-- 创建订单对话消息表
CREATE TABLE IF NOT EXISTS order_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_intention_id uuid REFERENCES order_intentions(id) ON DELETE CASCADE NOT NULL,
  sender_id uuid REFERENCES auth.users(id) NOT NULL,
  message text NOT NULL,
  created_at timestamptz DEFAULT now()
);

-- 启用行级安全
ALTER TABLE purchase_orders ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_intentions ENABLE ROW LEVEL SECURITY;
ALTER TABLE order_messages ENABLE ROW LEVEL SECURITY;

-- 采购订单的 RLS 策略

-- 所有认证用户可以查看开放的采购订单
CREATE POLICY "Users can view open purchase orders"
  ON purchase_orders FOR SELECT
  TO authenticated
  USING (status = 'open' OR buyer_id = auth.uid());

-- 用户可以创建自己的采购订单
CREATE POLICY "Users can create purchase orders"
  ON purchase_orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = buyer_id);

-- 用户可以更新自己的采购订单
CREATE POLICY "Users can update own purchase orders"
  ON purchase_orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = buyer_id)
  WITH CHECK (auth.uid() = buyer_id);

-- 用户可以删除自己的采购订单
CREATE POLICY "Users can delete own purchase orders"
  ON purchase_orders FOR DELETE
  TO authenticated
  USING (auth.uid() = buyer_id);

-- 意向接单的 RLS 策略

-- 农户和采购方可以查看相关的意向接单
CREATE POLICY "Users can view relevant order intentions"
  ON order_intentions FOR SELECT
  TO authenticated
  USING (
    farmer_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM purchase_orders
      WHERE purchase_orders.id = order_intentions.purchase_order_id
      AND purchase_orders.buyer_id = auth.uid()
    )
  );

-- 农户可以创建意向接单
CREATE POLICY "Farmers can create order intentions"
  ON order_intentions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = farmer_id);

-- 农户可以更新自己的意向接单
CREATE POLICY "Farmers can update own intentions"
  ON order_intentions FOR UPDATE
  TO authenticated
  USING (auth.uid() = farmer_id)
  WITH CHECK (auth.uid() = farmer_id);

-- 农户可以删除自己的意向接单
CREATE POLICY "Farmers can delete own intentions"
  ON order_intentions FOR DELETE
  TO authenticated
  USING (auth.uid() = farmer_id);

-- 订单消息的 RLS 策略

-- 相关方可以查看对话消息
CREATE POLICY "Relevant users can view order messages"
  ON order_messages FOR SELECT
  TO authenticated
  USING (
    sender_id = auth.uid() OR
    EXISTS (
      SELECT 1 FROM order_intentions
      WHERE order_intentions.id = order_messages.order_intention_id
      AND (
        order_intentions.farmer_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM purchase_orders
          WHERE purchase_orders.id = order_intentions.purchase_order_id
          AND purchase_orders.buyer_id = auth.uid()
        )
      )
    )
  );

-- 相关方可以发送消息
CREATE POLICY "Relevant users can send messages"
  ON order_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    auth.uid() = sender_id AND
    EXISTS (
      SELECT 1 FROM order_intentions
      WHERE order_intentions.id = order_messages.order_intention_id
      AND (
        order_intentions.farmer_id = auth.uid() OR
        EXISTS (
          SELECT 1 FROM purchase_orders
          WHERE purchase_orders.id = order_intentions.purchase_order_id
          AND purchase_orders.buyer_id = auth.uid()
        )
      )
    )
  );

-- 创建触发器函数更新 updated_at
CREATE OR REPLACE FUNCTION update_purchase_orders_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

CREATE OR REPLACE FUNCTION update_order_intentions_updated_at()
RETURNS TRIGGER AS $$
BEGIN
    NEW.updated_at = now();
    RETURN NEW;
END;
$$ language 'plpgsql';

-- 创建触发器
DROP TRIGGER IF EXISTS update_purchase_orders_updated_at_trigger ON purchase_orders;
CREATE TRIGGER update_purchase_orders_updated_at_trigger
    BEFORE UPDATE ON purchase_orders
    FOR EACH ROW
    EXECUTE FUNCTION update_purchase_orders_updated_at();

DROP TRIGGER IF EXISTS update_order_intentions_updated_at_trigger ON order_intentions;
CREATE TRIGGER update_order_intentions_updated_at_trigger
    BEFORE UPDATE ON order_intentions
    FOR EACH ROW
    EXECUTE FUNCTION update_order_intentions_updated_at();

-- 创建索引
CREATE INDEX IF NOT EXISTS idx_purchase_orders_status ON purchase_orders(status);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_buyer ON purchase_orders(buyer_id);
CREATE INDEX IF NOT EXISTS idx_purchase_orders_purchase_date ON purchase_orders(purchase_date);
CREATE INDEX IF NOT EXISTS idx_order_intentions_purchase_order ON order_intentions(purchase_order_id);
CREATE INDEX IF NOT EXISTS idx_order_intentions_farmer ON order_intentions(farmer_id);
CREATE INDEX IF NOT EXISTS idx_order_messages_intention ON order_messages(order_intention_id);
CREATE INDEX IF NOT EXISTS idx_order_messages_created_at ON order_messages(created_at);

-- 插入示例采购订单数据
INSERT INTO purchase_orders (
  buyer_id,
  product_name,
  product_category,
  quantity,
  unit,
  target_price,
  max_price,
  quality_requirements,
  delivery_location,
  delivery_deadline,
  purchase_date,
  description,
  contact_name,
  contact_phone,
  status
) VALUES
  (
    (SELECT id FROM auth.users LIMIT 1),
    '有机大米',
    '粮食作物',
    5000,
    '公斤',
    8.5,
    10.0,
    '要求有机认证，无农药残留，水分含量不超过14%',
    '北京市朝阳区',
    (CURRENT_DATE + INTERVAL '30 days')::date,
    (CURRENT_DATE + INTERVAL '45 days')::date,
    '需要优质有机大米，用于高端餐饮连锁店。希望能够长期稳定供应。',
    '张经理',
    '13800138001',
    'open'
  ),
  (
    (SELECT id FROM auth.users LIMIT 1),
    '新鲜蔬菜组合',
    '蔬菜',
    2000,
    '公斤',
    4.0,
    5.5,
    '新鲜采摘，品种包括：西红柿、黄瓜、生菜、青椒等，要求无虫眼',
    '上海市浦东新区',
    (CURRENT_DATE + INTERVAL '7 days')::date,
    (CURRENT_DATE + INTERVAL '10 days')::date,
    '社区团购需求，希望能够每周固定供应新鲜蔬菜。',
    '李女士',
    '13900139002',
    'open'
  ),
  (
    (SELECT id FROM auth.users LIMIT 1),
    '优质苹果',
    '水果',
    10000,
    '公斤',
    6.0,
    8.0,
    '要求果径75mm以上，色泽鲜艳，无病虫害，糖度12度以上',
    '广州市天河区',
    (CURRENT_DATE + INTERVAL '20 days')::date,
    (CURRENT_DATE + INTERVAL '25 days')::date,
    '超市连锁采购，需要优质苹果。如果质量稳定可建立长期合作关系。',
    '王总',
    '13700137003',
    'open'
  ),
  (
    (SELECT id FROM auth.users LIMIT 1),
    '土鸡蛋',
    '禽蛋类',
    3000,
    '枚',
    1.2,
    1.5,
    '要求散养土鸡蛋，蛋黄颜色深，无破损',
    '深圳市南山区',
    (CURRENT_DATE + INTERVAL '15 days')::date,
    (CURRENT_DATE + INTERVAL '20 days')::date,
    '高端食材配送公司采购，需要真正的散养土鸡蛋。',
    '刘经理',
    '13600136004',
    'open'
  );