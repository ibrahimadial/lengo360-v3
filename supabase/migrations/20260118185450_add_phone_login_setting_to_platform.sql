/*
  # Add Phone Login Setting to Platform Settings

  1. Changes
    - Add `allow_phone_login` column to platform_settings table
    - Default to true (enabled) to maintain current behavior
    
  2. Purpose
    - Allow platform admins to enable/disable login and registration via phone number
    - Gives more control over authentication methods available to users
    
  3. Security
    - No RLS changes needed - inherits existing policies
*/

-- Add allow_phone_login column to platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS allow_phone_login boolean DEFAULT true;

-- Update the existing row to have this setting enabled by default
UPDATE platform_settings 
SET allow_phone_login = true
WHERE allow_phone_login IS NULL;