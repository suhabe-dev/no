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
