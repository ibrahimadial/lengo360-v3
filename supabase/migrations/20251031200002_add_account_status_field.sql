/*
  # Add Account Status Field

  1. New Column Added to customers table
    - `account_status` (text): Account status (open or closed)
    
  2. Notes
    - Default value is 'open'
    - Allows tracking if a customer account is active or closed
*/

-- Add account_status column if it doesn't exist
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'customers' AND column_name = 'account_status'
  ) THEN
    ALTER TABLE customers ADD COLUMN account_status text DEFAULT 'open';
    ALTER TABLE customers ADD CONSTRAINT customers_account_status_check 
      CHECK (account_status IN ('open', 'closed'));
  END IF;
END $$;