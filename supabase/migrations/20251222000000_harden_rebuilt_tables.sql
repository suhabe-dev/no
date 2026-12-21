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
