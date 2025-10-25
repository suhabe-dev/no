/*
  # Enhance Machinery Details and Credit Verification - 修改版

  ## 修改说明
  根据已重新创建的 machinery 表调整，只添加 machinery_rentals 表的增强字段和 credit_verifications 表
  因为新的 machinery 表已经包含了所有增强字段

  ## Changes Made

  ### 1. Modified Tables
    - `machinery_rentals` table:
      - Added `work_location` (text) - Address where equipment will be used
      - Added `contact_phone` (text) - Renter contact phone
      - Added `contact_name` (text) - Renter contact name
      - Added `rental_days` (integer) - Total rental days
      - Added `delivery_required` (boolean) - Whether delivery is needed
      - Added `delivery_address` (text) - Delivery address if needed
      - Added `credit_verified` (boolean) - Whether credit check passed
      - Added `verification_documents` (jsonb) - Verification document info

  ### 2. New Tables
    - `credit_verifications` table:
      - Stores user credit verification records
      - Includes ID card upload and face recognition status
      - Links to users table

  ### 3. Security
    - Enable RLS on new tables
    - Add policies for authenticated user access
*/

-- 只添加 machinery_rentals 表的增强字段（machinery 表的字段已在新表中包含）

-- Add new columns to machinery_rentals table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'work_location'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN work_location text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'contact_phone'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN contact_phone text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'contact_name'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN contact_name text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'rental_days'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN rental_days integer DEFAULT 1;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'delivery_required'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN delivery_required boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'delivery_address'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN delivery_address text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'credit_verified'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN credit_verified boolean DEFAULT false;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'machinery_rentals' AND column_name = 'verification_documents'
  ) THEN
    ALTER TABLE machinery_rentals ADD COLUMN verification_documents jsonb DEFAULT '{}';
  END IF;
END $$;

-- Create credit_verifications table
CREATE TABLE IF NOT EXISTS credit_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES users(id) NOT NULL,
  id_card_front_url text,
  id_card_back_url text,
  face_image_url text,
  id_card_verified boolean DEFAULT false,
  face_verified boolean DEFAULT false,
  verification_status text DEFAULT 'pending' CHECK (verification_status IN ('pending', 'approved', 'rejected')),
  verified_at timestamptz,
  verification_notes text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE credit_verifications ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own verifications"
  ON credit_verifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create own verifications"
  ON credit_verifications FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own verifications"
  ON credit_verifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Create index for better performance
CREATE INDEX IF NOT EXISTS idx_credit_verifications_user ON credit_verifications(user_id);
CREATE INDEX IF NOT EXISTS idx_machinery_condition ON machinery(condition);
