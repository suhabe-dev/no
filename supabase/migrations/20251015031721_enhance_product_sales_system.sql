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
  ('烟台大樱桃', '水果', 'https://rrmtfpmartoebwifxvgb.supabase.co/storage/v1/object/public/nongzuhui/products/cherry.png', '山东烟台', 45.0, 'kg', 2, 1000, (SELECT id FROM farmer_cooperatives WHERE name = '丰收果业合作社'), ARRAY['产地直供', '当日采摘', '限时供应'], '冷链物流直达', '甜度高，果肉饱满，樱桃季限定', 'direct', true),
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