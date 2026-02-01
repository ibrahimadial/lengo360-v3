-- Create Network Pack Payments Table
--
-- 1. New Table
--    - network_pack_payments
--      - id (uuid, primary key)
--      - company_id (uuid, references companies)
--      - pack_id (uuid, references network_packs)
--      - amount (numeric)
--      - payment_method (text)
--      - transaction_id (text) - Lengo Pay pay_id
--      - status (text) - pending, completed, failed
--      - billing_cycle (text) - monthly, yearly
--      - notes (text, nullable)
--      - payment_date (timestamptz)
--      - created_at (timestamptz)
--      - updated_at (timestamptz)
--
-- 2. Security
--    - Enable RLS
--    - Add policies for company members to view their payments

CREATE TABLE IF NOT EXISTS network_pack_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  pack_id uuid NOT NULL REFERENCES network_packs(id) ON DELETE CASCADE,
  amount numeric NOT NULL DEFAULT 0,
  payment_method text NOT NULL,
  transaction_id text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed', 'cancelled')),
  billing_cycle text NOT NULL CHECK (billing_cycle IN ('monthly', 'yearly')),
  notes text,
  payment_date timestamptz DEFAULT now(),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE network_pack_payments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their company's network pack payments"
  ON network_pack_payments
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Service role can insert network pack payments"
  ON network_pack_payments
  FOR INSERT
  TO service_role
  WITH CHECK (true);

CREATE POLICY "Service role can update network pack payments"
  ON network_pack_payments
  FOR UPDATE
  TO service_role
  USING (true)
  WITH CHECK (true);