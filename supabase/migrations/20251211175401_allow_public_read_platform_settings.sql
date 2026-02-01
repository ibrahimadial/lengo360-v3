/*
  # Allow Public Read Access to Platform Settings

  1. Changes
    - Add SELECT policy for platform_settings to allow public read access
    - Platform settings contain non-sensitive information like logo, platform name, etc.
    - These need to be publicly accessible for display on landing pages and headers
    
  2. Security
    - Only SELECT operations are public
    - INSERT, UPDATE, DELETE remain restricted to platform admins
    - No sensitive data (API keys, passwords) in platform_settings
*/

-- Allow anyone to read platform settings (for logo, platform name, etc.)
CREATE POLICY "Anyone can view platform settings"
  ON platform_settings
  FOR SELECT
  TO public
  USING (true);