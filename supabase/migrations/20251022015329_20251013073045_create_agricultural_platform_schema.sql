/*
  # 农租惠平台统一数据库迁移

  ## 概述
  完整的数据库架构，包含所有模块：用户管理、农资供应、农机租赁、维护服务、处方农业、病虫害预警、农产品销售、购物车

  ## 包含的表
  1. users - 用户表
  2. agricultural_supplies - 农资供应表
  3. shopping_cart - 购物车表
  4. machinery - 农机表
  5. machinery_rentals - 农机租赁表
  6. maintenance_services - 维护服务表
  7. maintenance_bookings - 维护预约表
  8. farming_prescriptions - 处方农业表
  9. pest_warnings - 病虫害预警表
  10. agricultural_products - 农产品销售表
  11. credit_verifications - 信用认证表
*/

-- 启用扩展
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 创建用户表
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  user_type text DEFAULT 'farmer' CHECK (user_type IN ('farmer', 'buyer', 'service_provider')),
  location text,
  created_at timestamptz DEFAULT now()
);

-- 统一农资供应表（包含所有前端需要的字段）
CREATE TABLE IF NOT EXISTS agricultural_supplies (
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
  
  -- 前端需要的字段
  brand text,
  selling_points text[] DEFAULT '{}',
  stock_quantity integer DEFAULT 0,
  unit text DEFAULT '件',
  rating numeric(3,1) DEFAULT 4.5,
  
  created_at timestamptz DEFAULT now()
);

-- 创建购物车表
CREATE TABLE IF NOT EXISTS shopping_cart (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) NOT NULL,
  quantity integer DEFAULT 1 CHECK (quantity > 0),
  added_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

-- 农机表（完整版）
CREATE TABLE IF NOT EXISTS machinery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('tillage', 'planting', 'harvesting', 'irrigation')),
  name text NOT NULL,
  model text NOT NULL,
  description text,
  daily_rate decimal(10,2) NOT NULL,
  monthly_rate decimal(10,2),
  location text NOT NULL,
  current_location text,
  delivery_locations text[] DEFAULT '{}',
  available_from date DEFAULT CURRENT_DATE,
  available_to date,
  image_url text,
  requires_operator boolean DEFAULT false,
  operator_rate decimal(10,2) DEFAULT 0,
  available_quantity integer DEFAULT 1,
  condition text DEFAULT 'good' CHECK (condition IN ('new', 'excellent', 'good', 'fair')),
  features text[] DEFAULT '{}',
  specifications jsonb DEFAULT '{}',
  owner_id uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

-- 农机租赁表（完整版）
CREATE TABLE IF NOT EXISTS machinery_rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machinery_id uuid REFERENCES machinery(id) NOT NULL,
  renter_id uuid REFERENCES users(id) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  work_location text,
  contact_name text,
  contact_phone text,
  delivery_required boolean DEFAULT false,
  delivery_address text,
  with_operator boolean DEFAULT false,
  total_cost decimal(10,2) NOT NULL,
  rental_days integer DEFAULT 1,
  rental_type text DEFAULT 'daily' CHECK (rental_type IN ('daily', 'monthly')),
  credit_verified boolean DEFAULT false,
  verification_documents jsonb DEFAULT '{}',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now()
);

-- 维护服务表
CREATE TABLE IF NOT EXISTS maintenance_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type text NOT NULL CHECK (service_type IN ('routine', 'repair', 'parts_replacement')),
  name text NOT NULL,
  description text,
  price decimal(10,2) NOT NULL,
  duration_hours integer DEFAULT 2,
  created_at timestamptz DEFAULT now()
);

-- 维护预约表
CREATE TABLE IF NOT EXISTS maintenance_bookings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  service_id uuid REFERENCES maintenance_services(id) NOT NULL,
  scheduled_date date NOT NULL,
  scheduled_time text NOT NULL,
  machinery_info text NOT NULL,
  issue_description text,
  issue_images text[] DEFAULT '{}',
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'in_progress', 'completed')),
  created_at timestamptz DEFAULT now()
);

-- 处方农业表
CREATE TABLE IF NOT EXISTS farming_prescriptions (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  crop_type text NOT NULL,
  field_area decimal(10,2) NOT NULL,
  soil_type text NOT NULL,
  planting_history text,
  fertilizer_plan jsonb DEFAULT '{}',
  irrigation_plan jsonb DEFAULT '{}',
  rotation_suggestions text,
  created_at timestamptz DEFAULT now()
);

-- 病虫害预警表
CREATE TABLE IF NOT EXISTS pest_warnings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  location text NOT NULL,
  crop_type text NOT NULL,
  pest_type text NOT NULL,
  risk_level text DEFAULT 'medium' CHECK (risk_level IN ('low', 'medium', 'high')),
  prevention_measures text,
  valid_from date DEFAULT CURRENT_DATE,
  valid_to date,
  created_at timestamptz DEFAULT now()
);

