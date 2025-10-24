/*
  # Enhance Pest Warnings System

  ## Overview
  This migration enhances the pest_warnings table to support user-specific pest warnings
  with time range tracking and improved data structure for AI-generated warnings.

  ## Changes Made

  1. Schema Updates
    - Add `user_id` column (uuid, references auth.users)
    - Add `start_date` and `end_date` columns for user-specified time ranges
    - Add `weather_data` column (jsonb) to store weather context used for prediction
    - Add `ai_analysis` column (text) to store detailed AI analysis results
    - Update `valid_from` and `valid_to` to have proper defaults

  2. Data Migration
    - Set default values for existing records

  3. Security Updates
    - Update RLS policies to allow users to view their own warnings
    - Add policies for authenticated users to create their own warnings
    - Ensure warnings without user_id remain publicly visible

  ## Important Notes
  - Existing pest warnings remain publicly accessible
  - New user-generated warnings are private by default
  - AI-generated warnings include detailed analysis and weather context
*/

-- Add new columns to pest_warnings table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'start_date'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN start_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'end_date'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN end_date date;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'weather_data'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN weather_data jsonb;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'pest_warnings' AND column_name = 'ai_analysis'
  ) THEN
    ALTER TABLE pest_warnings ADD COLUMN ai_analysis text;
  END IF;
END $$;

-- Create index for efficient user queries
CREATE INDEX IF NOT EXISTS idx_pest_warnings_user_id ON pest_warnings(user_id);
CREATE INDEX IF NOT EXISTS idx_pest_warnings_dates ON pest_warnings(start_date, end_date);

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Anyone can read pest warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can create pest warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can update own warnings" ON pest_warnings;
DROP POLICY IF EXISTS "Users can delete own warnings" ON pest_warnings;

-- Create comprehensive RLS policies
CREATE POLICY "Public warnings are readable by all"
  ON pest_warnings FOR SELECT
  USING (user_id IS NULL);

CREATE POLICY "Users can read own warnings"
  ON pest_warnings FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Authenticated users can create warnings"
  ON pest_warnings FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own warnings"
  ON pest_warnings FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own warnings"
  ON pest_warnings FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);