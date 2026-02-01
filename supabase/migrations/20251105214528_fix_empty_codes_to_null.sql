/*
  # Fix empty code strings to NULL

  1. Changes
    - Add trigger to automatically convert empty strings to NULL for client_code and supplier_code
    - This prevents unique constraint violations from empty strings
  
  2. Security
    - Trigger runs automatically before insert/update
*/

-- Create function to clean empty codes
CREATE OR REPLACE FUNCTION clean_empty_codes()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.client_code = '' THEN
    NEW.client_code := NULL;
  END IF;
  
  IF NEW.supplier_code = '' THEN
    NEW.supplier_code := NULL;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Create trigger
DROP TRIGGER IF EXISTS clean_empty_codes_trigger ON customers;
CREATE TRIGGER clean_empty_codes_trigger
  BEFORE INSERT OR UPDATE ON customers
  FOR EACH ROW
  EXECUTE FUNCTION clean_empty_codes();