-- 农产品销售表
CREATE TABLE IF NOT EXISTS agricultural_products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  seller_id uuid REFERENCES users(id) NOT NULL,
  product_name text NOT NULL,
  category text NOT NULL,
  specifications text,
  quantity decimal(10,2) NOT NULL,
  unit text NOT NULL,
  price decimal(10,2) NOT NULL,
  location text NOT NULL,
  images text[] DEFAULT '{}',
  description text,
  quality_report_url text,
  traceability_info text,
  sale_type text DEFAULT 'retail' CHECK (sale_type IN ('retail', 'processing', 'wholesale')),
  status text DEFAULT 'available' CHECK (status IN ('available', 'sold', 'reserved')),
  created_at timestamptz DEFAULT now()
);

-- 信用认证表
CREATE TABLE IF NOT EXISTS credit_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  id_card_front_url text,
  id_card_back_url text,
  face_image_url text,
  id_card_verified boolean DEFAULT false,
  face_verified boolean DEFAULT false,
  verification_status text DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  verified_at timestamptz,
  verification_notes text,
  created_at timestamptz DEFAULT now()
);

-- 启用行级安全策略
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE agricultural_supplies ENABLE ROW LEVEL SECURITY;
ALTER TABLE shopping_cart ENABLE ROW LEVEL SECURITY;
ALTER TABLE machinery ENABLE ROW LEVEL SECURITY;
ALTER TABLE machinery_rentals ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_services ENABLE ROW LEVEL SECURITY;
ALTER TABLE maintenance_bookings ENABLE ROW LEVEL SECURITY;
ALTER TABLE farming_prescriptions ENABLE ROW LEVEL SECURITY;
ALTER TABLE pest_warnings ENABLE ROW LEVEL SECURITY;
ALTER TABLE agricultural_products ENABLE ROW LEVEL SECURITY;
ALTER TABLE credit_verifications ENABLE ROW LEVEL SECURITY;

-- 用户表策略
CREATE POLICY "用户可查看所有资料" ON users FOR SELECT TO authenticated USING (true);
CREATE POLICY "用户可更新自己资料" ON users FOR UPDATE TO authenticated USING (auth.uid() = id) WITH CHECK (auth.uid() = id);
CREATE POLICY "用户可创建自己资料" ON users FOR INSERT TO authenticated WITH CHECK (auth.uid() = id);

-- 农资供应表策略
CREATE POLICY "任何人可查看农资产品" ON agricultural_supplies FOR SELECT TO authenticated USING (true);

-- 购物车表策略
CREATE POLICY "用户可查看自己购物车" ON shopping_cart FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "用户可添加到自己购物车" ON shopping_cart FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "用户可更新自己购物车" ON shopping_cart FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);
CREATE POLICY "用户可删除自己购物车" ON shopping_cart FOR DELETE TO authenticated USING (auth.uid() = user_id);

-- 农机表策略
CREATE POLICY "任何人可查看农机" ON machinery FOR SELECT TO authenticated USING (true);
CREATE POLICY "机主可管理自己农机" ON machinery FOR ALL TO authenticated USING (auth.uid() = owner_id) WITH CHECK (auth.uid() = owner_id);

-- 农机租赁表策略
CREATE POLICY "用户可查看自己租赁" ON machinery_rentals FOR SELECT TO authenticated USING (auth.uid() = renter_id);
CREATE POLICY "用户可创建租赁" ON machinery_rentals FOR INSERT TO authenticated WITH CHECK (auth.uid() = renter_id);

-- 维护服务表策略
CREATE POLICY "任何人可查看维护服务" ON maintenance_services FOR SELECT TO authenticated USING (true);

-- 维护预约表策略
CREATE POLICY "用户可查看自己预约" ON maintenance_bookings FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "用户可创建预约" ON maintenance_bookings FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 处方农业表策略
CREATE POLICY "用户可查看自己处方" ON farming_prescriptions FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "用户可创建处方" ON farming_prescriptions FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);

-- 病虫害预警表策略
CREATE POLICY "任何人可查看病虫害预警" ON pest_warnings FOR SELECT TO authenticated USING (true);

-- 农产品销售表策略
CREATE POLICY "任何人可查看农产品" ON agricultural_products FOR SELECT TO authenticated USING (true);
CREATE POLICY "卖家可管理自己产品" ON agricultural_products FOR ALL TO authenticated USING (auth.uid() = seller_id) WITH CHECK (auth.uid() = seller_id);

