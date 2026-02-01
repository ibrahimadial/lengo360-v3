/*
  # Add Business Type Modules Trigger

  1. Changes
    - Create function to auto-enable products/services modules based on business_type
    - Add trigger to activate modules when company is created
    - Ensure products and services modules exist in available_modules
    
  2. Logic
    - business_type = 'products' → enable products module only
    - business_type = 'services' → enable services module only  
    - business_type = 'both' → enable both modules
*/

-- Ensure products and services modules exist in available_modules
INSERT INTO available_modules (module_code, module_name, description, icon, is_active) VALUES
  ('products', 'Produits', 'Gestion des produits physiques', 'Package', true),
  ('services', 'Services', 'Gestion des services et prestations', 'Wrench', true)
ON CONFLICT (module_code) DO UPDATE
SET 
  module_name = EXCLUDED.module_name,
  description = EXCLUDED.description,
  icon = EXCLUDED.icon;

-- Create function to auto-enable products/services modules based on business_type
CREATE OR REPLACE FUNCTION auto_enable_business_type_modules()
RETURNS TRIGGER AS $$
BEGIN
  -- Enable products module if business_type is 'products' or 'both'
  IF NEW.business_type IN ('products', 'both') THEN
    INSERT INTO company_modules (company_id, module_code, is_enabled)
    VALUES (NEW.id, 'products', true)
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

-- Create trigger to auto-enable business type modules when company is created
DROP TRIGGER IF EXISTS trigger_auto_enable_business_type_modules ON companies;
CREATE TRIGGER trigger_auto_enable_business_type_modules
  AFTER INSERT OR UPDATE OF business_type ON companies
  FOR EACH ROW
  EXECUTE FUNCTION auto_enable_business_type_modules();

-- Sync existing companies: enable modules based on their business_type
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
