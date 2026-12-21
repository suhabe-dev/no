-- ============================================================================
-- 农租惠 · 修复「注册失败」+ 设置管理员（一次跑完）
-- ============================================================================
-- 问题背景：
--   Supabase 默认开启邮箱验证。注册时账号写入 auth.users 成功，
--   但前端紧接着写 public.users 时还没有登录态（auth.uid() 为 null），
--   被 RLS 策略 "Users can insert own profile" 拦截，报：
--   new row violates row-level security policy for table "users"
--
-- 本脚本（在 SQL Editor 运行，有 service_role 权限，绕过 RLS）：
--   ① 列出 auth.users 里已创建的账号（你刚注册的在这）
--   ② 把缺失的账号同步到 public.users
--   ③ 把最新注册的账号设为管理员
--   ④ 验证结果
--
-- 可重复运行（幂等），不会重复插入、不会报错。
-- ============================================================================


-- 第 1 步：看 auth.users 里有哪些账号（你刚注册的邮箱应出现在结果里）
SELECT id, email, created_at
FROM auth.users
ORDER BY created_at DESC;


-- 第 2 步：把 auth.users 中缺失的账号同步到 public.users
INSERT INTO public.users (id, email, full_name, phone, user_type)
SELECT
  au.id,
  au.email,
  coalesce(nullif(au.raw_user_meta_data->>'full_name', ''), split_part(au.email, '@', 1)),
  nullif(au.raw_user_meta_data->>'phone', ''),
  'farmer'
FROM auth.users au
WHERE NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = au.id)
ON CONFLICT (id) DO NOTHING;


-- 第 3 步：设为管理员（幂等）
INSERT INTO admin_users (user_id)
SELECT id FROM public.users ORDER BY created_at DESC LIMIT 1
ON CONFLICT (user_id) DO NOTHING;


-- 第 4 步：验证 —— 应看到你自己的邮箱 + 一个 admin_since 时间
SELECT u.email, a.created_at AS admin_since
FROM admin_users a
JOIN public.users u ON u.id = a.user_id;