-- 信用认证表策略
CREATE POLICY "用户可查看自己认证" ON credit_verifications FOR SELECT TO authenticated USING (auth.uid() = user_id);
CREATE POLICY "用户可创建自己认证" ON credit_verifications FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
CREATE POLICY "用户可更新自己认证" ON credit_verifications FOR UPDATE TO authenticated USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- 创建索引优化性能
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_category ON agricultural_supplies(category);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_brand ON agricultural_supplies(brand);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_rating ON agricultural_supplies(rating);
CREATE INDEX IF NOT EXISTS idx_agricultural_supplies_price ON agricultural_supplies(price);

CREATE INDEX IF NOT EXISTS idx_shopping_cart_user ON shopping_cart(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_product ON shopping_cart(product_id);

CREATE INDEX IF NOT EXISTS idx_machinery_category ON machinery(category);
CREATE INDEX IF NOT EXISTS idx_machinery_location ON machinery(location);
CREATE INDEX IF NOT EXISTS idx_machinery_condition ON machinery(condition);
CREATE INDEX IF NOT EXISTS idx_machinery_owner ON machinery(owner_id);

CREATE INDEX IF NOT EXISTS idx_machinery_rentals_renter ON machinery_rentals(renter_id);
CREATE INDEX IF NOT EXISTS idx_machinery_rentals_machinery ON machinery_rentals(machinery_id);

CREATE INDEX IF NOT EXISTS idx_supplies_category ON agricultural_supplies(category);
CREATE INDEX IF NOT EXISTS idx_products_category ON agricultural_products(category);
CREATE INDEX IF NOT EXISTS idx_products_seller ON agricultural_products(seller_id);
CREATE INDEX IF NOT EXISTS idx_pest_warnings_location ON pest_warnings(location);
CREATE INDEX IF NOT EXISTS idx_credit_verifications_user ON credit_verifications(user_id);

-- 插入示例数据 - 农资供应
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
  )
ON CONFLICT DO NOTHING;

-- 插入示例数据 - 农机设备
INSERT INTO machinery (
  category, name, model, description, daily_rate, monthly_rate,
  location, current_location, delivery_locations,
  available_from, available_to, image_url,
  requires_operator, operator_rate, available_quantity,
  condition, features, specifications, owner_id
) VALUES
  -- 耕作机械
  (
    'tillage', '大型拖拉机', 'DT-1804',
    '180马力四驱拖拉机', 800.00, 18000.00,
    '山东省潍坊市', '潍坊市寒亭区农机站',
    ARRAY['潍坊市区', '青州市', '寿光市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/tractor.jpg',
    true, 200.00, 3, 'excellent',
    ARRAY['四驱', '动力强', '省油'],
    '{"马力": "180hp", "驱动": "4WD", "油耗": "25L/h", "重量": "6500kg"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),
  (
    'tillage', '旋耕机', 'XG-200',
    '2米宽幅旋耕机', 350.00, 8000.00,
    '河南省郑州市', '郑州市中牟县农机中心',
    ARRAY['郑州市区', '中牟县', '新郑市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/yang.png',
    false, 0, 5, 'good',
    ARRAY['效率高', '耕深可调', '坚固耐用'],
    '{"宽度": "2.0m", "耕深": "15-25cm", "刀片数": "48", "配套动力": "80-100hp"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),

  -- 播种机械
  (
    'planting', '玉米播种机', 'BZ-6',
    '6行精密播种机', 450.00, 10000.00,
    '吉林省长春市', '长春市九台区农机合作社',
    ARRAY['长春市区', '九台区', '德惠市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/bo.png',
    true, 150.00, 4, 'excellent',
    ARRAY['精密播种', '施肥一体', '行距可调'],
    '{"行数": "6行", "行距": "40-70cm", "播种深度": "3-8cm", "作业效率": "1-1.5ha/h"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),
  (
    'planting', '水稻插秧机', 'CY-8',
    '8行乘坐式插秧机', 600.00, 13000.00,
    '江苏省南京市', '南京市六合区农机站',
    ARRAY['南京市区', '六合区', '溧水区'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/yang.png',
    true, 180.00, 2, 'new',
    ARRAY['乘坐操作', '效率高', '插秧均匀'],
    '{"行数": "8行", "行距": "30cm", "插秧深度": "1-3cm", "作业效率": "0.3-0.5ha/h"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),

  -- 收获机械
  (
    'harvesting', '小麦收割机', 'SG-4LZ-8',
    '大型联合收割机', 1200.00, 28000.00,
    '河北省石家庄市', '石家庄市藁城区农机中心',
    ARRAY['石家庄市区', '藁城区', '正定县'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/1595108/pexels-photo-1595108.jpeg',
    true, 300.00, 2, 'excellent',
    ARRAY['收割清选', '效率高', 'GPS导航'],
    '{"割幅": "3.0m", "粮仓": "5500L", "总损失率": "≤1.5%", "作业效率": "1-1.5ha/h"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),
  (
    'harvesting', '玉米收割机', 'YM-4',
    '4行自走式玉米收割机', 1000.00, 24000.00,
    '黑龙江省哈尔滨市', '哈尔滨市双城区合作社',
    ARRAY['哈尔滨市区', '双城区', '五常市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '6 months',
    'https://images.pexels.com/photos/163752/harvest-grain-combine-arable-farming-163752.jpeg',
    true, 280.00, 3, 'good',
    ARRAY['剥皮清选', '秸秆粉碎', '适应性强'],
    '{"行数": "4行", "粮仓": "4000L", "剥净率": "≥95%", "作业效率": "0.8-1.2ha/h"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),

  -- 灌溉设备
  (
    'irrigation', '喷灌机', 'JP-90',
    '自动卷盘喷灌系统', 380.00, 8500.00,
    '新疆乌鲁木齐市', '乌鲁木齐米东区农机站',
    ARRAY['乌鲁木齐市区', '米东区', '昌吉市'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/ji.png',
    false, 0, 6, 'excellent',
    ARRAY['自动卷盘', '节水', '覆盖广'],
    '{"喷灌宽度": "20-30m", "流量": "15-30m³/h", "控制面积": "5-8ha", "喷灌均匀度": "≥85%"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  ),
  (
    'irrigation', '移动水泵', 'SB-8',
    '大功率柴油水泵', 200.00, 4500.00,
    '山西省太原市', '太原市晋源区服务站',
    ARRAY['太原市区', '晋源区', '清徐县'],
    CURRENT_DATE, CURRENT_DATE + INTERVAL '1 year',
    'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/machinery/beng.png',
    false, 0, 8, 'good',
    ARRAY['动力强劲', '移动便捷', '省油耐用'],
    '{"功率": "15hp", "流量": "100m³/h", "扬程": "30m", "吸程": "8m"}'::jsonb,
    (SELECT id FROM users LIMIT 1)
  )
ON CONFLICT DO NOTHING;

-- 插入示例数据 - 维护服务
INSERT INTO maintenance_services (service_type, name, description, price, duration_hours) VALUES
  ('routine', '常规保养', '更换机油、滤清器、检查各项功能', 200.00, 2),
  ('repair', '发动机维修', '诊断和修复发动机故障', 500.00, 4),
  ('parts_replacement', '零部件更换', '更换磨损的零部件', 300.00, 3)
ON CONFLICT DO NOTHING;

-- 插入示例数据 - 病虫害预警
INSERT INTO pest_warnings (location, crop_type, pest_type, risk_level, prevention_measures, valid_from, valid_to) VALUES
  ('华北地区', '玉米', '玉米螟', 'high', '及时清除田间杂草，使用杀虫剂防治', '2024-01-01', '2024-01-31'),
  ('江南地区', '水稻', '稻飞虱', 'medium', '合理密植，保持田间通风透光', '2024-01-01', '2024-01-31')
ON CONFLICT DO NOTHING;

-- 验证迁移成功
DO $$
DECLARE
  supplies_count integer;
  machinery_count integer;
  services_count integer;
  warnings_count integer;
  credit_verifications_count integer;
BEGIN
  SELECT COUNT(*) INTO supplies_count FROM agricultural_supplies;
  SELECT COUNT(*) INTO machinery_count FROM machinery;
  SELECT COUNT(*) INTO services_count FROM maintenance_services;
  SELECT COUNT(*) INTO warnings_count FROM pest_warnings;
  SELECT COUNT(*) INTO credit_verifications_count FROM credit_verifications;
  
  RAISE NOTICE '=========================================';
  RAISE NOTICE '农租惠平台数据库迁移完成！';
  RAISE NOTICE '=========================================';
  RAISE NOTICE '农资产品数量: %', supplies_count;
  RAISE NOTICE '农机设备数量: %', machinery_count;
  RAISE NOTICE '维护服务数量: %', services_count;
  RAISE NOTICE '病虫害预警数量: %', warnings_count;
  RAISE NOTICE '信用认证表数量: %', credit_verifications_count;
  RAISE NOTICE '-----------------------------------------';
  RAISE NOTICE '已创建表:';
  RAISE NOTICE '- users (用户表)';
  RAISE NOTICE '- agricultural_supplies (农资供应表)';
  RAISE NOTICE '- shopping_cart (购物车表)';
  RAISE NOTICE '- machinery (农机表)';
  RAISE NOTICE '- machinery_rentals (农机租赁表)';
  RAISE NOTICE '- maintenance_services (维护服务表)';
  RAISE NOTICE '- maintenance_bookings (维护预约表)';
  RAISE NOTICE '- farming_prescriptions (处方农业表)';
  RAISE NOTICE '- pest_warnings (病虫害预警表)';
  RAISE NOTICE '- agricultural_products (农产品销售表)';
  RAISE NOTICE '- credit_verifications (信用认证表)';
  RAISE NOTICE '=========================================';
END $$;                                                                                          