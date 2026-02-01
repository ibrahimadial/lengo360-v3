/*
  # Add phone country code field to customers table
  
  1. New Columns
    - `phone_country_code` (text) - Country code for phone number (e.g., +224, +212)
    - `mobile_country_code` (text) - Country code for mobile number (e.g., +224, +212)
  
  2. Changes
    - Set default values for existing records based on their country
  
  3. Notes
    - This allows proper international phone number formatting
    - The country code is stored separately from the phone number
*/

-- Add phone country code columns
ALTER TABLE customers ADD COLUMN IF NOT EXISTS phone_country_code TEXT DEFAULT '+224';
ALTER TABLE customers ADD COLUMN IF NOT EXISTS mobile_country_code TEXT DEFAULT '+224';

-- Update existing records based on their country
UPDATE customers 
SET phone_country_code = CASE 
  WHEN country = 'Maroc' THEN '+212'
  WHEN country = 'Guinée' THEN '+224'
  WHEN country = 'Sénégal' THEN '+221'
  WHEN country = 'Mali' THEN '+223'
  WHEN country = 'Côte d''Ivoire' THEN '+225'
  WHEN country = 'Burkina Faso' THEN '+226'
  WHEN country = 'Niger' THEN '+227'
  WHEN country = 'Togo' THEN '+228'
  WHEN country = 'Bénin' THEN '+229'
  WHEN country = 'France' THEN '+33'
  WHEN country = 'Belgique' THEN '+32'
  WHEN country = 'Suisse' THEN '+41'
  WHEN country = 'Canada' THEN '+1'
  WHEN country = 'Algérie' THEN '+213'
  WHEN country = 'Tunisie' THEN '+216'
  ELSE '+224'
END
WHERE phone_country_code IS NULL OR phone_country_code = '+224';

-- Update mobile country code same as phone
UPDATE customers 
SET mobile_country_code = phone_country_code
WHERE mobile_country_code IS NULL OR mobile_country_code = '+224';
