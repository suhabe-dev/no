/*
  # Fix Remaining Security and Performance Issues

  1. Performance Improvements
    - Add missing indexes for agricultural_products.seller_id and shopping_cart.product_id
    
  2. Security Improvements
    - Fix multiple permissive policies by making non-owner policies restrictive
    - Separate SELECT policies to prevent multiple permissive policies

  3. Changes
    - agricultural_products: Add seller_id index, fix multiple permissive policies
    - shopping_cart: Add product_id index
    - machinery: Fix multiple permissive policies by using restrictive policy pattern
*/

-- Add missing indexes for foreign keys
CREATE INDEX IF NOT EXISTS idx_agricultural_products_seller_id ON public.agricultural_products(seller_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_product_id ON public.shopping_cart(product_id);

-- Fix multiple permissive policies for agricultural_products
-- Drop existing policies
DROP POLICY IF EXISTS "Anyone can view available products" ON public.agricultural_products;
DROP POLICY IF EXISTS "Sellers can manage their products" ON public.agricultural_products;

-- Create a single SELECT policy for viewing
CREATE POLICY "Anyone can view available products"
  ON public.agricultural_products
  FOR SELECT
  TO authenticated
  USING (true);

-- Create separate policies for INSERT, UPDATE, DELETE
CREATE POLICY "Sellers can insert their products"
  ON public.agricultural_products
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = seller_id);

CREATE POLICY "Sellers can update their products"
  ON public.agricultural_products
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = seller_id)
  WITH CHECK ((select auth.uid()) = seller_id);

CREATE POLICY "Sellers can delete their products"
  ON public.agricultural_products
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = seller_id);

-- Fix multiple permissive policies for machinery
-- Drop existing policies
DROP POLICY IF EXISTS "Public can view machinery" ON public.machinery;
DROP POLICY IF EXISTS "Owners can manage their machinery" ON public.machinery;

-- Create a single SELECT policy for viewing
CREATE POLICY "Public can view machinery"
  ON public.machinery
  FOR SELECT
  TO authenticated
  USING (true);

-- Create separate policies for INSERT, UPDATE, DELETE
CREATE POLICY "Owners can insert their machinery"
  ON public.machinery
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = owner_id);

CREATE POLICY "Owners can update their machinery"
  ON public.machinery
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = owner_id)
  WITH CHECK ((select auth.uid()) = owner_id);

CREATE POLICY "Owners can delete their machinery"
  ON public.machinery
  FOR DELETE
  TO authenticated
  USING ((select auth.uid()) = owner_id);