-- ============================================================================
-- 修复：匿名用户（未登录）看不到农资/农机列表的问题
-- ============================================================================
-- 原因：数据迁移(1022)用 DROP TABLE CASCADE 重建表时，
--       连带删除了匿名读策略；重建后只剩 TO authenticated 策略。
-- 用法：SQL Editor → New query → 整段粘贴 → Run
-- 安全：只开放 SELECT 读权限，写入/修改仍需登录，不影响数据安全。
-- ============================================================================

-- 第一部分：诊断（先看数据是否在、当前策略是什么）
SELECT '农资数据行数' AS item, count(*)::text AS val FROM agricultural_supplies
UNION ALL
SELECT '农机数据行数', count(*)::text FROM machinery
UNION ALL
SELECT '农资当前读策略', coalesce(string_agg(policyname || '[' || array_to_string(roles, ',') || ']', ' ; '), '(无)')
  FROM pg_policies WHERE schemaname = 'public' AND tablename = 'agricultural_supplies' AND cmd = 'SELECT'
UNION ALL
SELECT '农机当前读策略', coalesce(string_agg(policyname || '[' || array_to_string(roles, ',') || ']', ' ; '), '(无)')
  FROM pg_policies WHERE schemaname = 'public' AND tablename = 'machinery' AND cmd = 'SELECT';

-- 第二部分：修复——重新开放匿名读（与现有登录策略并存，OR 关系，不冲突）
DROP POLICY IF EXISTS "Public can view agricultural supplies" ON agricultural_supplies;
CREATE POLICY "Public can view agricultural supplies"
  ON agricultural_supplies FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "Public can view machinery" ON machinery;
CREATE POLICY "Public can view machinery"
  ON machinery FOR SELECT
  TO anon, authenticated
  USING (true);

-- 第三部分：验证修复后的策略
SELECT '修复后农资读策略' AS item,
       string_agg(policyname || '[' || array_to_string(roles, ',') || ']', ' ; ') AS val
  FROM pg_policies WHERE schemaname = 'public' AND tablename = 'agricultural_supplies' AND cmd = 'SELECT'
UNION ALL
SELECT '修复后农机读策略',
       string_agg(policyname || '[' || array_to_string(roles, ',') || ']', ' ; ')
  FROM pg_policies WHERE schemaname = 'public' AND tablename = 'machinery' AND cmd = 'SELECT';
