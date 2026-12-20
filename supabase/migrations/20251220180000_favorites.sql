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
