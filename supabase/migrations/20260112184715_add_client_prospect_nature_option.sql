/*
  # Add "client_prospect" option to third_party_nature
  
  1. Changes
    - Update the check constraint on customers.third_party_nature
    - Add 'client_prospect' as a valid option alongside 'client', 'supplier', 'both', 'prospect'
  
  2. Notes
    - This allows marking entities that are both clients and prospects
    - Useful for tracking potential upsell opportunities with existing clients
*/

-- Drop the existing constraint
ALTER TABLE customers DROP CONSTRAINT IF EXISTS customers_third_party_nature_check;

-- Add the new constraint with client_prospect option
ALTER TABLE customers ADD CONSTRAINT customers_third_party_nature_check 
  CHECK (third_party_nature IN ('client', 'supplier', 'both', 'prospect', 'client_prospect'));
