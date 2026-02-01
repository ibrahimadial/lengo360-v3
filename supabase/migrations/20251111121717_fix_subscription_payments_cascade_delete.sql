/*
  # Fix Foreign Key Cascade for Subscription Payments
  
  1. Changes
    - Drop existing foreign key constraint on subscription_payments.subscription_id
    - Recreate the constraint with ON DELETE CASCADE
    - This ensures that when a company_subscription is deleted, related subscription_payments are also deleted automatically
    
  2. Security
    - No changes to RLS policies
    - This only affects referential integrity behavior
*/

-- Drop the existing foreign key constraint
ALTER TABLE subscription_payments 
DROP CONSTRAINT IF EXISTS subscription_payments_subscription_id_fkey;

-- Recreate with CASCADE delete
ALTER TABLE subscription_payments 
ADD CONSTRAINT subscription_payments_subscription_id_fkey 
FOREIGN KEY (subscription_id) 
REFERENCES company_subscriptions(id) 
ON DELETE CASCADE;
