/*
  # Allow anonymous users to view agricultural supplies and machinery

  This migration updates the RLS policies to allow unauthenticated users to view
  agricultural supplies and machinery listings. This enables visitors to browse
  products before logging in.

  ## Changes
    - Drop existing authenticated-only SELECT policies for agricultural_supplies and machinery
    - Create new SELECT policies that allow both authenticated and anonymous users
    - No data changes, only security policy updates

  ## Security Notes
    - Only SELECT (read) access is granted to anonymous users
    - All other operations (INSERT, UPDATE, DELETE) still require authentication
    - Data integrity and user privacy remain protected
*/

-- Drop existing SELECT policies that require authentication
DROP POLICY IF EXISTS "Anyone can view agricultural supplies" ON agricultural_supplies;
DROP POLICY IF EXISTS "Anyone can view machinery" ON machinery;

-- Create new SELECT policies allowing anonymous access
CREATE POLICY "Public can view agricultural supplies"
  ON agricultural_supplies FOR SELECT
  USING (true);

CREATE POLICY "Public can view machinery"
  ON machinery FOR SELECT
  USING (true);
