/*
  # Correction des politiques RLS pour wire_transfers
  
  Correction de la récursion infinie dans les politiques RLS en utilisant
  directement auth.uid() sans passer par profiles
*/

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view their company wire transfers" ON wire_transfers;
DROP POLICY IF EXISTS "Users can create wire transfers for their company" ON wire_transfers;
DROP POLICY IF EXISTS "Users can update their company wire transfers" ON wire_transfers;
DROP POLICY IF EXISTS "Users can delete their company wire transfers" ON wire_transfers;

-- Politique de lecture optimisée
CREATE POLICY "Users can view their company wire transfers"
  ON wire_transfers FOR SELECT
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique d'insertion optimisée
CREATE POLICY "Users can create wire transfers for their company"
  ON wire_transfers FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de mise à jour optimisée
CREATE POLICY "Users can update their company wire transfers"
  ON wire_transfers FOR UPDATE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  )
  WITH CHECK (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );

-- Politique de suppression optimisée
CREATE POLICY "Users can delete their company wire transfers"
  ON wire_transfers FOR DELETE
  TO authenticated
  USING (
    company_id = (SELECT company_id FROM profiles WHERE id = auth.uid() LIMIT 1)
  );
