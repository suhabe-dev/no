/*
  # Fix Security and Performance Issues

  1. Performance Improvements
    - Add indexes for all unindexed foreign keys
    - Optimize RLS policies to use (select auth.uid()) pattern
    - Remove unused indexes

  2. Security Improvements
    - Consolidate multiple permissive RLS policies
    - Ensure proper authentication checks

  3. Changes by Table
    - farming_prescriptions: Add user_id index, optimize RLS
    - machinery: Add owner_id index, optimize RLS, consolidate policies, remove unused indexes
    - machinery_rentals: Add machinery_id and renter_id indexes, optimize RLS
    - maintenance_bookings: Add package_id, service_id, user_id indexes, optimize RLS
    - products: Add cooperative_id index
    - repair_items: Add order_id index, optimize RLS
    - repair_orders: Add technician_id and user_id indexes, optimize RLS
    - repair_progress_updates: Add order_id index, optimize RLS
    - users: Optimize RLS policies
    - credit_verifications: Optimize RLS policies
    - agricultural_products: Optimize RLS, consolidate policies, remove unused indexes
    - shopping_cart: Optimize RLS, remove unused indexes
    - pest_warnings: Optimize RLS, consolidate policies, remove unused indexes
*/

-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_farming_prescriptions_user_id ON public.farming_prescriptions(user_id);
CREATE INDEX IF NOT EXISTS idx_machinery_owner_id ON public.machinery(owner_id);
CREATE INDEX IF NOT EXISTS idx_machinery_rentals_machinery_id ON public.machinery_rentals(machinery_id);
CREATE INDEX IF NOT EXISTS idx_machinery_rentals_renter_id ON public.machinery_rentals(renter_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_bookings_package_id ON public.maintenance_bookings(package_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_bookings_service_id ON public.maintenance_bookings(service_id);
CREATE INDEX IF NOT EXISTS idx_maintenance_bookings_user_id ON public.maintenance_bookings(user_id);
CREATE INDEX IF NOT EXISTS idx_products_cooperative_id ON public.products(cooperative_id);
CREATE INDEX IF NOT EXISTS idx_repair_items_order_id ON public.repair_items(order_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_technician_id ON public.repair_orders(technician_id);
CREATE INDEX IF NOT EXISTS idx_repair_orders_user_id ON public.repair_orders(user_id);
CREATE INDEX IF NOT EXISTS idx_repair_progress_updates_order_id ON public.repair_progress_updates(order_id);

-- Remove unused indexes
DROP INDEX IF EXISTS public.idx_products_category;
DROP INDEX IF EXISTS public.idx_products_seller;
DROP INDEX IF EXISTS public.idx_pest_warnings_dates;
DROP INDEX IF EXISTS public.idx_pest_warnings_location;
DROP INDEX IF EXISTS public.idx_shopping_cart_product;
DROP INDEX IF EXISTS public.idx_machinery_condition;
DROP INDEX IF EXISTS public.idx_machinery_location;

-- Optimize RLS policies for users table
DROP POLICY IF EXISTS "Users can update own profile" ON public.users;
DROP POLICY IF EXISTS "Users can insert own profile" ON public.users;

CREATE POLICY "Users can update own profile"
  ON public.users
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = id)
  WITH CHECK ((select auth.uid()) = id);

CREATE POLICY "Users can insert own profile"
  ON public.users
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = id);

-- Optimize RLS policies for machinery table and consolidate
DROP POLICY IF EXISTS "Owners can manage their machinery" ON public.machinery;
DROP POLICY IF EXISTS "Public can view machinery" ON public.machinery;

CREATE POLICY "Public can view machinery"
  ON public.machinery
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Owners can manage their machinery"
  ON public.machinery
  FOR ALL
  TO authenticated
  USING ((select auth.uid()) = owner_id)
  WITH CHECK ((select auth.uid()) = owner_id);

-- Optimize RLS policies for machinery_rentals
DROP POLICY IF EXISTS "Users can view their rentals" ON public.machinery_rentals;
DROP POLICY IF EXISTS "Users can create rentals" ON public.machinery_rentals;

CREATE POLICY "Users can view their rentals"
  ON public.machinery_rentals
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = renter_id);

CREATE POLICY "Users can create rentals"
  ON public.machinery_rentals
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = renter_id);

-- Optimize RLS policies for maintenance_bookings
DROP POLICY IF EXISTS "Users can view their bookings" ON public.maintenance_bookings;
DROP POLICY IF EXISTS "Users can create bookings" ON public.maintenance_bookings;

CREATE POLICY "Users can view their bookings"
  ON public.maintenance_bookings
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create bookings"
  ON public.maintenance_bookings
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Optimize RLS policies for farming_prescriptions
DROP POLICY IF EXISTS "Users can view their prescriptions" ON public.farming_prescriptions;
DROP POLICY IF EXISTS "Users can create prescriptions" ON public.farming_prescriptions;

CREATE POLICY "Users can view their prescriptions"
  ON public.farming_prescriptions
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create prescriptions"
  ON public.farming_prescriptions
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

-- Optimize RLS policies for credit_verifications
DROP POLICY IF EXISTS "Users can view own verifications" ON public.credit_verifications;
DROP POLICY IF EXISTS "Users can create own verifications" ON public.credit_verifications;
DROP POLICY IF EXISTS "Users can update own verifications" ON public.credit_verifications;

CREATE POLICY "Users can view own verifications"
  ON public.credit_verifications
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create own verifications"
  ON public.credit_verifications
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own verifications"
  ON public.credit_verifications
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Optimize RLS policies for agricultural_products and consolidate
DROP POLICY IF EXISTS "Sellers can manage their products" ON public.agricultural_products;
DROP POLICY IF EXISTS "Anyone can view available products" ON public.agricultural_products;

CREATE POLICY "Anyone can view available products"
  ON public.agricultural_products
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Sellers can manage their products"
  ON public.agricultural_products
  FOR ALL
  TO authenticated
  USING ((select auth.uid()) = seller_id)
  WITH CHECK ((select auth.uid()) = seller_id);

-- Optimize RLS policies for repair_orders
DROP POLICY IF EXISTS "Users can view own repair orders" ON public.repair_orders;
DROP POLICY IF EXISTS "Users can create repair orders" ON public.repair_orders;
DROP POLICY IF EXISTS "Users can update own repair orders" ON public.repair_orders;

CREATE POLICY "Users can view own repair orders"
  ON public.repair_orders
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can create repair orders"
  ON public.repair_orders
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own repair orders"
  ON public.repair_orders
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Optimize RLS policies for repair_progress_updates
DROP POLICY IF EXISTS "Users can view progress for their orders" ON public.repair_progress_updates;

CREATE POLICY "Users can view progress for their orders"
  ON public.repair_progress_updates
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.repair_orders
      WHERE repair_orders.id = repair_progress_updates.order_id
      AND repair_orders.user_id = (select auth.uid())
    )
  );

-- Optimize RLS policies for repair_items
DROP POLICY IF EXISTS "Users can view items for their orders" ON public.repair_items;

CREATE POLICY "Users can view items for their orders"
  ON public.repair_items
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM public.repair_orders
      WHERE repair_orders.id = repair_items.order_id
      AND repair_orders.user_id = (select auth.uid())
    )
  );

-- Optimize RLS policies for shopping_cart
DROP POLICY IF EXISTS "Users can view own cart items" ON public.shopping_cart;
DROP POLICY IF EXISTS "Users can add to own cart" ON public.shopping_cart;
DROP POLICY IF EXISTS "Users can update own cart items" ON public.shopping_cart;
DROP POLICY IF EXISTS "Users can delete own cart items" ON public.shopping_cart;

CREATE POLICY "Users can view own cart items"
  ON public.shopping_cart
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "Users can add to own cart"
  ON public.shopping_cart
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own cart items"
  ON public.shopping_cart
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own cart items"
  ON public.shopping_cart
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Optimize RLS policies for pest_warnings and consolidate
DROP POLICY IF EXISTS "Users can read own warnings" ON public.pest_warnings;
DROP POLICY IF EXISTS "Authenticated users can create warnings" ON public.pest_warnings;
DROP POLICY IF EXISTS "Users can update own warnings" ON public.pest_warnings;
DROP POLICY IF EXISTS "Users can delete own warnings" ON public.pest_warnings;
DROP POLICY IF EXISTS "Anyone can view pest warnings" ON public.pest_warnings;
DROP POLICY IF EXISTS "Public warnings are readable by all" ON public.pest_warnings;

CREATE POLICY "Anyone can view pest warnings"
  ON public.pest_warnings
  FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Authenticated users can create warnings"
  ON public.pest_warnings
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can update own warnings"
  ON public.pest_warnings
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "Users can delete own warnings"
  ON public.pest_warnings
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = user_id);