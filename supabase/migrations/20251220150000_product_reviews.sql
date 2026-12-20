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
