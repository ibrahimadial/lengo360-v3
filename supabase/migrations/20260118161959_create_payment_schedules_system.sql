/*
  # Système de paiement en tranches

  1. Nouvelles Tables
    - `payment_schedules` - Échéanciers de paiement
      - `id` (uuid, primary key)
      - `invoice_id` (uuid, référence vers invoices)
      - `installment_number` (integer, numéro de la tranche)
      - `due_date` (date, date d'échéance)
      - `amount` (decimal, montant de la tranche)
      - `status` (text, statut: pending, paid, overdue, cancelled)
      - `payment_id` (uuid, référence vers payments si payé)
      - `notes` (text, commentaires optionnels)
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Modifications
    - Ajout de colonnes à `invoices` pour gérer le paiement échelonné
      - `payment_type` (text: 'full' ou 'installments')
      - `installment_plan` (text: '2_equal', '3_equal', '4_equal', 'monthly', 'custom')
      - `installments_count` (integer, nombre de tranches)

  3. Sécurité
    - Enable RLS sur `payment_schedules`
    - Policies pour les utilisateurs de la même entreprise
*/

-- Ajouter les colonnes à la table invoices
ALTER TABLE invoices 
ADD COLUMN IF NOT EXISTS payment_type text DEFAULT 'full' CHECK (payment_type IN ('full', 'installments')),
ADD COLUMN IF NOT EXISTS installment_plan text CHECK (installment_plan IN ('2_equal', '3_equal', '4_equal', 'monthly', 'custom')),
ADD COLUMN IF NOT EXISTS installments_count integer;

-- Créer la table payment_schedules
CREATE TABLE IF NOT EXISTS payment_schedules (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id uuid NOT NULL REFERENCES invoices(id) ON DELETE CASCADE,
  installment_number integer NOT NULL,
  due_date date NOT NULL,
  amount decimal(15, 2) NOT NULL,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'paid', 'overdue', 'cancelled')),
  payment_id uuid REFERENCES payments(id) ON DELETE SET NULL,
  notes text,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  CONSTRAINT unique_invoice_installment UNIQUE (invoice_id, installment_number)
);

-- Créer les index pour optimiser les requêtes
CREATE INDEX IF NOT EXISTS idx_payment_schedules_invoice_id ON payment_schedules(invoice_id);
CREATE INDEX IF NOT EXISTS idx_payment_schedules_company_id ON payment_schedules(company_id);
CREATE INDEX IF NOT EXISTS idx_payment_schedules_status ON payment_schedules(status);
CREATE INDEX IF NOT EXISTS idx_payment_schedules_due_date ON payment_schedules(due_date);
CREATE INDEX IF NOT EXISTS idx_payment_schedules_payment_id ON payment_schedules(payment_id);

-- Enable RLS
ALTER TABLE payment_schedules ENABLE ROW LEVEL SECURITY;

-- Policies pour payment_schedules
CREATE POLICY "Users can view payment schedules from their company"
  ON payment_schedules
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create payment schedules for their company"
  ON payment_schedules
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update payment schedules from their company"
  ON payment_schedules
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can delete payment schedules from their company"
  ON payment_schedules
  FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Fonction pour mettre à jour automatiquement updated_at
CREATE OR REPLACE FUNCTION update_payment_schedules_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_payment_schedules_updated_at
  BEFORE UPDATE ON payment_schedules
  FOR EACH ROW
  EXECUTE FUNCTION update_payment_schedules_updated_at();

-- Fonction pour marquer automatiquement les tranches en retard
CREATE OR REPLACE FUNCTION mark_overdue_payment_schedules()
RETURNS void AS $$
BEGIN
  UPDATE payment_schedules
  SET status = 'overdue'
  WHERE status = 'pending'
    AND due_date < CURRENT_DATE;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour vérifier si une facture est complètement payée via les tranches
CREATE OR REPLACE FUNCTION check_invoice_fully_paid(p_invoice_id uuid)
RETURNS boolean AS $$
DECLARE
  v_all_paid boolean;
BEGIN
  SELECT NOT EXISTS (
    SELECT 1 FROM payment_schedules
    WHERE invoice_id = p_invoice_id
      AND status != 'paid'
  ) INTO v_all_paid;
  
  -- Si toutes les tranches sont payées, mettre à jour le statut de la facture
  IF v_all_paid THEN
    UPDATE invoices
    SET status = 'paid'
    WHERE id = p_invoice_id;
  END IF;
  
  RETURN v_all_paid;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger pour mettre à jour le statut de la facture quand une tranche est payée
CREATE OR REPLACE FUNCTION update_invoice_status_on_payment_schedule_update()
RETURNS TRIGGER AS $$
BEGIN
  -- Si la tranche vient d'être marquée comme payée
  IF NEW.status = 'paid' AND OLD.status != 'paid' THEN
    PERFORM check_invoice_fully_paid(NEW.invoice_id);
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trigger_update_invoice_status_on_payment_schedule
  AFTER UPDATE ON payment_schedules
  FOR EACH ROW
  WHEN (NEW.status IS DISTINCT FROM OLD.status)
  EXECUTE FUNCTION update_invoice_status_on_payment_schedule_update();