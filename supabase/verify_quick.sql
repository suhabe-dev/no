-- ============================================================================
-- 快速自检（表格版）：直接列出每个关键对象是否就位
-- 用法：SQL Editor → New query → 整段粘贴 → Run
-- 看 Results 面板：ok = true 表示就位，false 表示缺失
-- 纯只读，可反复运行
-- ============================================================================

SELECT 'users 表' AS item, to_regclass('public.users') IS NOT NULL AS ok
UNION ALL SELECT 'agricultural_supplies 表', to_regclass('public.agricultural_supplies') IS NOT NULL
UNION ALL SELECT 'machinery 表', to_regclass('public.machinery') IS NOT NULL
UNION ALL SELECT 'machinery_rentals 表', to_regclass('public.machinery_rentals') IS NOT NULL
UNION ALL SELECT 'maintenance_bookings 表', to_regclass('public.maintenance_bookings') IS NOT NULL
UNION ALL SELECT 'maintenance_services 表', to_regclass('public.maintenance_services') IS NOT NULL
UNION ALL SELECT 'farming_prescriptions 表', to_regclass('public.farming_prescriptions') IS NOT NULL
UNION ALL SELECT 'pest_warnings 表', to_regclass('public.pest_warnings') IS NOT NULL
UNION ALL SELECT 'agricultural_products 表', to_regclass('public.agricultural_products') IS NOT NULL
UNION ALL SELECT 'repair_orders 表', to_regclass('public.repair_orders') IS NOT NULL
UNION ALL SELECT 'repair_items 表', to_regclass('public.repair_items') IS NOT NULL
UNION ALL SELECT 'repair_progress_updates 表', to_regclass('public.repair_progress_updates') IS NOT NULL
UNION ALL SELECT 'technicians 表', to_regclass('public.technicians') IS NOT NULL
UNION ALL SELECT 'maintenance_packages 表', to_regclass('public.maintenance_packages') IS NOT NULL
UNION ALL SELECT 'products 表', to_regclass('public.products') IS NOT NULL
UNION ALL SELECT 'farmer_cooperatives 表', to_regclass('public.farmer_cooperatives') IS NOT NULL
UNION ALL SELECT 'market_demands 表', to_regclass('public.market_demands') IS NOT NULL
UNION ALL SELECT 'training_content 表', to_regclass('public.training_content') IS NOT NULL
UNION ALL SELECT 'credit_verifications 表', to_regclass('public.credit_verifications') IS NOT NULL
UNION ALL SELECT 'shopping_cart 表', to_regclass('public.shopping_cart') IS NOT NULL
UNION ALL SELECT 'orders 表', to_regclass('public.orders') IS NOT NULL
UNION ALL SELECT 'order_items 表', to_regclass('public.order_items') IS NOT NULL
UNION ALL SELECT 'admin_users 表', to_regclass('public.admin_users') IS NOT NULL
UNION ALL SELECT 'notifications 表', to_regclass('public.notifications') IS NOT NULL
UNION ALL SELECT 'product_reviews 表', to_regclass('public.product_reviews') IS NOT NULL
UNION ALL SELECT 'favorites 表', to_regclass('public.favorites') IS NOT NULL
UNION ALL SELECT 'add_to_cart 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'add_to_cart')
UNION ALL SELECT 'checkout_from_cart 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'checkout_from_cart')
UNION ALL SELECT 'review_verification 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'review_verification')
UNION ALL SELECT 'cancel_order 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'cancel_order')
UNION ALL SELECT 'confirm_receipt 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'confirm_receipt')
UNION ALL SELECT 'admin_update_order_status 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'admin_update_order_status')
UNION ALL SELECT 'mark_notification_read 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'mark_notification_read')
UNION ALL SELECT 'update_rental_status 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_rental_status')
UNION ALL SELECT 'cancel_rental 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'cancel_rental')
UNION ALL SELECT 'update_repair_order 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_repair_order')
UNION ALL SELECT 'cancel_repair_order 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'cancel_repair_order')
UNION ALL SELECT 'toggle_favorite 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'toggle_favorite')
UNION ALL SELECT 'is_favorite 函数', EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'is_favorite')
UNION ALL SELECT 'trg_order_status_notify 触发器', EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_order_status_notify' AND NOT tgisinternal)
UNION ALL SELECT 'trg_verification_result_notify 触发器', EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_verification_result_notify' AND NOT tgisinternal)
UNION ALL SELECT 'trg_recalc_product_rating 触发器', EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_recalc_product_rating' AND NOT tgisinternal)
UNION ALL SELECT 'trg_rental_status_notify 触发器', EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_rental_status_notify' AND NOT tgisinternal)
UNION ALL SELECT 'trg_repair_status_notify 触发器', EXISTS (SELECT 1 FROM pg_trigger WHERE tgname = 'trg_repair_status_notify' AND NOT tgisinternal)
ORDER BY ok, item;
