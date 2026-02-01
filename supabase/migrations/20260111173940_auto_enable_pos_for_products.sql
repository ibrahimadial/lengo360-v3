/*
  # Auto-enable POS Module for Products Business Type

  1. Changes
    - Update auto_enable_business_type_modules function to enable POS module
    - POS is enabled automatically for business_type = 'products' or 'both'
    - Sync existing companies to enable POS based on their business_type

  2. Logic
    - business_type = 'products' → enable products + POS modules
    - business_type = 'both' → enable products, services + POS modules
    - business_type = 'services' → enable services module only (no POS)
*/

-- Update function to auto-enable POS for products business type
CREATE OR REPLACE FUNCTION auto_enable_business_type_modules()
RETURNS TRIGGER AS $$
BEGIN
  -- Enable products module if business_type is 'products' or 'both'
  IF NEW.business_type IN ('products', 'both') THEN
    INSERT INTO company_modules (company_id, module_code, is_enabled)
    VALUES (NEW.id, 'products', true)
    ON CONFLICT (company_id, module_code) DO UPDATE
    SET is_enabled = true;

    -- Also enable POS module for products businesses
    INSERT INTO company_modules (company_id, module_code, is_enabled)
    VALUES (NEW.id, 'pos', true)
    ON CONFLICT (company_id, module_code) DO UPDATE
    SET is_enabled = true;
  END IF;

  -- Enable services module if business_type is 'services' or 'both'
  IF NEW.business_type IN ('services', 'both') THEN
    INSERT INTO company_modules (company_id, module_code, is_enabled)
    VALUES (NEW.id, 'services', true)
    ON CONFLICT (company_id, module_code) DO UPDATE
    SET is_enabled = true;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Sync existing companies: enable POS for those with business_type = 'products' or 'both'
DO $$
DECLARE
  company_record RECORD;
BEGIN
  FOR company_record IN SELECT id, business_type FROM companies
  LOOP
    -- Enable products module if business_type is 'products' or 'both'
    IF company_record.business_type IN ('products', 'both') THEN
      INSERT INTO company_modules (company_id, module_code, is_enabled)
      VALUES (company_record.id, 'products', true)
      ON CONFLICT (company_id, module_code) DO UPDATE
      SET is_enabled = true;

      -- Also enable POS module
      INSERT INTO company_modules (company_id, module_code, is_enabled)
      VALUES (company_record.id, 'pos', true)
      ON CONFLICT (company_id, module_code) DO UPDATE
      SET is_enabled = true;
    END IF;

    -- Enable services module if business_type is 'services' or 'both'
    IF company_record.business_type IN ('services', 'both') THEN
      INSERT INTO company_modules (company_id, module_code, is_enabled)
      VALUES (company_record.id, 'services', true)
      ON CONFLICT (company_id, module_code) DO UPDATE
      SET is_enabled = true;
    END IF;
  END LOOP;
END $$;