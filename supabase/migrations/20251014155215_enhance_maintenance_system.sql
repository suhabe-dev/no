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