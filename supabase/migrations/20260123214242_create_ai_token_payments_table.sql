/*
  # Create AI Token Payments Table

  1. New Table
    - `ai_token_payments`
      - `id` (uuid, primary key)
      - `company_id` (uuid, references companies)
      - `pack_id` (uuid, references ai_token_packs)
      - `tokens_amount` (integer) - Number of tokens purchased
      - `amount` (numeric) - Price paid
      - `currency` (text) - Currency code (GNF, USD, etc.)
      - `payment_method` (text) - Payment method (card, mobile_money)
      - `transaction_id` (text) - Lengo Pay transaction ID (pay_id)
      - `status` (text) - pending, completed, failed
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS
    - Add policies for company access
*/

-- Create ai_token_payments table
CREATE TABLE IF NOT EXISTS ai_token_payments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  pack_id uuid REFERENCES ai_token_packs(id) ON DELETE SET NULL,
  tokens_amount integer NOT NULL,
  amount numeric NOT NULL,
  currency text NOT NULL DEFAULT 'GNF',
  payment_method text,
  transaction_id text UNIQUE,
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'completed', 'failed')),
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE ai_token_payments ENABLE ROW LEVEL SECURITY;

-- Policies
CREATE POLICY "Companies can view their own token payments"
  ON ai_token_payments
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT id FROM companies WHERE id = (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "Companies can insert their own token payments"
  ON ai_token_payments
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT id FROM companies WHERE id = (
        SELECT company_id FROM profiles WHERE id = auth.uid()
      )
    )
  );

CREATE POLICY "System can manage all token payments"
  ON ai_token_payments
  FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

-- Create index on transaction_id for faster lookups
CREATE INDEX IF NOT EXISTS idx_ai_token_payments_transaction_id ON ai_token_payments(transaction_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_payments_company_id ON ai_token_payments(company_id);
CREATE INDEX IF NOT EXISTS idx_ai_token_payments_status ON ai_token_payments(status);
