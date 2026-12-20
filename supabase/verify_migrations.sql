-- ============================================================================
-- 数据库迁移自检脚本
-- ============================================================================
-- 用途：检查 migrations/ 下各迁移创建的核心对象（表/函数/触发器/列/策略）
--       是否已在当前数据库就位，输出「已就位 / 缺失」报告。
-- 用法：在 Supabase SQL Editor 中整段粘贴运行，查看「Messages」里的 NOTICE 输出。
-- 特性：纯只读，不修改任何数据，可反复运行。
-- 输出：每个迁移文件的状态 + 缺失对象明细 + 需要补跑的迁移清单 + 总体结论。
-- ============================================================================

DO $$
DECLARE
  r RECORD;
  c RECORD;
  v_exists boolean;
  v_pass int;
  v_total int;
  v_missing text[];
  v_missing_item text;
  v_bad_files text[] := ARRAY[]::text[];
  v_bad_file text;
  v_ok_count int := 0;
  v_bad_count int := 0;
  v_obj_count_all int := 0;
  v_obj_count_ok int := 0;
BEGIN
  CREATE TEMP TABLE _checks (
    migration text,
    obj_type text,     -- table / function / trigger / column / policy
    obj_schema text,
    obj_name text,     -- column 用 'table.column'；policy 用 'table.policy'
    seq int
  ) ON COMMIT DROP;

  -- ---------- 检查项清单（与 migrations/ 文件逐一对应）----------
  INSERT INTO _checks (migration, obj_type, obj_schema, obj_name, seq) VALUES
  -- 基础平台 schema
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'users', 1),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'agricultural_supplies', 2),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'machinery', 3),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'machinery_rentals', 4),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'maintenance_bookings', 5),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'maintenance_services', 6),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'farming_prescriptions', 7),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'pest_warnings', 8),
  ('20251013073045_create_agricultural_platform_schema.sql', 'table', 'public', 'agricultural_products', 9),
  -- 维修体系增强
  ('20251014155215_enhance_maintenance_system.sql', 'table', 'public', 'repair_orders', 1),
  ('20251014155215_enhance_maintenance_system.sql', 'table', 'public', 'repair_items', 2),
  ('20251014155215_enhance_maintenance_system.sql', 'table', 'public', 'repair_progress_updates', 3),
  ('20251014155215_enhance_maintenance_system.sql', 'table', 'public', 'technicians', 4),
  ('20251014155215_enhance_maintenance_system.sql', 'table', 'public', 'maintenance_packages', 5),
  -- 农产品销售增强
  ('20251015031721_enhance_product_sales_system.sql', 'table', 'public', 'products', 1),
  ('20251015031721_enhance_product_sales_system.sql', 'table', 'public', 'farmer_cooperatives', 2),
  ('20251015031721_enhance_product_sales_system.sql', 'table', 'public', 'market_demands', 3),
  ('20251015031721_enhance_product_sales_system.sql', 'table', 'public', 'training_content', 4),
  -- 农机详情与实名认证
  ('20251016064455_enhance_machinery_details_and_verification.sql', 'table', 'public', 'credit_verifications', 1),
  -- 购物车系统
  ('20251016071905_add_shopping_cart_system.sql', 'table', 'public', 'shopping_cart', 1),
  ('20251016071905_add_shopping_cart_system.sql', 'column', 'public', 'agricultural_supplies.rating', 2),
  ('20251016071905_add_shopping_cart_system.sql', 'column', 'public', 'agricultural_supplies.stock_quantity', 3),
  -- 病虫害预警增强
  ('20251016150332_enhance_pest_warnings_with_user_and_timerange.sql', 'column', 'public', 'pest_warnings.start_date', 1),
  ('20251016150332_enhance_pest_warnings_with_user_and_timerange.sql', 'column', 'public', 'pest_warnings.ai_analysis', 2),
  -- 匿名读权限（最终以数据脚本重建的 Anyone can view 策略为准）
  ('20251022100000_add_agricultural_supplies_data.sql', 'policy', 'public', 'agricultural_supplies.Anyone can view agricultural supplies', 1),
  ('20251022100001_add_machinery_data.sql', 'policy', 'public', 'machinery.Anyone can view machinery', 1),
  -- 原子加购函数
  ('20251217120000_add_to_cart_function.sql', 'function', 'public', 'add_to_cart', 1),
  -- 实名认证安全加固
  ('20251218120000_secure_credit_verification.sql', 'policy', 'public', 'credit_verifications.Users can submit own verifications for review', 1),
  ('20251218120000_secure_credit_verification.sql', 'policy', 'storage', 'objects.Users can upload own verification docs', 2),
  ('20251218120000_secure_credit_verification.sql', 'policy', 'storage', 'objects.Admins can read all verification docs', 3),
  -- 订单与结算
  ('20251219120000_create_orders_and_checkout.sql', 'table', 'public', 'orders', 1),
  ('20251219120000_create_orders_and_checkout.sql', 'table', 'public', 'order_items', 2),
  ('20251219120000_create_orders_and_checkout.sql', 'function', 'public', 'checkout_from_cart', 3),
  -- 管理员审核后台
  ('20251219130000_admin_verification_review.sql', 'table', 'public', 'admin_users', 1),
  ('20251219130000_admin_verification_review.sql', 'function', 'public', 'review_verification', 2),
  -- 订单状态流转
  ('20251220120000_order_status_flow.sql', 'function', 'public', 'cancel_order', 1),
  ('20251220120000_order_status_flow.sql', 'function', 'public', 'confirm_receipt', 2),
  ('20251220120000_order_status_flow.sql', 'function', 'public', 'admin_update_order_status', 3),
  ('20251220120000_order_status_flow.sql', 'column', 'public', 'orders.shipped_at', 4),
  -- 站内信
  ('20251220130000_notifications.sql', 'table', 'public', 'notifications', 1),
  ('20251220130000_notifications.sql', 'trigger', 'public', 'trg_order_status_notify', 2),
  ('20251220130000_notifications.sql', 'function', 'public', 'mark_notification_read', 3),
  -- 审核结果通知
  ('20251220140000_verification_notifications.sql', 'trigger', 'public', 'trg_verification_result_notify', 1),
  -- 商品评价
  ('20251220150000_product_reviews.sql', 'table', 'public', 'product_reviews', 1),
  ('20251220150000_product_reviews.sql', 'column', 'public', 'agricultural_supplies.review_count', 2),
  ('20251220150000_product_reviews.sql', 'trigger', 'public', 'trg_recalc_product_rating', 3),
  -- 租赁闭环
  ('20251220160000_rental_flow.sql', 'column', 'public', 'machinery_rentals.rental_type', 1),
  ('20251220160000_rental_flow.sql', 'function', 'public', 'update_rental_status', 2),
  ('20251220160000_rental_flow.sql', 'trigger', 'public', 'trg_rental_status_notify', 3),
  ('20251220160000_rental_flow.sql', 'column', 'public', 'notifications.related_rental_id', 4),
  -- 维修工单闭环
  ('20251220170000_repair_order_flow.sql', 'function', 'public', 'update_repair_order', 1),
  ('20251220170000_repair_order_flow.sql', 'trigger', 'public', 'trg_repair_status_notify', 2),
  ('20251220170000_repair_order_flow.sql', 'column', 'public', 'notifications.related_repair_id', 3),
  -- 收藏系统
  ('20251220180000_favorites.sql', 'table', 'public', 'favorites', 1),
  ('20251220180000_favorites.sql', 'function', 'public', 'toggle_favorite', 2),
  ('20251220180000_favorites.sql', 'function', 'public', 'is_favorite', 3);

  RAISE NOTICE '';
  RAISE NOTICE '================================================================';
  RAISE NOTICE '        数据库迁移自检报告（只读，可反复运行）';
  RAISE NOTICE '================================================================';

  -- ---------- 逐迁移检查 ----------
  FOR r IN SELECT migration, min(seq) AS sortkey FROM _checks GROUP BY migration ORDER BY sortkey, migration LOOP
    v_pass := 0;
    v_total := 0;
    v_missing := ARRAY[]::text[];

    FOR c IN SELECT * FROM _checks WHERE migration = r.migration ORDER BY seq LOOP
      v_total := v_total + 1;
      v_obj_count_all := v_obj_count_all + 1;
      v_exists := false;

      CASE c.obj_type
        WHEN 'table' THEN
          v_exists := to_regclass(c.obj_schema || '.' || c.obj_name) IS NOT NULL;
        WHEN 'function' THEN
          v_exists := EXISTS (
            SELECT 1 FROM pg_proc p JOIN pg_namespace n ON n.oid = p.pronamespace
            WHERE n.nspname = c.obj_schema AND p.proname = c.obj_name
          );
        WHEN 'trigger' THEN
          v_exists := EXISTS (
            SELECT 1 FROM pg_trigger WHERE tgname = c.obj_name AND NOT tgisinternal
          );
        WHEN 'column' THEN
          v_exists := EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema = c.obj_schema
              AND table_name = split_part(c.obj_name, '.', 1)
              AND column_name = split_part(c.obj_name, '.', 2)
          );
        WHEN 'policy' THEN
          v_exists := EXISTS (
            SELECT 1 FROM pg_policies
            WHERE schemaname = c.obj_schema
              AND tablename = split_part(c.obj_name, '.', 1)
              AND policyname = substring(c.obj_name from position('.' in c.obj_name) + 1)
          );
      END CASE;

      IF v_exists THEN
        v_pass := v_pass + 1;
        v_obj_count_ok := v_obj_count_ok + 1;
      ELSE
        v_missing := array_append(v_missing, c.obj_type || ' ' || c.obj_name);
      END IF;
    END LOOP;

    IF v_pass = v_total THEN
      v_ok_count := v_ok_count + 1;
      RAISE NOTICE '[OK]    %  (%/%)', r.migration, v_pass, v_total;
    ELSE
      v_bad_count := v_bad_count + 1;
      v_bad_files := array_append(v_bad_files, r.migration);
      RAISE NOTICE '[缺失]  %  (%/%)', r.migration, v_pass, v_total;
      FOREACH v_missing_item IN ARRAY v_missing LOOP
        RAISE NOTICE '          - %', v_missing_item;
      END LOOP;
    END IF;
  END LOOP;

  -- ---------- 汇总 ----------
  RAISE NOTICE '----------------------------------------------------------------';
  RAISE NOTICE '迁移文件：% 个就位，% 个不完整（共 % 个）',
    v_ok_count, v_bad_count, v_ok_count + v_bad_count;
  RAISE NOTICE '检查对象：% / % 就位', v_obj_count_ok, v_obj_count_all;

  IF v_bad_count > 0 THEN
    RAISE NOTICE '';
    RAISE NOTICE '>>> 需要补跑的迁移（在 SQL Editor 按文件名顺序执行）：';
    FOREACH v_bad_file IN ARRAY v_bad_files LOOP
      RAISE NOTICE '    %', v_bad_file;
    END LOOP;
  ELSE
    RAISE NOTICE '';
    RAISE NOTICE '>>> 全部迁移已就位，前后端代码与数据库结构一致。';
  END IF;
  RAISE NOTICE '================================================================';
END $$;
