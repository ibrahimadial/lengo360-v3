/*
  # Add Business Sector and Contact Details

  1. Changes to companies table
    - Add `business_sector` column to store the business sector
    
  2. Changes to profiles table
    - Add `civilite` column to store title (M., Mme, Mlle)
    - Add `first_name` column to store first name
    - Add `last_name` column to store last name
    
  3. Notes
    - These fields will be used for better segmentation in communication campaigns
    - Existing data will have NULL values for these new fields
*/

-- Add business_sector to companies table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'companies' AND column_name = 'business_sector'
  ) THEN
    ALTER TABLE companies ADD COLUMN business_sector text;
  END IF;
END $$;

-- Add contact details to profiles table
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'civilite'
  ) THEN
    ALTER TABLE profiles ADD COLUMN civilite text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'first_name'
  ) THEN
    ALTER TABLE profiles ADD COLUMN first_name text;
  END IF;
END $$;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'profiles' AND column_name = 'last_name'
  ) THEN
    ALTER TABLE profiles ADD COLUMN last_name text;
  END IF;
END $$;