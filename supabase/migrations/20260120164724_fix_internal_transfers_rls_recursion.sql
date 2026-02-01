/*
  # Correction des politiques RLS pour internal_transfers
  
  1. Suppression des politiques redondantes et conflictuelles
  2. Création de politiques optimisées sans récursion infinie
  3. Utilisation de LIMIT 1 pour optimiser les requêtes
*/

-- Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Users can view their company's internal transfers" ON internal_transfers;
DROP POLICY IF EXISTS "Users can create internal transfers for their company" ON internal_transfers;
DROP POLICY IF EXISTS "Users can update their company's internal transfers" ON internal_transfers;
DROP POLICY IF EXISTS "Users can delete their company's internal transfers" ON internal_transfers;
DROP POLICY IF EXISTS "Users can manage internal transfers in their company" ON internal_transfers;

-- Politique de lecture optimisée
CREATE POLICY "Users can view their company internal transfers"
  ON internal_transfers FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique d'insertion optimisée
CREATE POLICY "Users can create internal transfers for their company"
  ON internal_transfers FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de mise à jour optimisée
CREATE POLICY "Users can update their company internal transfers"
  ON internal_transfers FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de suppression optimisée
CREATE POLICY "Users can delete their company internal transfers"
  ON internal_transfers FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );
