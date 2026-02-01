/*
  # Create Platform Expenses Table

  1. New Tables
    - `platform_expenses`
      - `id` (uuid, primary key)
      - `title` (text) - Description de la dépense
      - `category` (text) - Catégorie (hebergement, plugin, service, autre)
      - `amount` (decimal) - Montant de la dépense
      - `currency` (text) - Devise (GNF, USD, EUR)
      - `expense_date` (date) - Date de la dépense
      - `payment_method` (text) - Moyen de paiement
      - `vendor` (text) - Fournisseur/Prestataire
      - `description` (text) - Description détaillée
      - `receipt_url` (text) - URL du reçu/facture
      - `is_recurring` (boolean) - Dépense récurrente ou non
      - `recurrence_period` (text) - Période de récurrence (monthly, yearly)
      - `status` (text) - Statut (paid, pending, cancelled)
      - `created_by` (uuid) - ID de l'admin qui a créé la dépense
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Security
    - Enable RLS on `platform_expenses` table
    - Only platform admins can view and manage expenses
    - Service role has full access
*/

CREATE TABLE IF NOT EXISTS platform_expenses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  category text NOT NULL CHECK (category IN ('hebergement', 'plugin', 'service', 'marketing', 'infrastructure', 'autre')),
  amount decimal(15,2) NOT NULL,
  currency text NOT NULL DEFAULT 'GNF',
  expense_date date NOT NULL DEFAULT CURRENT_DATE,
  payment_method text,
  vendor text NOT NULL,
  description text,
  receipt_url text,
  is_recurring boolean DEFAULT false,
  recurrence_period text CHECK (recurrence_period IN ('monthly', 'yearly', 'quarterly')),
  status text NOT NULL DEFAULT 'paid' CHECK (status IN ('paid', 'pending', 'cancelled')),
  created_by uuid REFERENCES platform_admin_credentials(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

ALTER TABLE platform_expenses ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Platform admins can view all expenses"
  ON platform_expenses
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials
      WHERE platform_admin_credentials.id = auth.uid()
      AND platform_admin_credentials.is_active = true
    )
  );

CREATE POLICY "Platform admins can insert expenses"
  ON platform_expenses
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials
      WHERE platform_admin_credentials.id = auth.uid()
      AND platform_admin_credentials.is_active = true
    )
  );

CREATE POLICY "Platform admins can update expenses"
  ON platform_expenses
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials
      WHERE platform_admin_credentials.id = auth.uid()
      AND platform_admin_credentials.is_active = true
    )
  );

CREATE POLICY "Platform admins can delete expenses"
  ON platform_expenses
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admin_credentials
      WHERE platform_admin_credentials.id = auth.uid()
      AND platform_admin_credentials.is_active = true
    )
  );

CREATE INDEX IF NOT EXISTS idx_platform_expenses_date ON platform_expenses(expense_date DESC);
CREATE INDEX IF NOT EXISTS idx_platform_expenses_category ON platform_expenses(category);
CREATE INDEX IF NOT EXISTS idx_platform_expenses_status ON platform_expenses(status);

DO $$
BEGIN
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE platform_expenses;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
END $$;