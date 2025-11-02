/*
  # Fix Security and Performance Issues

  1. Performance Improvements
    - Add missing indexes for foreign keys
    - Optimize RLS policies to use (select auth.uid())
    - Fix function search paths

  2. Security Improvements
    - Remove duplicate RLS policies
    - Consolidate multiple permissive policies

  3. Changes
    - Add indexes for order_messages.sender_id and support_chat_messages.sender_id
    - Update all RLS policies to use (select auth.uid()) instead of auth.uid()
    - Remove duplicate policies on machinery and user_credit_scores tables
    - Set proper search_path for all functions
*/

-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_order_messages_sender_id ON order_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_support_chat_messages_sender_id ON support_chat_messages(sender_id);

-- Drop duplicate policies on machinery table
DROP POLICY IF EXISTS "Owners can delete their machinery" ON machinery;
DROP POLICY IF EXISTS "Owners can insert their machinery" ON machinery;
DROP POLICY IF EXISTS "Owners can update their machinery" ON machinery;
DROP POLICY IF EXISTS "Public can view machinery" ON machinery;
DROP POLICY IF EXISTS "Users can view approved machinery" ON machinery;

-- Drop duplicate policy on user_credit_scores
DROP POLICY IF EXISTS "System can manage credit scores" ON user_credit_scores;

-- Recreate optimized RLS policies for order_intentions
DROP POLICY IF EXISTS "Farmers can create order intentions" ON order_intentions;
CREATE POLICY "Farmers can create order intentions"
  ON order_intentions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = farmer_id);

DROP POLICY IF EXISTS "Farmers can update own intentions" ON order_intentions;
CREATE POLICY "Farmers can update own intentions"
  ON order_intentions FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = farmer_id)
  WITH CHECK ((select auth.uid()) = farmer_id);

DROP POLICY IF EXISTS "Farmers can delete own intentions" ON order_intentions;
CREATE POLICY "Farmers can delete own intentions"
  ON order_intentions FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = farmer_id);

DROP POLICY IF EXISTS "Users can view relevant order intentions" ON order_intentions;
CREATE POLICY "Users can view relevant order intentions"
  ON order_intentions FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) = farmer_id OR
    (select auth.uid()) IN (
      SELECT buyer_id FROM purchase_orders WHERE id = purchase_order_id
    )
  );

-- Recreate optimized RLS policies for order_messages
DROP POLICY IF EXISTS "Relevant users can view order messages" ON order_messages;
CREATE POLICY "Relevant users can view order messages"
  ON order_messages FOR SELECT
  TO authenticated
  USING (
    (select auth.uid()) IN (
      SELECT farmer_id FROM order_intentions WHERE id = order_intention_id
      UNION
      SELECT buyer_id FROM purchase_orders 
      WHERE id = (SELECT purchase_order_id FROM order_intentions WHERE id = order_intention_id)
    )
  );

DROP POLICY IF EXISTS "Relevant users can send messages" ON order_messages;
CREATE POLICY "Relevant users can send messages"
  ON order_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (select auth.uid()) IN (
      SELECT farmer_id FROM order_intentions WHERE id = order_intention_id
      UNION
      SELECT buyer_id FROM purchase_orders 
      WHERE id = (SELECT purchase_order_id FROM order_intentions WHERE id = order_intention_id)
    )
  );

-- Recreate optimized RLS policies for user_credit_scores
DROP POLICY IF EXISTS "Users can view own credit score" ON user_credit_scores;
CREATE POLICY "Users can view own credit score"
  ON user_credit_scores FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Recreate optimized RLS policies for credit_score_history
DROP POLICY IF EXISTS "Users can view own credit history" ON credit_score_history;
CREATE POLICY "Users can view own credit history"
  ON credit_score_history FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

-- Recreate optimized RLS policies for financial_services
DROP POLICY IF EXISTS "Users can view own financial services" ON financial_services;
CREATE POLICY "Users can view own financial services"
  ON financial_services FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create financial services" ON financial_services;
CREATE POLICY "Users can create financial services"
  ON financial_services FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own financial services" ON financial_services;
