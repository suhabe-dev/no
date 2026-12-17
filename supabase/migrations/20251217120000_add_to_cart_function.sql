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
