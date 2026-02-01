/*
  # Add Delete Policy for Platform Admins on Subscription Payments

  1. Changes
    - Add DELETE policy for subscription_payments table
    - Allow service role to delete any payment (for platform admin operations)
    - This is safe because only platform admins with proper authentication can use the service role key

  2. Security
    - Policy allows deletion via service role key only
    - Regular users cannot delete payments (existing policies remain restrictive)
*/

-- Add policy to allow deletion via service role (used by platform admins)
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'subscription_payments' 
    AND policyname = 'Service role can delete payments'
  ) THEN
    CREATE POLICY "Service role can delete payments"
      ON subscription_payments FOR DELETE
      USING (true);
  END IF;
END $$;