CREATE POLICY "Users can update own financial services"
  ON financial_services FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Recreate optimized RLS policies for support_chat_sessions
DROP POLICY IF EXISTS "Users can view own chat sessions" ON support_chat_sessions;
CREATE POLICY "Users can view own chat sessions"
  ON support_chat_sessions FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create chat sessions" ON support_chat_sessions;
CREATE POLICY "Users can create chat sessions"
  ON support_chat_sessions FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can update own chat sessions" ON support_chat_sessions;
CREATE POLICY "Users can update own chat sessions"
  ON support_chat_sessions FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Recreate optimized RLS policies for support_chat_messages
DROP POLICY IF EXISTS "Users can view own session messages" ON support_chat_messages;
CREATE POLICY "Users can view own session messages"
  ON support_chat_messages FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM support_chat_sessions
      WHERE support_chat_sessions.id = support_chat_messages.session_id
      AND support_chat_sessions.user_id = (select auth.uid())
    )
  );

DROP POLICY IF EXISTS "Users can send messages to own sessions" ON support_chat_messages;
CREATE POLICY "Users can send messages to own sessions"
  ON support_chat_messages FOR INSERT
  TO authenticated
  WITH CHECK (
    (sender_type = 'user' AND sender_id = (select auth.uid()) AND
    EXISTS (
      SELECT 1 FROM support_chat_sessions
      WHERE support_chat_sessions.id = support_chat_messages.session_id
      AND support_chat_sessions.user_id = (select auth.uid())
    )) OR sender_type = 'technician'
  );

-- Recreate optimized RLS policies for machinery
DROP POLICY IF EXISTS "Users can view own machinery" ON machinery;
CREATE POLICY "Users can view own machinery"
  ON machinery FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = owner_id OR status = 'approved');

DROP POLICY IF EXISTS "Users can create rental listings" ON machinery;
CREATE POLICY "Users can create rental listings"
  ON machinery FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Users can update own machinery" ON machinery;
CREATE POLICY "Users can update own machinery"
  ON machinery FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = owner_id)
  WITH CHECK ((select auth.uid()) = owner_id);

DROP POLICY IF EXISTS "Users can delete own machinery" ON machinery;
CREATE POLICY "Users can delete own machinery"
  ON machinery FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = owner_id);

-- Recreate optimized RLS policies for purchase_orders
DROP POLICY IF EXISTS "Users can view open purchase orders" ON purchase_orders;
CREATE POLICY "Users can view open purchase orders"
  ON purchase_orders FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = buyer_id OR status = 'open');

DROP POLICY IF EXISTS "Users can create purchase orders" ON purchase_orders;
CREATE POLICY "Users can create purchase orders"
  ON purchase_orders FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = buyer_id);

DROP POLICY IF EXISTS "Users can update own purchase orders" ON purchase_orders;
CREATE POLICY "Users can update own purchase orders"
  ON purchase_orders FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = buyer_id)
  WITH CHECK ((select auth.uid()) = buyer_id);

DROP POLICY IF EXISTS "Users can delete own purchase orders" ON purchase_orders;
CREATE POLICY "Users can delete own purchase orders"
  ON purchase_orders FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = buyer_id);

-- Fix function search paths
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_updated_at_column') THEN
    ALTER FUNCTION update_updated_at_column() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_purchase_orders_updated_at') THEN
    ALTER FUNCTION update_purchase_orders_updated_at() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_order_intentions_updated_at') THEN
    ALTER FUNCTION update_order_intentions_updated_at() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'record_credit_score_change') THEN
    ALTER FUNCTION record_credit_score_change() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'init_user_credit_score') THEN
    ALTER FUNCTION init_user_credit_score() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_user_credit_scores_updated_at') THEN
    ALTER FUNCTION update_user_credit_scores_updated_at() SET search_path = public, pg_temp;
  END IF;
  
  IF EXISTS (SELECT 1 FROM pg_proc WHERE proname = 'update_financial_services_updated_at') THEN
    ALTER FUNCTION update_financial_services_updated_at() SET search_path = public, pg_temp;
  END IF;
END $$;