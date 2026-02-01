/*
  # Add Maintenance Message to Platform Settings

  1. Changes
    - Add maintenance_message column to platform_settings table
    - Allow customization of maintenance mode message shown to users
    
  2. New Column
    - maintenance_message: text field for custom maintenance message
    - Default: Standard message about site being under maintenance
*/

-- Add maintenance_message column
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS maintenance_message text DEFAULT 'Notre site est actuellement en maintenance. Nous serons de retour bientôt.';
