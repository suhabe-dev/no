-- ============================================================================
-- 农租惠 · 修复断裂的外键关系（解决租赁/维修列表关联查询报错）
-- ============================================================================
-- 问题：数据迁移脚本重建表时把外键连带删掉了，导致 PostgREST 关联查询报
--       PGRST200 "Could not find a relationship between ..."
--       前端 我的租赁/租赁管理/维修工单 都依赖这些关联。
--
-- 本脚本：幂等补齐以下外键（已存在则跳过，有孤儿数据则只警告不强加）
--   1. machinery_rentals.machinery_id → machinery(id)
--   2. repair_orders.user_id          → public.users(id)
--
-- 用法：Supabase → SQL Editor → New query → 整段粘贴 → Run
-- 跑完刷新网页，租赁/维修列表即可正常加载。
-- ============================================================================

-- ---------------------------------------------------------------------------
-- 1. machinery_rentals.machinery_id → machinery(id)
--    （原表定义有此 FK，但被重建脚本的 DROP CASCADE 删除）
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  -- 先检查是否有孤儿数据（machinery_id 指向不存在的农机）
  IF EXISTS (
    SELECT 1 FROM public.machinery_rentals mr
    LEFT JOIN public.machinery m ON m.id = mr.machinery_id
    WHERE m.id IS NULL
  ) THEN
    RAISE NOTICE '[跳过] machinery_rentals 存在孤儿数据（machinery_id 找不到对应农机），请先清理';
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'machinery_rentals_machinery_id_fkey'
      AND conrelid = 'public.machinery_rentals'::regclass
  ) THEN
    ALTER TABLE public.machinery_rentals
      ADD CONSTRAINT machinery_rentals_machinery_id_fkey
      FOREIGN KEY (machinery_id) REFERENCES public.machinery(id)
      ON DELETE RESTRICT;
    RAISE NOTICE '[完成] 已添加 machinery_rentals → machinery 外键';
  ELSE
    RAISE NOTICE '[跳过] machinery_rentals → machinery 外键已存在';
  END IF;
END $$;


-- ---------------------------------------------------------------------------
-- 2. repair_orders.user_id → public.users(id)
--    原表引用的是 auth.users，但前端用 user:users(...) 关联 public.users。
--    public.users.id 存的就是 auth.users.id，数据一致，可安全补 FK。
-- ---------------------------------------------------------------------------
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.repair_orders ro
    LEFT JOIN public.users u ON u.id = ro.user_id
    WHERE u.id IS NULL
  ) THEN
    RAISE NOTICE '[跳过] repair_orders 存在孤儿数据（user_id 找不到对应 public.users），请先清理';
  ELSIF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'repair_orders_user_public_fkey'
      AND conrelid = 'public.repair_orders'::regclass
  ) THEN
    ALTER TABLE public.repair_orders
      ADD CONSTRAINT repair_orders_user_public_fkey
      FOREIGN KEY (user_id) REFERENCES public.users(id)
      ON DELETE RESTRICT;
    RAISE NOTICE '[完成] 已添加 repair_orders → public.users 外键';
  ELSE
    RAISE NOTICE '[跳过] repair_orders → public.users 外键已存在';
  END IF;
END $$;


-- ---------------------------------------------------------------------------
-- 3. 刷新 PostgREST schema cache（让新外键立即生效）
-- ---------------------------------------------------------------------------
NOTIFY pgrst, 'reload schema';


-- ---------------------------------------------------------------------------
-- 4. 验证：重新执行前端那两条关联查询，应不再报错
-- ---------------------------------------------------------------------------
SELECT 'machinery_rentals→machinery' AS relation,
       count(*) AS constraint_count
FROM pg_constraint
WHERE conname = 'machinery_rentals_machinery_id_fkey'
UNION ALL
SELECT 'repair_orders→public.users',
       count(*)
FROM pg_constraint
WHERE conname = 'repair_orders_user_public_fkey';
