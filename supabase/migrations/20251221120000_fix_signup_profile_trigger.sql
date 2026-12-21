-- ============================================================================
-- 修复：新用户注册后 public.users 建档失败（全局性 bug 根治）
-- ============================================================================
-- 问题：
--   前端 AuthContext.signUp 在 auth.signUp() 之后立即 INSERT public.users，
--   但 Supabase 默认开启邮箱验证 → 注册瞬间无 session → auth.uid() 为 null
--   → 被 RLS "Users can insert own profile"(WITH CHECK auth.uid()=id) 拦截
--   → 报 "new row violates row-level security policy for table users"。
--   结果：auth.users 有账号，public.users 无档案，且邮箱未确认无法登录。
--
-- 修复方案（Supabase 官方标准模式）：
--   1. 在 auth.users 上建 AFTER INSERT 触发器，用 SECURITY DEFINER 绕过 RLS，
--      自动把新用户同步进 public.users（从 raw_user_meta_data 读姓名/手机）。
--   2. 前端 signUp 改为通过 options.data 传元数据，删掉前端 INSERT。
--   3. 幂等：ON CONFLICT (id) DO NOTHING，重复执行无副作用。
--
-- 配套仍需用户在 Dashboard 完成：
--   Authentication → Sign In / Providers → Email → 关闭 "Confirm email"
--   （否则新用户注册后仍会报 Email not confirmed 无法登录）
-- ============================================================================

-- 1. 同步函数（SECURITY DEFINER 绕过 public.users 的 RLS）
CREATE OR REPLACE FUNCTION public.handle_new_user_profile()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, pg_temp
AS $$
BEGIN
  INSERT INTO public.users (id, email, full_name, phone, user_type)
  VALUES (
    NEW.id,
    NEW.email,
    COALESCE(
      NULLIF(NEW.raw_user_meta_data->>'full_name', ''),
      split_part(COALESCE(NEW.email, 'user'), '@', 1)
    ),
    NULLIF(NEW.raw_user_meta_data->>'phone', ''),
    'farmer'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

-- 2. 触发器（幂等：先删再建）
DROP TRIGGER IF EXISTS on_auth_user_created_profile ON auth.users;
CREATE TRIGGER on_auth_user_created_profile
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user_profile();

-- 3. 验证：函数与触发器就位
SELECT
  'function' AS kind,
  p.proname AS name
FROM pg_proc p
JOIN pg_namespace n ON n.oid = p.pronamespace
WHERE n.nspname = 'public' AND p.proname = 'handle_new_user_profile'
UNION ALL
SELECT 'trigger', t.tgname
FROM pg_trigger t
WHERE t.tgname = 'on_auth_user_created_profile' AND NOT t.tgisinternal;
