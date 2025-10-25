/*
  # Add Shopping Cart System
  创建购物车系统，支持用户管理购物车商品
*/

-- 创建 shopping_cart 表
CREATE TABLE IF NOT EXISTS shopping_cart (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) NOT NULL,
  quantity integer DEFAULT 1 CHECK (quantity > 0),
  added_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

-- 启用行级安全
ALTER TABLE shopping_cart ENABLE ROW LEVEL SECURITY;

-- 创建访问策略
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

-- 创建索引优化查询性能
CREATE INDEX IF NOT EXISTS idx_shopping_cart_user ON shopping_cart(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_product ON shopping_cart(product_id);

-- 验证表创建成功
SELECT '✅ 购物车表创建成功！' as result;