/*
  # Create Invoice Payment Links Table

  1. New Table
    - `invoice_payment_links`
      - `id` (uuid, primary key)
      - `invoice_id` (uuid, foreign key to invoices)
      - `company_id` (uuid, foreign key to companies)
      - `pay_id` (text, unique identifier from Lengo Pay)
      - `payment_url` (text, payment link URL)
      - `amount` (decimal)
      - `currency` (text)
      - `status` (text: pending, success, failed, cancelled)
      - `paid_at` (timestamptz)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS
    - Add policies for authenticated users to view their company's payment links
*/

CREATE TABLE IF NOT EXISTS invoice_payment_links (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  pay_id text NOT NULL UNIQUE,
  payment_url text NOT NULL,
  amount decimal(15,2) NOT NULL,
  currency text NOT NULL DEFAULT 'GNF',
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'success', 'failed', 'cancelled')),
  paid_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE invoice_payment_links ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view own company payment links"
  ON invoice_payment_links FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create payment links for own company"
  ON invoice_payment_links FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Service role can manage all payment links"
  ON invoice_payment_links FOR ALL
  TO service_role
  USING (true)
  WITH CHECK (true);

CREATE INDEX IF NOT EXISTS idx_invoice_payment_links_invoice_id ON invoice_payment_links(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payment_links_company_id ON invoice_payment_links(company_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payment_links_pay_id ON invoice_payment_links(pay_id);
CREATE INDEX IF NOT EXISTS idx_invoice_payment_links_status ON invoice_payment_links(status);
