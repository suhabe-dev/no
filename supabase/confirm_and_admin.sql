-- ============================================================================
-- 农租惠 · 确认邮箱 + 补齐用户 + 设管理员（一次跑完）
-- ============================================================================
-- 解决问题：登录报 "Email not confirmed"
-- 原因：Supabase 默认开邮箱验证，账号未确认 → 无法登录。
--
-- 本脚本（SQL Editor 运行，有 service_role 权限）：
--   ① 把指定邮箱标记为已验证（绕过邮箱验证）
--   ② 把该账号同步到 public.users（如果还没同步）
--   ③ 把该账号设为管理员
--   ④ 验证结果
--
-- 可重复运行（幂等）。如需换邮箱，修改下方 3 处 '3230154713@qq.com'。
-- ============================================================================


-- 第 1 步：确认邮箱（把 email_confirmed_at 填上）
UPDATE auth.users
SET email_confirmed_at = now()
WHERE email = '3230154713@qq.com'
  AND email_confirmed_at IS NULL;

-- 顺便把 last_sign_in_at 也更新，避免某些版本仍拦截
UPDATE auth.users
SET last_sign_in_at = now()
WHERE email = '3230154713@qq.com'
  AND last_sign_in_at IS NULL;


-- 第 2 步：补齐 public.users（幂等）
INSERT INTO public.users (id, email, full_name, phone, user_type)
SELECT
  au.id,
  au.email,
  coalesce(nullif(au.raw_user_meta_data->>'full_name', ''), split_part(au.email, '@', 1)),
  nullif(au.raw_user_meta_data->>'phone', ''),
  'farmer'
FROM auth.users au
WHERE au.email = '3230154713@qq.com'
  AND NOT EXISTS (SELECT 1 FROM public.users u WHERE u.id = au.id)
ON CONFLICT (id) DO NOTHING;


-- 第 3 步：设为管理员（幂等）
INSERT INTO admin_users (user_id)
SELECT id FROM public.users WHERE email = '3230154713@qq.com'
ON CONFLICT (user_id) DO NOTHING;


-- 第 4 步：验证 —— 应看到邮箱 + 一个非空时间
SELECT email, email_confirmed_at, last_sign_in_at
FROM auth.users
WHERE email = '3230154713@qq.com';
