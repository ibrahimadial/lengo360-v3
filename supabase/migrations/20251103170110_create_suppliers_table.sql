/*
  # Table des Fournisseurs
  
  Crée la table des fournisseurs pour gérer les relations commerciales avec les fournisseurs.
  
  ## 1. Nouvelle table
  - `suppliers` - Informations des fournisseurs
    - Données d'identification (nom, raison sociale, etc.)
    - Coordonnées (adresse, téléphone, email)
    - Informations commerciales (conditions de paiement, etc.)
  
  ## 2. Sécurité
  - RLS activé
  - Les utilisateurs peuvent uniquement gérer les fournisseurs de leur entreprise
*/

CREATE TABLE IF NOT EXISTS suppliers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  supplier_code text,
  company_name text NOT NULL,
  contact_name text,
  email text,
  phone text,
  address text,
  city text,
  postal_code text,
  country text DEFAULT 'Guinée',
  tax_id text,
  payment_terms text DEFAULT 'Net 30',
  payment_method text,
  bank_name text,
  bank_account text,
  notes text,
  is_active boolean DEFAULT true,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  UNIQUE(company_id, supplier_code)
);

CREATE INDEX IF NOT EXISTS idx_suppliers_company ON suppliers(company_id);
CREATE INDEX IF NOT EXISTS idx_suppliers_code ON suppliers(company_id, supplier_code);

ALTER TABLE suppliers ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view suppliers of their company"
  ON suppliers FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can create suppliers for their company"
  ON suppliers FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

CREATE POLICY "Users can update suppliers of their company"
  ON suppliers FOR UPDATE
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

CREATE POLICY "Users can delete suppliers of their company"
  ON suppliers FOR DELETE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );