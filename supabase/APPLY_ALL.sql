-- ============================================================================
-- 农租惠 · 全部数据库迁移（一键执行版）
-- ============================================================================
-- 用法：Supabase 控制台 → 左侧 SQL Editor → New query → 整段粘贴本文件 → Run
-- 适用：全新数据库（从未执行过任何迁移）。已执行过部分迁移的库请勿整段重跑。
-- 本文件按文件名（时间戳）顺序合并了 migrations/ 下全部迁移，
-- 每段之间用注释标注来源，若某段报错可快速定位到原始文件。
-- 执行完成后，再单独运行 supabase/verify_migrations.sql 自检。
-- ============================================================================


-- >>>>>>>>>>> migrations/20251013073045_create_agricultural_platform_schema.sql <<<<<<<<<<<

/*
  # Agricultural Platform Database Schema

  ## Overview
  Complete database schema for the 农租惠 (Agricultural Services Platform) with six main modules.

  ## New Tables
  
  ### 1. users
  - `id` (uuid, primary key) - User unique identifier
  - `email` (text, unique) - User email for authentication
  - `full_name` (text) - User's full name
  - `phone` (text) - Contact phone number
  - `user_type` (text) - Type: farmer, buyer, service_provider
  - `location` (text) - User location
  - `created_at` (timestamptz) - Account creation timestamp
  
  ### 2. agricultural_supplies
  - `id` (uuid, primary key) - Product identifier
  - `category` (text) - Category: seeds, fertilizer, pesticide, tools
  - `name` (text) - Product name
  - `description` (text) - Product description
  - `specifications` (text) - Product specifications
  - `price` (decimal) - Product price
  - `supplier` (text) - Supplier name
  - `supplier_contact` (text) - Supplier contact info
  - `image_url` (text) - Product image URL
  - `purchase_link` (text) - External purchase link
  - `usage_instructions` (text) - Usage instructions
  - `created_at` (timestamptz) - Record creation time
  
  ### 3. machinery
  - `id` (uuid, primary key) - Machinery identifier
  - `category` (text) - Type: tillage, planting, harvesting, irrigation
  - `name` (text) - Machinery name
  - `model` (text) - Model number
  - `description` (text) - Machinery description
  - `daily_rate` (decimal) - Daily rental rate
  - `location` (text) - Equipment location
  - `available_from` (date) - Available start date
  - `available_to` (date) - Available end date
  - `image_url` (text) - Equipment image
  - `requires_operator` (boolean) - Operator availability
  - `operator_rate` (decimal) - Operator daily rate
  - `owner_id` (uuid) - Reference to users
  - `created_at` (timestamptz) - Record creation time
  
  ### 4. machinery_rentals
  - `id` (uuid, primary key) - Rental record identifier
  - `machinery_id` (uuid) - Reference to machinery
  - `renter_id` (uuid) - Reference to users
  - `start_date` (date) - Rental start date
  - `end_date` (date) - Rental end date
  - `with_operator` (boolean) - Operator included
  - `total_cost` (decimal) - Total rental cost
  - `status` (text) - Status: pending, confirmed, completed, cancelled
  - `created_at` (timestamptz) - Booking creation time
  
  ### 5. maintenance_services
  - `id` (uuid, primary key) - Service identifier
  - `service_type` (text) - Type: routine, repair, parts_replacement
  - `name` (text) - Service name
  - `description` (text) - Service description
  - `price` (decimal) - Service price
  - `duration_hours` (integer) - Estimated duration
  - `created_at` (timestamptz) - Record creation time
  
  ### 6. maintenance_bookings
  - `id` (uuid, primary key) - Booking identifier
  - `user_id` (uuid) - Reference to users
  - `service_id` (uuid) - Reference to maintenance_services
  - `scheduled_date` (date) - Service date
  - `scheduled_time` (text) - Service time slot
  - `machinery_info` (text) - Machinery information
  - `issue_description` (text) - Problem description
  - `issue_images` (text[]) - Array of image URLs
  - `status` (text) - Status: pending, confirmed, in_progress, completed
  - `created_at` (timestamptz) - Booking creation time
  
  ### 7. farming_prescriptions
  - `id` (uuid, primary key) - Prescription identifier
  - `user_id` (uuid) - Reference to users
  - `crop_type` (text) - Type of crop
  - `field_area` (decimal) - Field area in hectares
  - `soil_type` (text) - Soil type
  - `planting_history` (text) - Previous planting history
  - `fertilizer_plan` (jsonb) - Fertilization recommendations
  - `irrigation_plan` (jsonb) - Irrigation recommendations
  - `rotation_suggestions` (text) - Crop rotation suggestions
  - `created_at` (timestamptz) - Prescription creation time
  
  ### 8. pest_warnings
  - `id` (uuid, primary key) - Warning identifier
  - `location` (text) - Geographic location
  - `crop_type` (text) - Affected crop type
  - `pest_type` (text) - Pest or disease type
  - `risk_level` (text) - Risk level: low, medium, high
  - `prevention_measures` (text) - Prevention recommendations
  - `valid_from` (date) - Warning start date
  - `valid_to` (date) - Warning end date
  - `created_at` (timestamptz) - Warning creation time
  
  ### 9. agricultural_products
  - `id` (uuid, primary key) - Product identifier
  - `seller_id` (uuid) - Reference to users
  - `product_name` (text) - Product name
  - `category` (text) - Product category
  - `specifications` (text) - Product specifications
  - `quantity` (decimal) - Available quantity
  - `unit` (text) - Unit of measurement
  - `price` (decimal) - Price per unit
  - `location` (text) - Product location
  - `images` (text[]) - Product images array
  - `description` (text) - Product description
  - `quality_report_url` (text) - Quality report link
  - `traceability_info` (text) - Product traceability info
  - `sale_type` (text) - Type: retail, processing, wholesale
  - `status` (text) - Status: available, sold, reserved
  - `created_at` (timestamptz) - Listing creation time

  ## Security
  Enable RLS on all tables and create appropriate policies for authenticated users.
*/

-- Create users table
CREATE TABLE IF NOT EXISTS users (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  full_name text NOT NULL,
  phone text,
  user_type text DEFAULT 'farmer' CHECK (user_type IN ('farmer', 'buyer', 'service_provider')),
  location text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE users ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view all profiles"
  ON users FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Users can update own profile"
  ON users FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Users can insert own profile"
  ON users FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = id);

-- Create agricultural_supplies table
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
  created_at timestamptz DEFAULT now()
);

ALTER TABLE agricultural_supplies ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view agricultural supplies"
  ON agricultural_supplies FOR SELECT
  TO authenticated
  USING (true);

-- Create machinery table
CREATE TABLE IF NOT EXISTS machinery (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category text NOT NULL CHECK (category IN ('tillage', 'planting', 'harvesting', 'irrigation')),
  name text NOT NULL,
  model text NOT NULL,
  description text,
  daily_rate decimal(10,2) NOT NULL,
  location text NOT NULL,
  available_from date DEFAULT CURRENT_DATE,
  available_to date,
  image_url text,
  requires_operator boolean DEFAULT false,
  operator_rate decimal(10,2) DEFAULT 0,
  owner_id uuid REFERENCES users(id),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE machinery ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view machinery"
  ON machinery FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Owners can manage their machinery"
  ON machinery FOR ALL
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- Create machinery_rentals table
CREATE TABLE IF NOT EXISTS machinery_rentals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  machinery_id uuid REFERENCES machinery(id) NOT NULL,
  renter_id uuid REFERENCES users(id) NOT NULL,
  start_date date NOT NULL,
  end_date date NOT NULL,
  with_operator boolean DEFAULT false,
  total_cost decimal(10,2) NOT NULL,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'confirmed', 'completed', 'cancelled')),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE machinery_rentals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their rentals"
  ON machinery_rentals FOR SELECT
  TO authenticated
  USING (auth.uid() = renter_id);

CREATE POLICY "Users can create rentals"
  ON machinery_rentals FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = renter_id);

-- Create maintenance_services table
CREATE TABLE IF NOT EXISTS maintenance_services (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  service_type text NOT NULL CHECK (service_type IN ('routine', 'repair', 'parts_replacement')),
  name text NOT NULL,
  description text,
  price decimal(10,2) NOT NULL,
  duration_hours integer DEFAULT 2,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE maintenance_services ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view maintenance services"
  ON maintenance_services FOR SELECT
  TO authenticated
  USING (true);

-- Create maintenance_bookings table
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

ALTER TABLE maintenance_bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their bookings"
  ON maintenance_bookings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create bookings"
  ON maintenance_bookings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create farming_prescriptions table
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

ALTER TABLE farming_prescriptions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their prescriptions"
  ON farming_prescriptions FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create prescriptions"
  ON farming_prescriptions FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Create pest_warnings table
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

ALTER TABLE pest_warnings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view pest warnings"
  ON pest_warnings FOR SELECT
  TO authenticated
  USING (true);

-- Create agricultural_products table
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

ALTER TABLE agricultural_products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view available products"
  ON agricultural_products FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Sellers can manage their products"
  ON agricultural_products FOR ALL
  TO authenticated
  USING (auth.uid() = seller_id)
  WITH CHECK (auth.uid() = seller_id);

-- Create indexes for better performance
CREATE INDEX IF NOT EXISTS idx_machinery_location ON machinery(location);
CREATE INDEX IF NOT EXISTS idx_machinery_category ON machinery(category);
CREATE INDEX IF NOT EXISTS idx_supplies_category ON agricultural_supplies(category);
CREATE INDEX IF NOT EXISTS idx_products_category ON agricultural_products(category);
CREATE INDEX IF NOT EXISTS idx_products_seller ON agricultural_products(seller_id);
CREATE INDEX IF NOT EXISTS idx_pest_warnings_location ON pest_warnings(location);


-- >>>>>>>>>>> migrations/20251014155215_enhance_maintenance_system.sql <<<<<<<<<<<

/*
  # Enhance Maintenance System

  1. New Tables
    - `maintenance_packages`
      - `id` (uuid, primary key)
      - `name` (text) - Package name
      - `service_type` (text) - Type of service
      - `description` (text) - Package description
      - `service_items` (text) - List of service items
      - `price` (numeric) - Package price
      - `duration_hours` (numeric) - Service duration
      - `applicable_scenarios` (text) - When to use this package
      - `created_at` (timestamptz)

    - `repair_orders`
      - `id` (uuid, primary key)
      - `user_id` (uuid) - References auth.users
      - `machinery_type` (text) - Type of machinery
      - `fault_description` (text) - Fault details
      - `urgency_level` (text) - low/medium/high/emergency
      - `location` (text) - Machinery location
      - `contact_name` (text) - Contact person
      - `contact_phone` (text) - Contact phone
      - `fault_photos` (text[]) - Array of photo URLs
      - `status` (text) - matching/accepted/in_progress/completed/cancelled
      - `technician_id` (uuid) - References technicians
      - `estimated_arrival` (timestamptz) - ETA
      - `actual_arrival` (timestamptz) - Actual arrival time
      - `completion_time` (timestamptz) - Completion time
      - `total_cost` (numeric) - Total repair cost
      - `payment_status` (text) - pending/paid
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `technicians`
      - `id` (uuid, primary key)
      - `name` (text) - Technician name
      - `phone` (text) - Contact phone
      - `specialties` (text[]) - Array of specialties
      - `rating` (numeric) - Average rating
      - `available` (boolean) - Availability status
      - `created_at` (timestamptz)

    - `repair_progress_updates`
      - `id` (uuid, primary key)
      - `order_id` (uuid) - References repair_orders
      - `status` (text) - Progress status
      - `message` (text) - Update message
      - `photos` (text[]) - Progress photos
      - `created_at` (timestamptz)

    - `repair_items`
      - `id` (uuid, primary key)
      - `order_id` (uuid) - References repair_orders
      - `item_name` (text) - Repair item name
      - `item_type` (text) - labor/parts
      - `quantity` (numeric) - Quantity
      - `unit_price` (numeric) - Unit price
      - `total_price` (numeric) - Total price
      - `created_at` (timestamptz)

  2. Modifications
    - Update `maintenance_bookings` table with additional fields
    - Add columns for farmer information and detailed booking info

  3. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users
*/

-- Create maintenance packages table
CREATE TABLE IF NOT EXISTS maintenance_packages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  service_type text NOT NULL,
  description text NOT NULL,
  service_items text NOT NULL,
  price numeric NOT NULL DEFAULT 0,
  duration_hours numeric NOT NULL DEFAULT 1,
  applicable_scenarios text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE maintenance_packages ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view maintenance packages"
  ON maintenance_packages FOR SELECT
  TO public
  USING (true);

-- Create technicians table
CREATE TABLE IF NOT EXISTS technicians (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  phone text NOT NULL,
  specialties text[] DEFAULT '{}',
  rating numeric DEFAULT 5.0,
  available boolean DEFAULT true,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE technicians ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view technicians"
  ON technicians FOR SELECT
  TO public
  USING (true);

-- Create repair orders table
CREATE TABLE IF NOT EXISTS repair_orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users NOT NULL,
  machinery_type text NOT NULL,
  fault_description text NOT NULL,
  urgency_level text NOT NULL DEFAULT 'medium',
  location text NOT NULL,
  contact_name text NOT NULL,
  contact_phone text NOT NULL,
  fault_photos text[] DEFAULT '{}',
  status text NOT NULL DEFAULT 'matching',
  technician_id uuid REFERENCES technicians,
  estimated_arrival timestamptz,
  actual_arrival timestamptz,
  completion_time timestamptz,
  total_cost numeric DEFAULT 0,
  payment_status text DEFAULT 'pending',
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE repair_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own repair orders"
  ON repair_orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create repair orders"
  ON repair_orders FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own repair orders"
  ON repair_orders FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create repair progress updates table
CREATE TABLE IF NOT EXISTS repair_progress_updates (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES repair_orders NOT NULL,
  status text NOT NULL,
  message text NOT NULL,
  photos text[] DEFAULT '{}',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE repair_progress_updates ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view progress for their orders"
  ON repair_progress_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM repair_orders
      WHERE repair_orders.id = repair_progress_updates.order_id
      AND repair_orders.user_id = auth.uid()
    )
  );

-- Create repair items table
CREATE TABLE IF NOT EXISTS repair_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES repair_orders NOT NULL,
  item_name text NOT NULL,
  item_type text NOT NULL DEFAULT 'labor',
  quantity numeric DEFAULT 1,
  unit_price numeric DEFAULT 0,
  total_price numeric DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE repair_items ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view items for their orders"
  ON repair_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM repair_orders
      WHERE repair_orders.id = repair_items.order_id
      AND repair_orders.user_id = auth.uid()
    )
  );

-- Add additional fields to maintenance_bookings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_bookings' AND column_name = 'contact_name'
  ) THEN
    ALTER TABLE maintenance_bookings ADD COLUMN contact_name text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_bookings' AND column_name = 'contact_phone'
  ) THEN
    ALTER TABLE maintenance_bookings ADD COLUMN contact_phone text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_bookings' AND column_name = 'location'
  ) THEN
    ALTER TABLE maintenance_bookings ADD COLUMN location text;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'maintenance_bookings' AND column_name = 'package_id'
  ) THEN
    ALTER TABLE maintenance_bookings ADD COLUMN package_id uuid REFERENCES maintenance_packages;
  END IF;
END $$;

-- Insert sample maintenance packages
INSERT INTO maintenance_packages (name, service_type, description, service_items, price, duration_hours, applicable_scenarios)
VALUES
  ('基础保养套餐', 'routine', '适合新机或定期保养', '机油更换\n空气滤清器清洁\n燃油滤清器检查\n轮胎气压检查\n基础润滑保养', 280, 2, '新购机器首次保养\n每使用100小时\n季节性保养'),
  ('深度保养套餐', 'routine', '全面检查与深度养护', '全部基础保养项目\n发动机深度清洁\n传动系统检查\n电气系统检测\n液压系统维护\n防锈处理', 680, 4, '使用300小时以上\n长期闲置后重启\n年度大保养'),
  ('收割季专项保养', 'routine', '收割季节专用保养', '刀片锋利度检查\n脱粒系统清理\n收割平台调整\n输送带检查\n清选系统优化', 450, 3, '收割季开始前\n收割季中期检查\n收割季结束后'),
  ('故障诊断服务', 'repair', '专业故障检测与诊断', '电脑诊断\n全面系统检测\n故障定位\n维修方案制定', 150, 1, '机器出现异常\n性能下降\n不明故障'),
  ('紧急上门维修', 'repair', '24小时紧急响应', '快速响应\n现场诊断\n紧急修复\n临时解决方案', 200, 2, '机器突然故障\n无法正常工作\n田间紧急情况'),
  ('零件更换服务', 'parts_replacement', '专业零件更换', '原厂配件\n专业安装\n功能测试\n质保服务', 100, 1.5, '零件损坏\n性能下降\n定期更换周期到');

-- Insert sample technicians
INSERT INTO technicians (name, phone, specialties, rating, available)
VALUES
  ('张师傅', '13800138001', ARRAY['拖拉机', '收割机', '播种机'], 4.8, true),
  ('李师傅', '13800138002', ARRAY['收割机', '脱粒机'], 4.9, true),
  ('王师傅', '13800138003', ARRAY['拖拉机', '旋耕机', '灌溉设备'], 4.7, true),
  ('赵师傅', '13800138004', ARRAY['收割机', '打捆机'], 4.9, true),
  ('刘师傅', '13800138005', ARRAY['播种机', '施肥机', '喷药机'], 4.6, true);

-- >>>>>>>>>>> migrations/20251015031721_enhance_product_sales_system.sql <<<<<<<<<<<

/*
  # Enhance Product Sales System

  1. New Tables
    - `farmer_cooperatives`
      - `id` (uuid, primary key)
      - `name` (text) - Cooperative name
      - `contact_person` (text) - Contact person
      - `contact_phone` (text) - Contact phone
      - `contact_email` (text) - Contact email
      - `address` (text) - Address
      - `description` (text) - Description
      - `certification` (text[]) - Certifications (organic, green food, etc.)
      - `rating` (numeric) - Rating
      - `created_at` (timestamptz)

    - `products`
      - `id` (uuid, primary key)
      - `name` (text) - Product name
      - `category` (text) - Category
      - `image_url` (text) - Product image URL
      - `origin` (text) - Origin location
      - `price` (numeric) - Price per unit
      - `unit` (text) - Unit (kg, piece, etc.)
      - `min_order` (numeric) - Minimum order quantity
      - `stock` (numeric) - Available stock
      - `cooperative_id` (uuid) - References farmer_cooperatives
      - `tags` (text[]) - Tags (direct supply, organic, fresh picked, etc.)
      - `shipping_method` (text) - Shipping method
      - `description` (text) - Product description
      - `transaction_mode` (text) - Transaction mode (direct, bulk, subscription)
      - `is_featured` (boolean) - Featured product
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `market_demands`
      - `id` (uuid, primary key)
      - `product_category` (text) - Product category
      - `demand_level` (text) - Demand level (high, medium, low)
      - `price_trend` (text) - Price trend (rising, stable, falling)
      - `suggested_price` (numeric) - Suggested price
      - `notes` (text) - Additional notes
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

    - `training_content`
      - `id` (uuid, primary key)
      - `title` (text) - Training title
      - `type` (text) - Type (article, video, live)
      - `category` (text) - Category (marketing, quality, technology, etc.)
      - `content` (text) - Content/Description
      - `thumbnail_url` (text) - Thumbnail image
      - `video_url` (text) - Video URL
      - `live_url` (text) - Live stream URL
      - `live_time` (timestamptz) - Live stream time
      - `author` (text) - Author
      - `views` (integer) - View count
      - `created_at` (timestamptz)

  2. Security
    - Enable RLS on all new tables
    - Add policies for authenticated users and public access
*/

-- Create farmer cooperatives table
CREATE TABLE IF NOT EXISTS farmer_cooperatives (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  contact_person text NOT NULL,
  contact_phone text NOT NULL,
  contact_email text,
  address text NOT NULL,
  description text,
  certification text[] DEFAULT '{}',
  rating numeric DEFAULT 5.0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE farmer_cooperatives ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view cooperatives"
  ON farmer_cooperatives FOR SELECT
  TO public
  USING (true);

-- Create products table
CREATE TABLE IF NOT EXISTS products (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  category text NOT NULL,
  image_url text,
  origin text NOT NULL,
  price numeric NOT NULL DEFAULT 0,
  unit text NOT NULL DEFAULT 'kg',
  min_order numeric NOT NULL DEFAULT 1,
  stock numeric NOT NULL DEFAULT 0,
  cooperative_id uuid REFERENCES farmer_cooperatives,
  tags text[] DEFAULT '{}',
  shipping_method text DEFAULT '标准物流',
  description text,
  transaction_mode text DEFAULT 'direct',
  is_featured boolean DEFAULT false,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE products ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view products"
  ON products FOR SELECT
  TO public
  USING (true);

-- Create market demands table
CREATE TABLE IF NOT EXISTS market_demands (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  product_category text NOT NULL,
  demand_level text NOT NULL,
  price_trend text NOT NULL,
  suggested_price numeric,
  notes text,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE market_demands ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view market demands"
  ON market_demands FOR SELECT
  TO public
  USING (true);

-- Create training content table
CREATE TABLE IF NOT EXISTS training_content (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  type text NOT NULL,
  category text NOT NULL,
  content text NOT NULL,
  thumbnail_url text,
  video_url text,
  live_url text,
  live_time timestamptz,
  author text NOT NULL,
  views integer DEFAULT 0,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE training_content ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Anyone can view training content"
  ON training_content FOR SELECT
  TO public
  USING (true);

-- Insert sample farmer cooperatives
INSERT INTO farmer_cooperatives (name, contact_person, contact_phone, contact_email, address, description, certification, rating)
VALUES
  ('绿源农业合作社', '张经理', '13800138001', 'lvyuan@example.com', '山东省寿光市', '专注有机蔬菜种植20年，拥有3000亩认证有机农场', ARRAY['有机认证', '绿色食品认证', 'GAP认证'], 4.9),
  ('丰收果业合作社', '李主任', '13800138002', 'fengshou@example.com', '陕西省洛川县', '优质苹果产地，年产量5000吨，出口日本、韩国', ARRAY['绿色食品认证', '出口认证'], 4.8),
  ('鲜禾粮油合作社', '王总', '13800138003', 'xianhe@example.com', '黑龙江省五常市', '五常大米核心产区，种植面积10000亩', ARRAY['地理标志认证', '绿色食品认证'], 4.7),
  ('春茶农业合作社', '陈社长', '13800138004', 'chuncha@example.com', '浙江省杭州市西湖区', '西湖龙井核心产区，传承制茶工艺200年', ARRAY['地理标志认证', '有机认证'], 4.9),
  ('牧歌畜牧合作社', '赵场长', '13800138005', 'muge@example.com', '内蒙古呼伦贝尔市', '天然草场放养，无抗生素养殖', ARRAY['绿色食品认证', '无公害认证'], 4.6);

-- Insert sample products
INSERT INTO products (name, category, image_url, origin, price, unit, min_order, stock, cooperative_id, tags, shipping_method, description, transaction_mode, is_featured)
VALUES
  ('有机西红柿', '蔬菜', 'https://images.pexels.com/photos/1327838/pexels-photo-1327838.jpeg', '山东寿光', 8.5, 'kg', 10, 5000, (SELECT id FROM farmer_cooperatives WHERE name = '绿源农业合作社'), ARRAY['产地直供', '有机认证', '当日采摘'], '冷链物流直达', '采用有机种植方式，口感酸甜，营养丰富', 'direct', true),
  ('精品黄瓜', '蔬菜', 'https://images.pexels.com/photos/2329440/pexels-photo-2329440.jpeg', '山东寿光', 6.0, 'kg', 10, 3000, (SELECT id FROM farmer_cooperatives WHERE name = '绿源农业合作社'), ARRAY['产地直供', '绿色认证', '新鲜直达'], '冷链物流直达', '脆嫩多汁，绿色无污染', 'direct', true),
  ('洛川红富士苹果', '水果', 'https://images.pexels.com/photos/672101/pexels-photo-672101.jpeg', '陕西洛川', 12.0, 'kg', 5, 8000, (SELECT id FROM farmer_cooperatives WHERE name = '丰收果业合作社'), ARRAY['产地直供', '绿色认证', '出口品质'], '标准物流', '高海拔种植，糖度高达18度，口感极佳', 'bulk', true),
  ('烟台大樱桃', '水果', 'https://images.pexels.com/photos/966416/pexels-photo-966416.jpeg', '山东烟台', 45.0, 'kg', 2, 1000, (SELECT id FROM farmer_cooperatives WHERE name = '丰收果业合作社'), ARRAY['产地直供', '当日采摘', '限时供应'], '冷链物流直达', '甜度高，果肉饱满，樱桃季限定', 'direct', true),
  ('五常大米', '粮油', 'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/products/rice.png', '黑龙江五常', 15.0, 'kg', 20, 10000, (SELECT id FROM farmer_cooperatives WHERE name = '鲜禾粮油合作社'), ARRAY['地理标志', '绿色认证', '品牌保证'], '标准物流', '五常核心产区，粒粒香软，回味甘甜', 'bulk', true),
  ('东北黑豆', '粮油', 'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/products/blackbeans.png', '黑龙江', 12.0, 'kg', 10, 5000, (SELECT id FROM farmer_cooperatives WHERE name = '鲜禾粮油合作社'), ARRAY['产地直供', '绿色认证'], '标准物流', '高蛋白，营养丰富，颗粒饱满', 'bulk', false),
  ('西湖龙井茶', '茶叶', 'https://images.pexels.com/photos/1638280/pexels-photo-1638280.jpeg', '浙江杭州', 280.0, 'g', 0.1, 500, (SELECT id FROM farmer_cooperatives WHERE name = '春茶农业合作社'), ARRAY['地理标志', '有机认证', '明前茶'], '标准物流', '明前龙井，色泽翠绿，香气清高', 'direct', true),
  ('碧螺春茶', '茶叶', 'https://images.pexels.com/photos/230477/pexels-photo-230477.jpeg', '江苏苏州', 180.0, 'g', 0.1, 300, (SELECT id FROM farmer_cooperatives WHERE name = '春茶农业合作社'), ARRAY['地理标志', '有机认证'], '标准物流', '香气浓郁，滋味鲜醇', 'direct', false),
  ('草原羊肉', '畜牧', 'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/products/mutton1.png', '内蒙古', 55.0, 'kg', 5, 2000, (SELECT id FROM farmer_cooperatives WHERE name = '牧歌畜牧合作社'), ARRAY['产地直供', '绿色认证', '无抗生素'], '冷链物流直达', '天然草场放养，肉质鲜嫩', 'direct', true),
  ('土鸡蛋', '畜牧', 'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/products/egg.png', '内蒙古', 2.5, '个', 30, 5000, (SELECT id FROM farmer_cooperatives WHERE name = '牧歌畜牧合作社'), ARRAY['产地直供', '绿色认证', '散养'], '标准物流', '散养土鸡蛋，蛋黄金黄，营养价值高', 'direct', false);

-- Insert sample market demands
INSERT INTO market_demands (product_category, demand_level, price_trend, suggested_price, notes)
VALUES
  ('蔬菜', 'high', 'rising', 8.0, '冬季蔬菜需求旺盛，尤其是叶菜类。建议增加产量，抓住销售旺季。'),
  ('水果', 'high', 'stable', 25.0, '水果市场稳定，优质水果需求量大。建议提升品质，走高端市场路线。'),
  ('粮油', 'medium', 'stable', 12.0, '粮油市场平稳，价格波动小。建议保持稳定供应，注重品牌建设。'),
  ('茶叶', 'medium', 'rising', 200.0, '春茶季即将到来，市场需求将上升。建议提前备货，保证品质。'),
  ('畜牧', 'high', 'rising', 50.0, '节假日临近，肉类需求增加。建议加大供应，满足市场需求。');

-- Insert sample training content
INSERT INTO training_content (title, type, category, content, thumbnail_url, author, views)
VALUES
  ('如何在电商平台销售农产品', 'article', 'marketing', '详细讲解农产品电商运营策略，包括选品、定价、推广等关键环节。从零开始教你打造爆款农产品。', 'https://images.pexels.com/photos/4050290/pexels-photo-4050290.jpeg', '电商专家 刘老师', 1523),
  ('农产品摄影技巧大全', 'video', 'marketing', '教你如何拍摄出吸引人的农产品照片，提升产品转化率。包括光线运用、构图技巧、后期处理等。', 'https://images.pexels.com/photos/1092671/pexels-photo-1092671.jpeg', '摄影师 王老师', 2341),
  ('有机蔬菜种植技术', 'article', 'technology', '系统介绍有机蔬菜种植的土壤管理、病虫害防治、施肥技巧等核心技术。', 'https://images.pexels.com/photos/1459339/pexels-photo-1459339.jpeg', '农技专家 张老师', 3456),
  ('农产品质量安全管理', 'video', 'quality', '讲解农产品质量安全标准、检测方法、认证流程等重要内容，帮助农户获得资质认证。', 'https://images.pexels.com/photos/5699478/pexels-photo-5699478.jpeg', '质量专家 李老师', 1876),
  ('直播带货实战技巧', 'live', 'marketing', '教你如何通过直播销售农产品，包括直播设备选择、话术设计、互动技巧等。', 'https://images.pexels.com/photos/4050315/pexels-photo-4050315.jpeg', '直播导师 赵老师', 4521),
  ('农产品品牌打造策略', 'article', 'marketing', '从品牌定位、视觉设计、故事营销等方面，教你打造有影响力的农产品品牌。', 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg', '品牌专家 陈老师', 2103);

-- >>>>>>>>>>> migrations/20251016064455_enhance_machinery_details_and_verification.sql <<<<<<<<<<<

/*
  # Enhance Machinery Details and Credit Verification

  ## Changes Made

  ### 1. Modified Tables
    - `machinery` table:
      - Added `delivery_locations` (text[]) - List of locations where equipment can be delivered
      - Added `condition` (text) - Equipment condition: new, excellent, good, fair
      - Added `features` (text[]) - Array of equipment features and capabilities
      - Added `specifications` (jsonb) - Detailed technical specifications
      - Added `current_location` (text) - Current equipment location address

    - `machinery_rentals` table:
      - Added `work_location` (text) - Address where equipment will be used
      - Added `contact_phone` (text) - Renter contact phone
      - Added `contact_name` (text) - Renter contact name
      - Added `rental_days` (integer) - Total rental days
      - Added `delivery_required` (boolean) - Whether delivery is needed
      - Added `delivery_address` (text) - Delivery address if needed
      - Added `credit_verified` (boolean) - Whether credit check passed
      - Added `verification_documents` (jsonb) - Verification document info

  ### 2. New Tables
    - `credit_verifications` table:
      - Stores user credit verification records
      - Includes ID card upload and face recognition status
      - Links to users table

  ### 3. Security
    - Enable RLS on new tables
    - Add policies for authenticated user access
*/

-- Add new columns to machinery table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery' AND column_name = 'delivery_locations'
  ) THEN
    ALTER TABLE machinery ADD COLUMN delivery_locations text[] DEFAULT '{}';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery' AND column_name = 'condition'
  ) THEN
    ALTER TABLE machinery ADD COLUMN condition text DEFAULT 'good' CHECK (condition IN ('new', 'excellent', 'good', 'fair'));
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery' AND column_name = 'features'
  ) THEN
    ALTER TABLE machinery ADD COLUMN features text[] DEFAULT '{}';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery' AND column_name = 'specifications'
  ) THEN
    ALTER TABLE machinery ADD COLUMN specifications jsonb DEFAULT '{}';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery' AND column_name = 'current_location'
  ) THEN
    ALTER TABLE machinery ADD COLUMN current_location text;
  END IF;
END $$;

-- Add new columns to machinery_rentals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'work_location'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN work_location text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'contact_phone'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN contact_phone text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'contact_name'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN contact_name text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'rental_days'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN rental_days integer DEFAULT 1;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'delivery_required'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN delivery_required boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'delivery_address'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN delivery_address text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'credit_verified'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN credit_verified boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'verification_documents'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN verification_documents jsonb DEFAULT '{}';
  END IF;
END $$;

-- Create credit_verifications table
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

ALTER TABLE credit_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own verifications"
  ON credit_verifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own verifications"
  ON credit_verifications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own verifications"
  ON credit_verifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_credit_verifications_user ON credit_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_machinery_condition ON machinery(condition);

-- >>>>>>>>>>> migrations/20251016071905_add_shopping_cart_system.sql <<<<<<<<<<<

/*
  # Add Shopping Cart System

  ## Changes Made

  ### 1. Modified Tables
    - `agricultural_supplies` table:
      - Added `brand` (text) - Product brand name
      - Added `selling_points` (text[]) - Array of key selling points
      - Added `stock_quantity` (integer) - Available stock
      - Added `unit` (text) - Unit of measurement
      - Added `rating` (decimal) - Product rating

  ### 2. New Tables
    - `shopping_cart` table:
      - Stores user shopping cart items
      - Links to users and agricultural_supplies
      - Tracks quantity and added date

  ### 3. Security
    - Enable RLS on shopping_cart table
    - Add policies for users to manage their own cart items
*/

-- Add new columns to agricultural_supplies table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'brand'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN brand text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'selling_points'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN selling_points text[] DEFAULT '{}';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'stock_quantity'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN stock_quantity integer DEFAULT 100;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'unit'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN unit text DEFAULT '件';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'rating'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN rating decimal(2,1) DEFAULT 4.5;
  END IF;
END $$;

-- Create shopping_cart table
CREATE TABLE IF NOT EXISTS shopping_cart (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) NOT NULL,
  quantity integer DEFAULT 1 CHECK (quantity > 0),
  added_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

ALTER TABLE shopping_cart ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cart items"
  ON shopping_cart FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add to own cart"
  ON shopping_cart FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items"
  ON shopping_cart FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items"
  ON shopping_cart FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_shopping_cart_user ON shopping_cart(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_product ON shopping_cart(product_id);

-- >>>>>>>>>>> migrations/20251016150332_enhance_pest_warnings_with_user_and_timerange.sql <<<<<<<<<<<

/*
  # Enhance Pest Warnings System

  ## Overview
  This migration enhances the pest_warnings table to support user-specific pest warnings
  with time range tracking and improved data structure for AI-generated warnings.

  ## Changes Made

  1. Schema Updates
    - Add `user_id` column (uuid, references auth.users)
    - Add `start_date` and `end_date` columns for user-specified time ranges
    - Add `weather_data` column (jsonb) to store weather context used for prediction
    - Add `ai_analysis` column (text) to store detailed AI analysis results
    - Update `valid_from` and `valid_to` to have proper defaults

  2. Data Migration
    - Set default values for existing records

  3. Security Updates
    - Update RLS policies to allow users to view their own warnings
    - Add policies for authenticated users to create their own warnings
    - Ensure warnings without user_id remain publicly visible

  ## Important Notes
  - Existing pest warnings remain publicly accessible
  - New user-generated warnings are private by default
  - AI-generated warnings include detailed analysis and weather context
*/

-- Add new columns to pest_warnings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN start_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN end_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'weather_data'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN weather_data jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'ai_analysis'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN ai_analysis text;
  END IF;
END $$;

-- Create index for efficient user queries
CREATE INDEX IF NOT EXISTS idx_pest_warnings_user_id ON pest_warnings(user_id);
CREATE INDEX IF NOT EXISTS idx_pest_warnings_dates ON pest_warnings(start_date, end_date);

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can read pest warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can create pest warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can update own warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can delete own warnings" ON pest_warnings;

-- Create comprehensive RLS policies
CREATE POLICY "Public warnings are readable by all"
  ON pest_warnings FOR SELECT
  USING (user_id IS NULL);

CREATE POLICY "Users can read own warnings"
  ON pest_warnings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create warnings"
  ON pest_warnings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own warnings"
  ON pest_warnings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own warnings"
  ON pest_warnings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- >>>>>>>>>>> migrations/20251017120000_allow_anonymous_view_supplies_machinery.sql <<<<<<<<<<<

/*
  # Allow anonymous users to view agricultural supplies and machinery

  This migration updates the RLS policies to allow unauthenticated users to view
  agricultural supplies and machinery listings. This enables visitors to browse
  products before logging in.

  ## Changes
    - Drop existing authenticated-only SELECT policies for agricultural_supplies and machinery
    - Create new SELECT policies that allow both authenticated and anonymous users
    - No data changes, only security policy updates

  ## Security Notes
    - Only SELECT (read) access is granted to anonymous users
    - All other operations (INSERT, UPDATE, DELETE) still require authentication
    - Data integrity and user privacy remain protected
*/

-- Drop existing SELECT policies that require authentication
DROP POLICY IF EXISTS "Anyone can view agricultural supplies" ON agricultural_supplies;
DROP POLICY IF EXISTS "Anyone can view machinery" ON machinery;

-- Create new SELECT policies allowing anonymous access
CREATE POLICY "Public can view agricultural supplies"
  ON agricultural_supplies FOR SELECT
  USING (true);

CREATE POLICY "Public can view machinery"
  ON machinery FOR SELECT
  USING (true);


-- >>>>>>>>>>> migrations/20251022100000_add_agricultural_supplies_data.sql <<<<<<<<<<<

-- 删除现有的 agricultural_supplies 表（如果存在）
DROP TABLE IF EXISTS agricultural_supplies CASCADE;

-- 重新创建 agricultural_supplies 表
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

-- 插入完整的农资产品数据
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

-- 验证数据插入成功
SELECT '农资供应表创建成功！数据条数：' || COUNT(*)::text FROM agricultural_supplies;

-- >>>>>>>>>>> migrations/20251022100001_add_machinery_data.sql <<<<<<<<<<<

-- 删除现有的 machinery 表（如果存在）
DROP TABLE IF EXISTS machinery CASCADE;

-- 重新创建 machinery 表
CREATE TABLE machinery (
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

-- 启用行级安全
ALTER TABLE machinery ENABLE ROW LEVEL SECURITY;

-- 创建访问策略
CREATE POLICY "Anyone can view machinery"
  ON machinery FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Owners can manage their machinery"
  ON machinery FOR ALL
  TO authenticated
  USING (auth.uid() = owner_id)
  WITH CHECK (auth.uid() = owner_id);

-- 插入农机设备数据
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
  );

-- 创建索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_machinery_category ON machinery(category);
CREATE INDEX IF NOT EXISTS idx_machinery_location ON machinery(location);
CREATE INDEX IF NOT EXISTS idx_machinery_condition ON machinery(condition);
CREATE INDEX IF NOT EXISTS idx_machinery_owner ON machinery(owner_id);

-- 验证数据插入成功
SELECT '农机租赁表创建成功！设备数量：' || COUNT(*)::text FROM machinery;

-- >>>>>>>>>>> migrations/20251217120000_add_to_cart_function.sql <<<<<<<<<<<

/*
  # 原子化购物车加购，修复竞态与超卖

  前端原实现为「先 SELECT 判断是否存在，再 INSERT/UPDATE」，并发点击或
  多标签页同时加购时会产生竞态：两次请求都读到「不存在」，导致重复行或数量错乱。
  shopping_cart 表已有 UNIQUE(user_id, product_id) 约束，本函数用
  INSERT ... ON CONFLICT DO UPDATE 实现原子累加，并在数据库层校验库存，
  彻底避免超卖。

  ## 变更
    - 新增 add_to_cart(p_product_id, p_quantity) 函数
    - 校验库存、原子累加数量
    - 仅授权给 authenticated 角色；函数内强制校验 auth.uid()

  ## 生效方式
    需先在 Supabase SQL Editor 执行本迁移，前端改动才会生效。
*/

CREATE OR REPLACE FUNCTION public.add_to_cart(p_product_id uuid, p_quantity integer DEFAULT 1)
RETURNS void
LANGUAGE plpgsql
-- 必须用 DEFINER：SELECT ... FOR UPDATE 行锁需要 agricultural_supplies 的表级 UPDATE 权限，
-- 而 authenticated 用户对该表只有 SELECT 策略；函数内已用 auth.uid() 强制隔离用户数据，
-- 因此以函数所有者权限执行是安全的。
SECURITY DEFINER
-- pg_temp 放最后，防止临时表劫持未限定的表名
SET search_path = public, pg_temp
AS $$
DECLARE
  v_stock        integer;
  v_current_qty  integer;
BEGIN
  -- 必须登录
  IF auth.uid() IS NULL THEN
    RAISE EXCEPTION '请先登录后再加入购物车';
  END IF;

  -- 数量必须为正
  IF p_quantity IS NULL OR p_quantity < 1 THEN
    RAISE EXCEPTION '加购数量必须大于 0';
  END IF;

  -- 读取库存（含行锁，防止并发超卖）
  SELECT stock_quantity INTO v_stock
  FROM agricultural_supplies
  WHERE id = p_product_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '商品不存在';
  END IF;

  -- 读取当前购物车数量
  SELECT quantity INTO v_current_qty
  FROM shopping_cart
  WHERE user_id = auth.uid() AND product_id = p_product_id;

  -- 库存校验
  IF COALESCE(v_stock, 0) < COALESCE(v_current_qty, 0) + p_quantity THEN
    RAISE EXCEPTION '库存不足，当前仅剩 % 件', COALESCE(v_stock, 0);
  END IF;

  -- 原子 upsert：存在则累加，不存在则插入
  INSERT INTO shopping_cart (user_id, product_id, quantity)
  VALUES (auth.uid(), p_product_id, p_quantity)
  ON CONFLICT (user_id, product_id)
  DO UPDATE SET quantity = shopping_cart.quantity + EXCLUDED.quantity;
END;
$$;

REVOKE ALL ON FUNCTION public.add_to_cart(uuid, integer) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.add_to_cart(uuid, integer) TO authenticated;


-- >>>>>>>>>>> migrations/20251218120000_secure_credit_verification.sql <<<<<<<<<<<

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


-- >>>>>>>>>>> migrations/20251219120000_create_orders_and_checkout.sql <<<<<<<<<<<

/*
  # 订单系统 + 原子结算

  为农资购物车补上缺失的下单闭环。此前购物车能加购、能改数量，但「去结算」
  按钮无 onClick，数据库中也没有 orders 表——加购后无处下单。

  ## Changes Made

  ### 1. New Tables
    - `orders` 订单主表：订单号、用户、状态、金额快照、收货信息、支付方式
    - `order_items` 订单明细：下单时的商品名/单价/规格快照（不随商品后续改动变化）

  ### 2. Security
    - 两表启用 RLS，用户只能查看自己的订单
    - 用户不可自行 UPDATE 订单状态（无 UPDATE 策略），状态流转留给后台/管理员
    - `checkout_from_cart` 用 SECURITY DEFINER，函数内以 auth.uid() 强制隔离用户

  ### 3. Function
    - `checkout_from_cart`：在一个事务内完成「校验库存 → 记录订单+明细 →
      扣减库存 → 清空购物车」，全程函数内聚，避免前端多次请求导致的竞态/超卖

  幂等性：所有 CREATE 均带 IF NOT EXISTS / CREATE OR REPLACE，DROP POLICY IF EXISTS
  后可安全重复执行。
*/

-- ============================================================
-- 1. 订单主表
-- ============================================================
CREATE TABLE IF NOT EXISTS orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_no text UNIQUE NOT NULL,
  user_id uuid REFERENCES users(id) NOT NULL,
  status text NOT NULL DEFAULT 'pending'
    CHECK (status IN ('pending', 'paid', 'shipped', 'completed', 'cancelled')),
  total_amount decimal(10,2) NOT NULL CHECK (total_amount >= 0),
  recipient_name text NOT NULL,
  recipient_phone text NOT NULL,
  shipping_address text NOT NULL,
  notes text,
  payment_method text NOT NULL DEFAULT 'cod'
    CHECK (payment_method IN ('cod', 'online')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE orders ENABLE ROW LEVEL SECURITY;

-- 用户只能查看自己的订单
DROP POLICY IF EXISTS "Users can view own orders" ON orders;
CREATE POLICY "Users can view own orders"
  ON orders FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 有意不开放 INSERT/UPDATE/DELETE 给前端：下单统一走 checkout_from_cart
-- 函数（SECURITY DEFINER），状态流转留给后台，避免用户自改订单状态/金额

CREATE INDEX IF NOT EXISTS idx_orders_user ON orders(user_id);
CREATE INDEX IF NOT EXISTS idx_orders_created ON orders(created_at DESC);

-- ============================================================
-- 2. 订单明细表
-- ============================================================
CREATE TABLE IF NOT EXISTS order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) NOT NULL,
  -- 下单时快照：商品改名/改价后，历史订单仍显示当时下单的内容
  product_name text NOT NULL,
  product_specifications text,
  image_url text,
  unit text,
  unit_price decimal(10,2) NOT NULL CHECK (unit_price >= 0),
  quantity integer NOT NULL CHECK (quantity > 0),
  subtotal decimal(10,2) NOT NULL CHECK (subtotal >= 0),
  created_at timestamptz DEFAULT now()
);

