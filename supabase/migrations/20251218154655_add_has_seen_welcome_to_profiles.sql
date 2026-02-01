/*
  # Add Welcome Modal Tracking

  1. Changes
    - Add `has_seen_welcome` column to profiles table
      - Boolean field to track if user has seen the welcome modal
      - Defaults to false for new users
      - Set to true after the welcome modal is dismissed
  
  2. Notes
    - This field helps show a guided welcome modal only once for new users
    - Directs new users to the "Guide d'utilisation Lengo360" in Resources
*/

-- Add has_seen_welcome column to profiles
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'has_seen_welcome'
  ) THEN
    ALTER TABLE profiles ADD COLUMN has_seen_welcome boolean DEFAULT false;
  END IF;
END $$;