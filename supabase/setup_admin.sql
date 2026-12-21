-- ============================================================================
-- 农租惠 · 一键设置管理员（零配置版）
-- ============================================================================
-- 使用方法：
--   1. 先在网页上注册一个账号（用你自己的邮箱 + 密码）
--   2. 回到 Supabase → SQL Editor → New query → 整段粘贴本文件 → Run
--   3. 脚本会把「最新注册的那个账号」自动设为管理员，无需填写邮箱
--   4. 跑完刷新网页，导航栏出现「审核管理」即成功
--
-- 说明：本脚本可重复运行（幂等），不会重复插入、不会报错。
-- 如果你注册了多个账号、想指定某一个，把第 2 步的 LIMIT 1 查询
-- 换成：SELECT id FROM users WHERE email = '你的邮箱@example.com'
-- ============================================================================


-- 第 1 步：列出当前所有用户（确认你刚注册的账号已经写进来了）
SELECT id, email, created_at
FROM users
ORDER BY created_at DESC;


-- 第 2 步：把最新注册的账号设为管理员（幂等，可重复运行）
INSERT INTO admin_users (user_id)
SELECT id FROM users ORDER BY created_at DESC LIMIT 1
ON CONFLICT (user_id) DO NOTHING;


-- 第 3 步：验证 —— 应看到你自己的邮箱 + 一个 admin_since 时间
SELECT u.email, a.created_at AS admin_since
FROM admin_users a
JOIN users u ON u.id = a.user_id;
