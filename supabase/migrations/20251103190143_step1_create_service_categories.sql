/*
  # Étape 1: Créer la table service_categories

  1. Nouvelle table
    - Créer service_categories avec structure identique à product_categories
    - Migrer les catégories existantes de type 'service'
  
  2. Sécurité
    - RLS activé avec policies
*/

-- Créer la table service_categories
CREATE TABLE service_categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL,
  name text NOT NULL,
  description text,
  created_at timestamptz DEFAULT now(),
  CONSTRAINT unique_service_category_per_company UNIQUE (company_id, name)
);

-- Migrer les catégories de services (garder les mêmes IDs)
INSERT INTO service_categories (id, company_id, name, description, created_at)
SELECT id, company_id, name, description, created_at
FROM product_categories
WHERE type = 'service';

-- Créer l'index
CREATE INDEX idx_service_categories_company_id ON service_categories(company_id);

-- Activer RLS
ALTER TABLE service_categories ENABLE ROW LEVEL SECURITY;

-- Créer les policies
CREATE POLICY "Users can view their company's service categories"
  ON service_categories FOR SELECT
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can create service categories for their company"
  ON service_categories FOR INSERT
  TO authenticated
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can update their company's service categories"
  ON service_categories FOR UPDATE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))
  WITH CHECK (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));

CREATE POLICY "Users can delete their company's service categories"
  ON service_categories FOR DELETE
  TO authenticated
  USING (company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()));