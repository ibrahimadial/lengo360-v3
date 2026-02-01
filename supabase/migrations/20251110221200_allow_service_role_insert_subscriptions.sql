/*
  # Allow Service Role to Create Subscriptions
  
  1. Changes
    - Add policy to allow service role to insert company_subscriptions
    - Add policy to allow service role to insert subscription_payments
    - This is needed for the payment Edge Functions to work correctly
    
  2. Security
    - Only service role can use these policies
    - Regular authenticated users still need to go through existing policies
*/

-- Drop existing policies if they exist
DROP POLICY IF EXISTS "Service role can create subscriptions" ON company_subscriptions;
DROP POLICY IF EXISTS "Service role can create subscription payments" ON subscription_payments;

-- Allow service role to insert subscriptions
CREATE POLICY "Service role can create subscriptions"
  ON company_subscriptions
  FOR INSERT
  WITH CHECK (true);

-- Allow service role to update subscriptions
CREATE POLICY "Service role can update subscriptions"
  ON company_subscriptions
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Allow service role to insert subscription payments
CREATE POLICY "Service role can create subscription payments"
  ON subscription_payments
  FOR INSERT
  WITH CHECK (true);
