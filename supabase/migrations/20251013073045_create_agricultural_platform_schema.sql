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
