-- 删除现有的 agricultural_supplies 表（如果存在）
DROP TABLE IF EXISTS agricultural_supplies CASCADE;

-- 重新创建完整的 agricultural_supplies 表
CREATE TABLE agricultural_supplies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('seeds', 'fertilizer', 'pesticide', 'tools')),
  name text NOT NULL,
  description text,
  specifications text,
  price decimal(10,2) NOT NULL,
  supplier text NOT NULL,
  supplier_contact text,
  image_url text,
  purchase_link text,
  usage_instructions text,
  
  -- 新增字段（前端需要的）
  brand text,
  selling_points text[] DEFAULT '{}',
  stock_quantity integer DEFAULT 0,
  unit text DEFAULT '件',
  rating numeric(3,1) DEFAULT 4.5,
  
  created_at timestamptz DEFAULT now()
);

-- 启用行级安全
ALTER TABLE agricultural_supplies ENABLE ROW LEVEL SECURITY;

-- 创建访问策略
CREATE POLICY "Anyone can view agricultural supplies"
  ON agricultural_supplies FOR SELECT
  TO authenticated
  USING (true);

-- 插入完整的农资产品数据（包含所有字段）
INSERT INTO agricultural_supplies (
  category, name, description, specifications, price,
  supplier, supplier_contact, image_url, purchase_link,
  usage_instructions, brand, selling_points, stock_quantity, unit, rating
) VALUES
  -- 种子类
  (
    'seeds', '东北玉米种子', '高产抗病优质玉米种子',
    '500g/袋', 45.00, '东北种业', '400-123-4567',
    'https://images.pexels.com/photos/547263/pexels-photo-547263.jpeg',
    'https://example.com/product1',
    '播种前浸种12小时，播种深度3-5cm', '丰收王',
    ARRAY['高产', '抗病', '适应性广'], 5000, '袋', 4.8
  ),
  (
    'seeds', '优质水稻种子', '优质高产水稻品种',
    '1kg/袋', 68.00, '江南种业', '400-234-5678',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/agricultural_supplies/dao.png',
    'https://example.com/product2',
    '育秧温度25-30°C，移栽株行距20×30cm', '稻香源',
    ARRAY['米质优', '产量高', '抗倒伏'], 3000, '袋', 4.7
  ),

  -- 化肥类
  (
    'fertilizer', '复合肥-氮磷钾', '通用型复合肥',
    '40kg/袋, NPK: 15-15-15', 120.00, '中化农业', '400-345-6789',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/agricultural_supplies/feiliao1.png',
    'https://example.com/product3',
    '基肥每亩40-50kg，追肥每亩20-30kg', '中化',
    ARRAY['养分均衡', '速效', '提产'], 10000, '袋', 4.9
  ),
  (
    'fertilizer', '有机生物肥', '纯有机肥料，改良土壤',
    '25kg/袋', 85.00, '绿洲农业', '400-456-7890',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/agricultural_supplies/f6.png',
    'https://example.com/product4',
    '作基肥，每亩100-150kg，翻耕入土', '沃土源',
    ARRAY['纯有机', '改良土壤', '提质'], 8000, '袋', 4.8
  ),

  -- 农药类
  (
    'pesticide', '高效杀虫剂', '广谱杀虫剂',
    '500ml/瓶', 38.00, '绿保科技', '400-567-8901',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/agricultural_supplies/n4.png',
    'https://example.com/product5',
    '稀释1000-1500倍喷雾，7-10天一次', '虫克星',
    ARRAY['广谱', '低毒', '持效长'], 6000, '瓶', 4.6
  ),
  (
    'pesticide', '植物杀菌剂', '预防和治疗植物病害',
    '1kg/袋', 65.00, '安全植保', '400-678-9012',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/agricultural_supplies/n3.png',
    'https://example.com/product6',
    '稀释800-1000倍喷雾，发病前使用', '菌克威',
    ARRAY['内吸', '保护治疗', '安全'], 4000, '袋', 4.7
  ),

  -- 农具类
  (
    'tools', '不锈钢锄头', '高强度不锈钢',
    '头宽20cm, 柄长120cm', 45.00, '农安工具', '400-789-0123',
    'https://images.pexels.com/photos/1615785/pexels-photo-1615785.jpeg',
    'https://example.com/product7',
    '用于翻土、除草、开沟，使用后清洁', '农安',
    ARRAY['不锈钢', '耐用', '人体工学'], 2000, '把', 4.5
  ),
  (
    'tools', '多功能园艺剪', '专业修剪工具',
    '刀刃5cm, 总长20cm', 78.00, '园艺大师', '400-890-1234',
    'https://images.pexels.com/photos/755991/pexels-photo-755991.jpeg',
    'https://example.com/product8',
    '适合修剪直径2cm以内枝条', '修剪王',
    ARRAY['省力', '锋利', '防滑'], 3000, '把', 4.8
  );

-- 创建索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_category ON agricultural_supplies(category);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_brand ON agricultural_supplies(brand);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_rating ON agricultural_supplies(rating);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_price ON agricultural_supplies(price);

-- 验证数据插入成功
SELECT '农资供应表创建成功！数据条数：' || COUNT(*)::text FROM agricultural_supplies;