ALTER TABLE order_items ENABLE ROW LEVEL SECURITY;

-- 用户只能通过自己订单间接查看明细
DROP POLICY IF EXISTS "Users can view own order items" ON order_items;
CREATE POLICY "Users can view own order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM orders o
      WHERE o.id = order_id AND o.user_id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);

-- ============================================================
-- 3. 原子结算函数
-- ============================================================
CREATE OR REPLACE FUNCTION public.checkout_from_cart(
  p_recipient_name text,
  p_recipient_phone text,
  p_shipping_address text,
  p_notes text DEFAULT NULL,
  p_payment_method text DEFAULT 'cod'
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_user_id        uuid := auth.uid();
  v_order_id       uuid;
  v_order_no       text;
  v_total          decimal(10,2) := 0;
  v_item           record;
  v_stock          integer;
  v_subtotal       decimal(10,2);
BEGIN
  -- 登录校验
  IF v_user_id IS NULL THEN
    RAISE EXCEPTION '请先登录后再结算';
  END IF;

  -- 收货信息校验
  IF p_recipient_name IS NULL OR btrim(p_recipient_name) = '' THEN
    RAISE EXCEPTION '请填写收货人姓名';
  END IF;
  IF p_recipient_phone IS NULL OR btrim(p_recipient_phone) = '' THEN
    RAISE EXCEPTION '请填写收货人电话';
  END IF;
  IF p_shipping_address IS NULL OR btrim(p_shipping_address) = '' THEN
    RAISE EXCEPTION '请填写收货地址';
  END IF;

  -- 支付方式校验
  IF p_payment_method NOT IN ('cod', 'online') THEN
    RAISE EXCEPTION '支付方式无效';
  END IF;

  -- 购物车非空校验
  IF NOT EXISTS (SELECT 1 FROM shopping_cart WHERE user_id = v_user_id) THEN
    RAISE EXCEPTION '购物车是空的，请先添加商品';
  END IF;

  -- 生成订单号：时间戳 + 4 位随机数，降低碰撞概率
  v_order_no := 'NZ' || to_char(now(), 'YYYYMMDDHH24MISS')
                || lpad(floor(random() * 10000)::text, 4, '0');

  -- 先建订单主记录，金额稍后累加
  INSERT INTO orders (
    order_no, user_id, status, total_amount,
    recipient_name, recipient_phone, shipping_address, notes, payment_method
  )
  VALUES (
    v_order_no, v_user_id, 'pending', 0,
    btrim(p_recipient_name), btrim(p_recipient_phone), btrim(p_shipping_address),
    p_notes, p_payment_method
  )
  RETURNING id INTO v_order_id;

  -- 遍历购物车：逐项验库存、写明细、扣库存
  FOR v_item IN
    SELECT c.product_id, c.quantity,
           s.name, s.specifications, s.image_url, s.unit, s.price
    FROM shopping_cart c
    JOIN agricultural_supplies s ON s.id = c.product_id
    WHERE c.user_id = v_user_id
    ORDER BY c.added_at
  LOOP
    -- 行锁防止并发下单超卖
    SELECT stock_quantity INTO v_stock
    FROM agricultural_supplies
    WHERE id = v_item.product_id
    FOR UPDATE;

    IF COALESCE(v_stock, 0) < v_item.quantity THEN
      RAISE EXCEPTION '商品「%」库存不足，当前仅剩 % 件', v_item.name, COALESCE(v_stock, 0);
    END IF;

    v_subtotal := round(v_item.price * v_item.quantity, 2);

    INSERT INTO order_items (
      order_id, product_id, product_name, product_specifications,
      image_url, unit, unit_price, quantity, subtotal
    )
    VALUES (
      v_order_id, v_item.product_id, v_item.name, v_item.specifications,
      v_item.image_url, v_item.unit, v_item.price, v_item.quantity, v_subtotal
    );

    UPDATE agricultural_supplies
    SET stock_quantity = stock_quantity - v_item.quantity
    WHERE id = v_item.product_id;

    v_total := v_total + v_subtotal;
  END LOOP;

  -- 回写订单总额
  UPDATE orders SET total_amount = v_total, updated_at = now() WHERE id = v_order_id;

  -- 清空当前用户购物车
  DELETE FROM shopping_cart WHERE user_id = v_user_id;

  RETURN v_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.checkout_from_cart(text, text, text, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.checkout_from_cart(text, text, text, text, text) TO authenticated;

-- 说明：支付网关尚未接入，payment_method='online' 仅为占位，
-- 前端默认走货到付款（cod）。支付能力属于后续 P0 项，需单独接入。


-- >>>>>>>>>>> migrations/20251219130000_admin_verification_review.sql <<<<<<<<<<<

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


-- >>>>>>>>>>> migrations/20251220120000_order_status_flow.sql <<<<<<<<<<<

/*
  # 订单状态流转闭环（发货 / 完成 / 取消 + 库存回滚）

  背景：checkout_from_cart 能下单并扣减库存，但此后订单状态永远停在 pending——
  用户看不到进展、管理员没有发货入口、取消订单也不退库存（库存被永久占用）。
  本迁移补齐状态机、时间线字段与三个受控 RPC，让订单从下单到完结全程闭环。

  ## Changes Made

  ### 1. orders 增加时间线字段
    - shipped_at / completed_at / cancelled_at：各阶段时间戳，前端据此画进度
    - admin_note：管理员操作备注（如发货物流单号）

  ### 2. RLS
    - 管理员可查看全部订单及其明细（用户仍只能看自己的，两条 SELECT 策略 OR 关系）

  ### 3. 三个 SECURITY DEFINER RPC（函数内强制鉴权，不信任前端）
    - cancel_order(p_order_id)：用户取消自己的 pending/paid 订单，并回滚库存
    - confirm_receipt(p_order_id)：用户确认收货 shipped → completed
    - admin_update_order_status(p_order_id, p_status, p_note)：管理员推进状态

  ### 4. 状态机（拒绝跳跃与回退）
    pending  → shipped | cancelled
    paid     → shipped | cancelled
    shipped  → completed
    completed / cancelled 为终态

  库存回滚仅在 cancelled 时执行；行锁 + 终态校验保证同一订单只回滚一次。

  幂等：ALTER ... ADD COLUMN IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS，
  可安全重复执行。
*/

-- ============================================================
-- 1. 订单时间线字段
-- ============================================================
ALTER TABLE orders ADD COLUMN IF NOT EXISTS shipped_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS completed_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at timestamptz;
ALTER TABLE orders ADD COLUMN IF NOT EXISTS admin_note text;

-- ============================================================
-- 2. 管理员可查看全部订单 / 明细
-- ============================================================
DROP POLICY IF EXISTS "Admins can view all orders" ON orders;
CREATE POLICY "Admins can view all orders"
  ON orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

DROP POLICY IF EXISTS "Admins can view all order items" ON order_items;
CREATE POLICY "Admins can view all order items"
  ON order_items FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- ============================================================
-- 3. 公共内部函数：按状态机判定迁移是否合法
-- ============================================================
CREATE OR REPLACE FUNCTION public.order_status_can_transition(
  p_from text,
  p_to text
)
RETURNS boolean
LANGUAGE sql
IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_from IN ('pending', 'paid') AND p_to IN ('shipped', 'cancelled') THEN true
    WHEN p_from = 'shipped' AND p_to = 'completed' THEN true
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.order_status_can_transition(text, text) FROM PUBLIC;

-- ============================================================
-- 4. 内部函数：取消订单时回滚库存（只由上面两个 RPC 调用）
-- ============================================================
CREATE OR REPLACE FUNCTION public._restore_order_stock(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_item record;
BEGIN
  FOR v_item IN
    SELECT product_id, quantity FROM order_items WHERE order_id = p_order_id
  LOOP
    UPDATE agricultural_supplies
    SET stock_quantity = COALESCE(stock_quantity, 0) + v_item.quantity
    WHERE id = v_item.product_id;
  END LOOP;
END;
$$;

REVOKE ALL ON FUNCTION public._restore_order_stock(uuid) FROM PUBLIC;

-- ============================================================
-- 5. 用户取消订单（pending / paid），回滚库存
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_order(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  -- 行锁：防止并发取消/发货交错
  SELECT user_id, status INTO v_owner, v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF v_owner <> v_uid THEN
    RAISE EXCEPTION '无权操作该订单';
  END IF;
  IF v_status NOT IN ('pending', 'paid') THEN
    RAISE EXCEPTION '当前状态（%）不可取消，仅未发货订单可取消', v_status;
  END IF;

  PERFORM public._restore_order_stock(p_order_id);

  UPDATE orders
  SET status = 'cancelled', cancelled_at = now(), updated_at = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_order(uuid) TO authenticated;

-- ============================================================
-- 6. 用户确认收货（shipped → completed）
-- ============================================================
CREATE OR REPLACE FUNCTION public.confirm_receipt(p_order_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid    uuid := auth.uid();
  v_owner  uuid;
  v_status text;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  SELECT user_id, status INTO v_owner, v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF v_owner <> v_uid THEN
    RAISE EXCEPTION '无权操作该订单';
  END IF;
  IF v_status <> 'shipped' THEN
    RAISE EXCEPTION '仅配送中的订单可确认收货（当前：%）', v_status;
  END IF;

  UPDATE orders
  SET status = 'completed', completed_at = now(), updated_at = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.confirm_receipt(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.confirm_receipt(uuid) TO authenticated;

-- ============================================================
-- 7. 管理员推进状态（含发货 / 完成 / 取消）
-- ============================================================
CREATE OR REPLACE FUNCTION public.admin_update_order_status(
  p_order_id uuid,
  p_status   text,
  p_note     text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_admin     uuid := auth.uid();
  v_is_admin  boolean;
  v_status    text;
BEGIN
  IF v_admin IS NULL THEN
    RAISE EXCEPTION '请先登录';
  END IF;

  -- 管理员身份二次校验（不信任前端）
  SELECT EXISTS(SELECT 1 FROM admin_users WHERE user_id = v_admin) INTO v_is_admin;
  IF NOT v_is_admin THEN
    RAISE EXCEPTION '无订单管理权限';
  END IF;

  IF p_status NOT IN ('shipped', 'completed', 'cancelled') THEN
    RAISE EXCEPTION '目标状态无效';
  END IF;

  -- 行锁 + 状态机校验
  SELECT status INTO v_status
  FROM orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF NOT public.order_status_can_transition(v_status, p_status) THEN
    RAISE EXCEPTION '不允许从「%」变更为「%」', v_status, p_status;
  END IF;

  -- 取消需回滚库存
  IF p_status = 'cancelled' THEN
    PERFORM public._restore_order_stock(p_order_id);
  END IF;

  UPDATE orders
  SET status       = p_status,
      admin_note   = CASE WHEN p_note IS NULL THEN admin_note ELSE btrim(p_note) END,
      shipped_at   = CASE WHEN p_status = 'shipped' THEN now() ELSE shipped_at END,
      completed_at = CASE WHEN p_status = 'completed' THEN now() ELSE completed_at END,
      cancelled_at = CASE WHEN p_status = 'cancelled' THEN now() ELSE cancelled_at END,
      updated_at   = now()
  WHERE id = p_order_id;
END;
$$;

REVOKE ALL ON FUNCTION public.admin_update_order_status(uuid, text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.admin_update_order_status(uuid, text, text) TO authenticated;

-- 说明：状态机校验函数在 public schema 下供 SECURITY DEFINER 函数调用；
-- 已 REVOKE PUBLIC，仅函数所有者/管理员角色可执行，前端无法直接调用绕过状态机。


-- >>>>>>>>>>> migrations/20251220130000_notifications.sql <<<<<<<<<<<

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


-- >>>>>>>>>>> migrations/20251220140000_verification_notifications.sql <<<<<<<<<<<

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


-- >>>>>>>>>>> migrations/20251220150000_product_reviews.sql <<<<<<<<<<<

/*
  # 商品评价系统（真实评分回流）

  背景：农资商品卡片的 rating 是写死的默认 4.5，是假数据。
  订单流转闭环后，已完成订单的用户应能评价买过的商品，评分真实回流到商品，
  让卡片展示的是买家口碑而非固定值。

  ## Changes Made

  ### 1. agricultural_supplies 增加 review_count
    - rating 字段已存在（默认 4.5），本迁移新增评价数计数

  ### 2. product_reviews 表
    - 唯一约束 (user_id, product_id, order_id)：同一用户在同一订单里对同一商品只能评一次
    - RLS：所有人可读评价（公示）；写入不开放给前端，统一走 submit_review

  ### 3. submit_review RPC（SECURITY DEFINER）
    - 校验：登录、订单属于本人、订单状态为 completed、
            订单明细确实包含该商品（买过才能评）、评分 1-5、评价内容长度
    - 通过唯一约束兜底防重复提交

  ### 4. 触发器：评价写入后重算商品 rating 与 review_count
    - 取 product_reviews 的 avg(rating) 与 count，回写 agricultural_supplies
    - 无评价时 rating 回落默认 4.5、计数 0

  幂等：全部 CREATE ... IF NOT EXISTS / CREATE OR REPLACE / DROP POLICY IF EXISTS，
  可安全重复执行。
*/

-- ============================================================
-- 1. 商品增加评价数字段
-- ============================================================
ALTER TABLE agricultural_supplies
  ADD COLUMN IF NOT EXISTS review_count integer NOT NULL DEFAULT 0;

-- ============================================================
-- 2. 评价表
-- ============================================================
CREATE TABLE IF NOT EXISTS product_reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) ON DELETE CASCADE NOT NULL,
  order_id uuid REFERENCES orders(id) ON DELETE CASCADE NOT NULL,
  rating integer NOT NULL CHECK (rating BETWEEN 1 AND 5),
  content text,
  created_at timestamptz DEFAULT now(),
  -- 同一用户在同一订单内对同一商品只能评价一次
  CONSTRAINT uq_review_user_product_order UNIQUE (user_id, product_id, order_id)
);

ALTER TABLE product_reviews ENABLE ROW LEVEL SECURITY;

-- 评价公示：登录用户可读全部
DROP POLICY IF EXISTS "Anyone can view product reviews" ON product_reviews;
CREATE POLICY "Anyone can view product reviews"
  ON product_reviews FOR SELECT
  TO authenticated
  USING (true);

-- 有意不建 INSERT/UPDATE/DELETE 策略：写入统一走 submit_review（SECURITY DEFINER），
-- 防止用户伪造「已购」评价或篡改他人评价

CREATE INDEX IF NOT EXISTS idx_reviews_product ON product_reviews(product_id);
CREATE INDEX IF NOT EXISTS idx_reviews_user ON product_reviews(user_id);

-- ============================================================
-- 3. 提交评价函数
-- ============================================================
CREATE OR REPLACE FUNCTION public.submit_review(
  p_product_id uuid,
  p_order_id   uuid,
  p_rating     integer,
  p_content    text DEFAULT NULL
)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v_order_owner uuid;
  v_order_status text;
  v_bought    boolean;
  v_review_id uuid;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录后再评价';
  END IF;

  IF p_rating IS NULL OR p_rating < 1 OR p_rating > 5 THEN
    RAISE EXCEPTION '评分必须为 1 到 5 星';
  END IF;

  IF p_content IS NOT NULL AND length(btrim(p_content)) > 500 THEN
    RAISE EXCEPTION '评价内容不能超过 500 字';
  END IF;

  -- 校验订单归属与状态
  SELECT user_id, status INTO v_order_owner, v_order_status
  FROM orders
  WHERE id = p_order_id;

  IF NOT FOUND THEN
    RAISE EXCEPTION '订单不存在';
  END IF;
  IF v_order_owner <> v_uid THEN
    RAISE EXCEPTION '只能评价自己的订单';
  END IF;
  IF v_order_status <> 'completed' THEN
    RAISE EXCEPTION '订单完成后才能评价（当前状态：%）', v_order_status;
  END IF;

  -- 校验订单明细确实包含该商品（买过才能评）
  SELECT EXISTS(
    SELECT 1 FROM order_items
    WHERE order_id = p_order_id AND product_id = p_product_id
  ) INTO v_bought;

  IF NOT v_bought THEN
    RAISE EXCEPTION '该商品不在此订单中，无法评价';
  END IF;

  INSERT INTO product_reviews (user_id, product_id, order_id, rating, content)
  VALUES (
    v_uid, p_product_id, p_order_id, p_rating,
    CASE WHEN p_content IS NULL OR btrim(p_content) = '' THEN NULL ELSE btrim(p_content) END
  )
  RETURNING id INTO v_review_id;

  RETURN v_review_id;
END;
$$;

REVOKE ALL ON FUNCTION public.submit_review(uuid, uuid, integer, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.submit_review(uuid, uuid, integer, text) TO authenticated;

-- ============================================================
-- 4. 评价写入后重算商品评分
-- ============================================================
CREATE OR REPLACE FUNCTION public._recalc_product_rating()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_product_id uuid := COALESCE(NEW.product_id, OLD.product_id);
  v_avg numeric;
  v_cnt integer;
BEGIN
  SELECT round(avg(rating)::numeric, 1), count(*)::integer
  INTO v_avg, v_cnt
  FROM product_reviews
  WHERE product_id = v_product_id;

  UPDATE agricultural_supplies
  SET rating = COALESCE(v_avg, 4.5),
      review_count = COALESCE(v_cnt, 0)
  WHERE id = v_product_id;

  RETURN COALESCE(NEW, OLD);
END;
$$;

REVOKE ALL ON FUNCTION public._recalc_product_rating() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_recalc_product_rating ON product_reviews;
CREATE TRIGGER trg_recalc_product_rating
  AFTER INSERT OR DELETE ON product_reviews
  FOR EACH ROW
  EXECUTE FUNCTION public._recalc_product_rating();

-- 说明：评价一旦提交不可修改（无 UPDATE 策略），如需删除可由管理员在后台处理；
-- 删除时触发器同样会重算评分。


-- >>>>>>>>>>> migrations/20251220160000_rental_flow.sql <<<<<<<<<<<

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


-- >>>>>>>>>>> migrations/20251220170000_repair_order_flow.sql <<<<<<<<<<<

/*
  # 维修工单闭环：修复越权 + 管理员派单 + 状态流转 + 自动通知

  背景：用户能提交维修工单（repair_orders，status=matching），追踪页也能展示状态，
  但存在两个问题：
  1) RLS 允许用户 UPDATE 自己的工单全部字段 —— 用户可把自己工单直接改成 completed，
     与原实名认证自批同一类越权漏洞；
  2) 管理员没有任何派单/推进状态的入口，工单永远停在 matching。
  本迁移收回越权、补齐受控状态流转，并接入站内信通知。

  ## Changes Made

  ### 1. Security
    - 删除「Users can update own repair orders」策略，用户只能查看/创建工单
    - 管理员查看全部工单：复用 admin_users 白名单
    - 所有状态变更走 SECURITY DEFINER RPC，函数内二次鉴权

  ### 2. 状态机
    - matching → accepted（派单）→ in_progress（上门）→ completed（完成）
    - 任意非终态可 → cancelled（取消）
    - 终态不可回退；行锁 FOR UPDATE 防并发

  ### 3. 自动通知 + 进度
    - 状态变更触发器写 repair 通知（带维修类型 + 师傅姓名）
    - 同时写一条 repair_progress_updates，追踪页时间线可见

  ### 4. 通知扩展
    - notifications.type CHECK 增加 'repair'
    - notifications 增加 related_repair_id 列

  幂等：全部 CREATE IF NOT EXISTS / OR REPLACE / DROP IF EXISTS，可安全重复执行。
*/

-- ============================================================
-- 1. 收回用户 UPDATE 越权 + 管理员查看策略
-- ============================================================
DROP POLICY IF EXISTS "Users can update own repair orders" ON repair_orders;

DROP POLICY IF EXISTS "Admins can view all repair orders" ON repair_orders;
CREATE POLICY "Admins can view all repair orders"
  ON repair_orders FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- 进度表管理员可读
DROP POLICY IF EXISTS "Admins can view all repair progress" ON repair_progress_updates;
CREATE POLICY "Admins can view all repair progress"
  ON repair_progress_updates FOR SELECT
  TO authenticated
  USING (
    EXISTS (SELECT 1 FROM admin_users WHERE user_id = auth.uid())
  );

-- ============================================================
-- 2. 扩展 notifications 支持维修类型
-- ============================================================
ALTER TABLE notifications DROP CONSTRAINT IF EXISTS notifications_type_check;
ALTER TABLE notifications
  ADD CONSTRAINT notifications_type_check
  CHECK (type IN ('order', 'verification', 'system', 'rental', 'repair'));
ALTER TABLE notifications
  ADD COLUMN IF NOT EXISTS related_repair_id uuid;

-- ============================================================
-- 3. 状态机校验
-- ============================================================
CREATE OR REPLACE FUNCTION public.repair_status_can_transition(p_from text, p_to text)
RETURNS boolean
LANGUAGE sql IMMUTABLE
AS $$
  SELECT CASE
    WHEN p_from = p_to THEN false
    WHEN p_from = 'matching'    AND p_to IN ('accepted', 'cancelled') THEN true
    WHEN p_from = 'accepted'    AND p_to IN ('in_progress', 'cancelled') THEN true
    WHEN p_from = 'in_progress' AND p_to IN ('completed', 'cancelled') THEN true
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public.repair_status_can_transition(text, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.repair_status_can_transition(text, text) TO authenticated;

-- ============================================================
-- 4. 管理员推进工单状态（含派单）
-- ============================================================
CREATE OR REPLACE FUNCTION public.update_repair_order(
  p_order_id uuid,
  p_status text,
  p_technician_id uuid DEFAULT NULL,
  p_note text DEFAULT NULL
)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid   uuid := auth.uid();
  v_old   text;
  v_tech  text;
BEGIN
  IF v_uid IS NULL OR NOT EXISTS (SELECT 1 FROM admin_users WHERE user_id = v_uid) THEN
    RAISE EXCEPTION '无维修工单管理权限';
  END IF;
  IF p_status NOT IN ('accepted', 'in_progress', 'completed', 'cancelled') THEN
    RAISE EXCEPTION '无效的目标状态';
  END IF;

  SELECT status INTO v_old FROM repair_orders WHERE id = p_order_id FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '工单不存在';
  END IF;
  IF NOT repair_status_can_transition(v_old, p_status) THEN
    RAISE EXCEPTION '不允许从 % 变更为 %', v_old, p_status;
  END IF;

  -- 派单时必须选技师
  IF p_status = 'accepted' AND p_technician_id IS NULL THEN
    RAISE EXCEPTION '派单时必须选择维修师傅';
  END IF;
  IF p_technician_id IS NOT NULL THEN
    SELECT name INTO v_tech FROM technicians WHERE id = p_technician_id;
    IF NOT FOUND THEN
      RAISE EXCEPTION '维修师傅不存在';
    END IF;
  END IF;

  UPDATE repair_orders
  SET status = p_status,
      technician_id = COALESCE(p_technician_id, technician_id),
      estimated_arrival = CASE WHEN p_status = 'accepted' THEN now() + interval '1 day' ELSE estimated_arrival END,
      actual_arrival = CASE WHEN p_status = 'in_progress' THEN now() ELSE actual_arrival END,
      completion_time = CASE WHEN p_status = 'completed' THEN now() ELSE completion_time END,
      updated_at = now()
  WHERE id = p_order_id;

  -- 写进度记录
  INSERT INTO repair_progress_updates (order_id, status, message)
  VALUES (
    p_order_id,
    p_status,
    COALESCE(NULLIF(btrim(p_note), ''),
      CASE p_status
        WHEN 'accepted' THEN '已为您匹配维修师傅，即将上门'
        WHEN 'in_progress' THEN '维修师傅已上门，正在检修'
        WHEN 'completed' THEN '维修已完成'
        WHEN 'cancelled' THEN '工单已取消'
        ELSE '状态已更新'
      END)
  );
END;
$$;

REVOKE ALL ON FUNCTION public.update_repair_order(uuid, text, uuid, text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.update_repair_order(uuid, text, uuid, text) TO authenticated;

-- ============================================================
-- 5. 用户取消自己的未完成工单
-- ============================================================
CREATE OR REPLACE FUNCTION public.cancel_repair_order(p_order_id uuid)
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
  FROM repair_orders
  WHERE id = p_order_id AND user_id = v_uid
  FOR UPDATE;
  IF NOT FOUND THEN
    RAISE EXCEPTION '工单不存在或不属于您';
  END IF;
  IF v_old NOT IN ('matching', 'accepted') THEN
    RAISE EXCEPTION '当前状态不可自行取消，请联系客服';
  END IF;

  UPDATE repair_orders
  SET status = 'cancelled', updated_at = now()
  WHERE id = p_order_id;

  INSERT INTO repair_progress_updates (order_id, status, message)
  VALUES (p_order_id, 'cancelled', '用户主动取消工单');
END;
$$;

REVOKE ALL ON FUNCTION public.cancel_repair_order(uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.cancel_repair_order(uuid) TO authenticated;

-- ============================================================
-- 6. 状态变更 → 自动写维修通知
-- ============================================================
CREATE OR REPLACE FUNCTION public._notify_repair_status_change()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_title   text;
  v_content text;
  v_tech    text;
BEGIN
  IF NEW.status = OLD.status THEN
    RETURN NEW;
  END IF;

  IF NEW.technician_id IS NOT NULL THEN
    SELECT name INTO v_tech FROM technicians WHERE id = NEW.technician_id;
  END IF;

  CASE NEW.status
    WHEN 'accepted' THEN
      v_title := '维修师傅已接单';
      v_content := '您的「' || NEW.machinery_type || '」维修工单已派单'
        || CASE WHEN v_tech IS NOT NULL THEN '，师傅：' || v_tech ELSE '' END
        || '，预计一天内上门';
    WHEN 'in_progress' THEN
      v_title := '维修正在进行';
      v_content := '您的「' || NEW.machinery_type || '」维修师傅已上门，正在检修';
    WHEN 'completed' THEN
      v_title := '维修已完成';
      v_content := '您的「' || NEW.machinery_type || '」维修已完成，请查看维修明细';
    WHEN 'cancelled' THEN
      v_title := '维修工单已取消';
      v_content := '您的「' || NEW.machinery_type || '」维修工单已取消';
    ELSE
      RETURN NEW;
  END CASE;

  INSERT INTO notifications (user_id, type, title, content, related_repair_id)
  VALUES (NEW.user_id, 'repair', v_title, v_content, NEW.id);

  RETURN NEW;
END;
$$;

REVOKE ALL ON FUNCTION public._notify_repair_status_change() FROM PUBLIC;

DROP TRIGGER IF EXISTS trg_repair_status_notify ON repair_orders;
CREATE TRIGGER trg_repair_status_notify
  AFTER UPDATE OF status ON repair_orders
  FOR EACH ROW
  EXECUTE FUNCTION public._notify_repair_status_change();


-- >>>>>>>>>>> migrations/20251220180000_favorites.sql <<<<<<<<<<<

/*
  # 通用收藏系统

  用户可收藏四类对象：农资商品(supply)、农机(machinery)、保养套餐(package)、农产品(product)。
  采用单表 + target_type/target_id 的通用结构，便于日后扩展。

  ## Changes Made

  ### 1. favorites 表
    - 唯一约束 (user_id, target_type, target_id) 防止重复收藏
    - RLS：用户只能查看/插入/删除自己的收藏，不开放 UPDATE

  ### 2. 受控 RPC
    - toggle_favorite(target_type, target_id)：原子切换收藏状态，返回切换后是否已收藏
      · 函数在事务内先删后判，避免并发重复点击产生竞态
      · 校验目标对象真实存在，防止收藏垃圾 ID
    - is_favorite(target_type, target_id)：查询当前用户是否已收藏

  幂等：全部 CREATE IF NOT EXISTS / OR REPLACE / DROP IF EXISTS，可安全重复执行。
*/

-- ============================================================
-- 1. 收藏表
-- ============================================================
CREATE TABLE IF NOT EXISTS favorites (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  target_type text NOT NULL
    CHECK (target_type IN ('supply', 'machinery', 'package', 'product')),
  target_id uuid NOT NULL,
  created_at timestamptz DEFAULT now(),
  UNIQUE (user_id, target_type, target_id)
);

ALTER TABLE favorites ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Users can view own favorites" ON favorites;
CREATE POLICY "Users can view own favorites"
  ON favorites FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- 写入/删除走下方 SECURITY DEFINER RPC，不直接开放给用户
CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id, target_type, created_at DESC);

-- ============================================================
-- 2. 目标存在性校验
-- ============================================================
CREATE OR REPLACE FUNCTION public._favorite_target_exists(p_type text, p_id uuid)
RETURNS boolean
LANGUAGE sql STABLE
AS $$
  SELECT CASE p_type
    WHEN 'supply'    THEN EXISTS (SELECT 1 FROM agricultural_supplies WHERE id = p_id)
    WHEN 'machinery' THEN EXISTS (SELECT 1 FROM machinery WHERE id = p_id)
    WHEN 'package'   THEN EXISTS (SELECT 1 FROM maintenance_packages WHERE id = p_id)
    WHEN 'product'   THEN EXISTS (SELECT 1 FROM products WHERE id = p_id)
    ELSE false
  END;
$$;

REVOKE ALL ON FUNCTION public._favorite_target_exists(text, uuid) FROM PUBLIC;

-- ============================================================
-- 3. 原子切换收藏
-- ============================================================
CREATE OR REPLACE FUNCTION public.toggle_favorite(p_type text, p_id uuid)
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
DECLARE
  v_uid       uuid := auth.uid();
  v_existed   boolean;
  v_now_fav   boolean;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION '请先登录后再收藏';
  END IF;
  IF NOT _favorite_target_exists(p_type, p_id) THEN
    RAISE EXCEPTION '收藏对象不存在';
  END IF;

  -- 行锁：并发双击时第二个事务会等待，避免竞态
  PERFORM 1 FROM favorites
  WHERE user_id = v_uid AND target_type = p_type AND target_id = p_id
  FOR UPDATE;

  SELECT EXISTS (
    SELECT 1 FROM favorites
    WHERE user_id = v_uid AND target_type = p_type AND target_id = p_id
  ) INTO v_existed;

  IF v_existed THEN
    DELETE FROM favorites
    WHERE user_id = v_uid AND target_type = p_type AND target_id = p_id;
    v_now_fav := false;
  ELSE
    INSERT INTO favorites (user_id, target_type, target_id)
    VALUES (v_uid, p_type, p_id);
    v_now_fav := true;
  END IF;

  RETURN v_now_fav;
END;
$$;

REVOKE ALL ON FUNCTION public.toggle_favorite(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.toggle_favorite(text, uuid) TO authenticated;

-- ============================================================
-- 4. 查询是否已收藏
-- ============================================================
CREATE OR REPLACE FUNCTION public.is_favorite(p_type text, p_id uuid)
RETURNS boolean
LANGUAGE sql STABLE
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
  SELECT EXISTS (
    SELECT 1 FROM favorites
    WHERE user_id = auth.uid() AND target_type = p_type AND target_id = p_id
  );
$$;

REVOKE ALL ON FUNCTION public.is_favorite(text, uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION public.is_favorite(text, uuid) TO authenticated;


-- >>>>>>>>>>> migrations/20251221120000_fix_signup_profile_trigger.sql <<<<<<<<<<<

-- ============================================================================
-- 修复：新用户注册后 public.users 建档失败（全局性 bug 根治）
-- ============================================================================
-- 问题：
--   前端 AuthContext.signUp 在 auth.signUp() 之后立即 INSERT public.users，
--   但 Supabase 默认开启邮箱验证 → 注册瞬间无 session → auth.uid() 为 null
--   → 被 RLS "Users can insert own profile"(WITH CHECK auth.uid()=id) 拦截
--   → 报 "new row violates row-level security policy for table users"。
--   结果：auth.users 有账号，public.users 无档案，且邮箱未确认无法登录。
--
-- 修复方案（Supabase 官方标准模式）：
--   1. 在 auth.users 上建 AFTER INSERT 触发器，用 SECURITY DEFINER 绕过 RLS，
--      自动把新用户同步进 public.users（从 raw_user_meta_data 读姓名/手机）。
--   2. 前端 signUp 改为通过 options.data 传元数据，删掉前端 INSERT。
--   3. 幂等：ON CONFLICT (id) DO NOTHING，重复执行无副作用。
--
-- 配套仍需用户在 Dashboard 完成：
--   Authentication → Sign In / Providers → Email → 关闭 "Confirm email"
--   （否则新用户注册后仍会报 Email not confirmed 无法登录）
-- ============================================================================

-- 1. 同步函数（SECURITY DEFINER 绕过 public.users 的 RLS）
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      split_part(COALESCE(NEW.email, 'user'), '@', 1)
    ),
    NULLIF(NEW.raw_user_meta_data->>'phone', ''),
    'farmer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. 触发器（幂等：先删再建）
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- 3. 验证：函数与触发器就位
SELECT
  'function' AS kind,
  p.proname AS name
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname = 'handle_new_user_profile'
UNION ALL
SELECT 'trigger', t.tgname
FROM pg_trigger t
WHERE t.tgname = 'on_auth_user_created_profile' AND NOT t.tgisinternal;


-- >>>>>>>>>>> migrations/20251222000000_harden_rebuilt_tables.sql <<<<<<<<<<<

-- ============================================================================
-- 固化修复：数据迁移用 DROP TABLE ... CASCADE 重建表时丢失的对象
-- ============================================================================
-- 背景：
--   20251022100000 / 20251022100001 两个数据迁移用
--   `DROP TABLE IF EXISTS agricultural_supplies/machinery CASCADE` 重建表。
--   CASCADE 会连带删除依附于被删表的 RLS 策略与外键，重建后脚本只补了
--   TO authenticated 的读策略，导致历史上出现三类线上故障：
--     1) 匿名用户（未登录）看不到农资/农机列表（缺 anon 读策略）
--     2) 我的租赁/租赁管理报 PGRST200（machinery_rentals→machinery 外键丢失）
--     3) 维修工单关联查询报 PGRST200（repair_orders→public.users 外键丢失）
--   此前靠 fix_public_read.sql / fix_foreign_keys.sql 手动补，属于"补丁"，
--   全新重建库时仍会再次踩坑。
--
-- 本迁移作为迁移链的最终一致性保障，幂等地补回上述对象：
--   · 已存在则跳过，有孤儿数据则只告警不强加 FK
--   · 可重复执行；在已修复的线上库执行无任何副作用
--   · 放在 migrations 末尾 → APPLY_ALL.sql 重建库时自动带上，根治此缺陷
--
-- 设计约定（今后新增重建表脚本务必遵守）：
--   凡使用 DROP TABLE ... CASCADE，必须在脚本末尾补回所有 RLS 策略与外键，
--   或改用 TRUNCATE / DELETE + INSERT ... ON CONFLICT 避免删表。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. 匿名读策略（只开放 SELECT，写/改/删仍需登录，不影响数据安全）
-- ---------------------------------------------------------------------------
DROP POLICY IF EXISTS "Public can view agricultural supplies" ON public.agricultural_supplies;
CREATE POLICY "Public can view agricultural supplies"
  ON public.agricultural_supplies FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can view machinery" ON public.machinery;
CREATE POLICY "Public can view machinery"
  ON public.machinery FOR SELECT
  TO anon, authenticated
  USING (true);

-- ---------------------------------------------------------------------------
-- 2. machinery_rentals.machinery_id → machinery(id)
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.machinery_rentals mr
    LEFT JOIN public.machinery m ON m.id = mr.machinery_id
    WHERE m.id IS NULL
  ) THEN
    RAISE NOTICE '[跳过] machinery_rentals 存在孤儿数据，请先清理再加外键';
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'machinery_rentals_machinery_id_fkey'
      AND conrelid = 'public.machinery_rentals'::regclass
  ) THEN
    ALTER TABLE public.machinery_rentals
      ADD CONSTRAINT machinery_rentals_machinery_id_fkey
      FOREIGN KEY (machinery_id) REFERENCES public.machinery(id)
      ON DELETE RESTRICT;
    RAISE NOTICE '[完成] 补回 machinery_rentals → machinery 外键';
  ELSE
    RAISE NOTICE '[跳过] machinery_rentals → machinery 外键已存在';
  END IF;
END $$;

-- ---------------------------------------------------------------------------
-- 3. repair_orders.user_id → public.users(id)
--    原表引用 auth.users，但前端用 user:users(...) 关联 public.users；
--    public.users.id 即 auth.users.id，数据一致，可安全补 FK。
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.repair_orders ro
    LEFT JOIN public.users u ON u.id = ro.user_id
    WHERE u.id IS NULL
  ) THEN
    RAISE NOTICE '[跳过] repair_orders 存在孤儿数据，请先清理再加外键';
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'repair_orders_user_public_fkey'
      AND conrelid = 'public.repair_orders'::regclass
  ) THEN
    ALTER TABLE public.repair_orders
      ADD CONSTRAINT repair_orders_user_public_fkey
      FOREIGN KEY (user_id) REFERENCES public.users(id)
      ON DELETE RESTRICT;
    RAISE NOTICE '[完成] 补回 repair_orders → public.users 外键';
  ELSE
    RAISE NOTICE '[跳过] repair_orders → public.users 外键已存在';
  END IF;
END $$;

-- 让 PostgREST 立即感知新外键
NOTIFY pgrst, 'reload schema';

-- ---------------------------------------------------------------------------
-- 4. 自检：4 项都应 >= 1
-- ---------------------------------------------------------------------------
SELECT 'anon 读策略(农资)' AS item, count(*)::int AS ok
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'agricultural_supplies'
  AND policyname = 'Public can view agricultural supplies'
UNION ALL
SELECT 'anon 读策略(农机)', count(*)::int
FROM pg_policies
WHERE schemaname = 'public' AND tablename = 'machinery'
  AND policyname = 'Public can view machinery'
UNION ALL
SELECT 'FK 租赁→农机', count(*)::int
FROM pg_constraint WHERE conname = 'machinery_rentals_machinery_id_fkey'
UNION ALL
SELECT 'FK 维修→用户', count(*)::int
FROM pg_constraint WHERE conname = 'repair_orders_user_public_fkey';

