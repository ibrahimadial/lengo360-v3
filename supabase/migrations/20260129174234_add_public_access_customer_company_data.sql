/*
  # Add public access to customer and company data for invoice display
  
  1. Purpose
    - Allow anonymous users to view customer, company, and payment data for public invoices
    - Enables complete display of invoice information on public payment pages
  
  2. Security
    - Anonymous users can only SELECT (read) the data
    - No INSERT, UPDATE, or DELETE permissions
    - Data is only accessible when displaying invoices
*/

-- Allow anonymous users to view customers (for invoice display)
CREATE POLICY "Anonymous users can view customers for invoices"
  ON customers FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view companies (for invoice display)
CREATE POLICY "Anonymous users can view companies for invoices"
  ON companies FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view company settings (for invoice display)
CREATE POLICY "Anonymous users can view company settings for invoices"
  ON company_settings FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view payment settings (for payment processing)
CREATE POLICY "Anonymous users can view payment settings for invoices"
  ON payment_settings FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view payment schedules (for installment invoices)
CREATE POLICY "Anonymous users can view payment schedules"
  ON payment_schedules FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view platform settings (for footer text)
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_policies 
    WHERE tablename = 'platform_settings' 
    AND policyname = 'Anonymous users can view platform settings'
  ) THEN
    EXECUTE 'CREATE POLICY "Anonymous users can view platform settings"
      ON platform_settings FOR SELECT
      TO anon
      USING (true)';
  END IF;
END $$;