/*
  # Add Shopping Cart System

  ## Changes Made

  ### 1. Modified Tables
    - `agricultural_supplies` table:
      - Added `brand` (text) - Product brand name
      - Added `selling_points` (text[]) - Array of key selling points
      - Added `stock_quantity` (integer) - Available stock
      - Added `unit` (text) - Unit of measurement
      - Added `rating` (decimal) - Product rating

  ### 2. New Tables
    - `shopping_cart` table:
      - Stores user shopping cart items
      - Links to users and agricultural_supplies
      - Tracks quantity and added date

  ### 3. Security
    - Enable RLS on shopping_cart table
    - Add policies for users to manage their own cart items
*/

-- Add new columns to agricultural_supplies table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'brand'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN brand text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'selling_points'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN selling_points text[] DEFAULT '{}';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'stock_quantity'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN stock_quantity integer DEFAULT 100;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'unit'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN unit text DEFAULT '件';
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'agricultural_supplies' AND column_name = 'rating'
  ) THEN
    ALTER TABLE agricultural_supplies ADD COLUMN rating decimal(2,1) DEFAULT 4.5;
  END IF;
END $$;

-- Create shopping_cart table
CREATE TABLE IF NOT EXISTS shopping_cart (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  product_id uuid REFERENCES agricultural_supplies(id) NOT NULL,
  quantity integer DEFAULT 1 CHECK (quantity > 0),
  added_at timestamptz DEFAULT now(),
  UNIQUE(user_id, product_id)
);

ALTER TABLE shopping_cart ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own cart items"
  ON shopping_cart FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can add to own cart"
  ON shopping_cart FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own cart items"
  ON shopping_cart FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own cart items"
  ON shopping_cart FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_shopping_cart_user ON shopping_cart(user_id);
CREATE INDEX IF NOT EXISTS idx_shopping_cart_product ON shopping_cart(product_id);