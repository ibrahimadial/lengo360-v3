/*
  # Ajouter les policies DELETE pour les tables liées aux documents

  1. Changements
    - Ajouter policy DELETE pour document_purchases
    - Ajouter policy DELETE pour document_access
    - Permettre aux admins du portail de supprimer ces enregistrements
  
  2. Sécurité
    - Les admins du portail peuvent supprimer tous les enregistrements
    - Les utilisateurs peuvent supprimer les enregistrements de leur entreprise
*/

-- Policy DELETE pour document_purchases
CREATE POLICY "Users and admins can delete purchases"
  ON document_purchases
  FOR DELETE
  TO authenticated
  USING (
    -- Admin du portail peut supprimer n'importe quel achat
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut supprimer les achats de son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Policy DELETE pour document_access
CREATE POLICY "Users and admins can delete access"
  ON document_access
  FOR DELETE
  TO authenticated
  USING (
    -- Admin du portail peut supprimer n'importe quel accès
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut supprimer les accès de son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );