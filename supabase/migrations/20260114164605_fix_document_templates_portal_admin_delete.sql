/*
  # Corriger les permissions de suppression pour les admins du portail

  1. Changements
    - Supprimer les policies redondantes
    - Créer une policy claire pour les admins du portail
    - Permettre aux admins du portail de supprimer tous les documents administratifs
  
  2. Sécurité
    - Les admins du portail peuvent gérer tous les documents avec is_admin_document = true
    - Les entreprises peuvent gérer uniquement leurs propres documents
*/

-- Supprimer les policies existantes pour éviter les conflits
DROP POLICY IF EXISTS "Portal admins can manage all admin documents" ON document_templates;
DROP POLICY IF EXISTS "Company members can manage own document templates" ON document_templates;
DROP POLICY IF EXISTS "Users can delete their company templates" ON document_templates;
DROP POLICY IF EXISTS "Users can insert templates for their company" ON document_templates;
DROP POLICY IF EXISTS "Users can update their company templates" ON document_templates;

-- Policy SELECT : Admins du portail voient tout, utilisateurs voient public + leur entreprise
DROP POLICY IF EXISTS "Company members can view own document templates" ON document_templates;
DROP POLICY IF EXISTS "Users can view public templates and their company templates" ON document_templates;

CREATE POLICY "Users and admins can view documents"
  ON document_templates
  FOR SELECT
  TO authenticated
  USING (
    -- Admin du portail voit tout
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur voit public ou documents de son entreprise
    (is_public = true OR company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid()))
  );

-- Policy INSERT : Admins du portail peuvent insérer, utilisateurs pour leur entreprise
CREATE POLICY "Users and admins can insert documents"
  ON document_templates
  FOR INSERT
  TO authenticated
  WITH CHECK (
    -- Admin du portail peut insérer n'importe quoi
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut insérer pour son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Policy UPDATE : Admins du portail peuvent modifier tout, utilisateurs leurs documents
CREATE POLICY "Users and admins can update documents"
  ON document_templates
  FOR UPDATE
  TO authenticated
  USING (
    -- Admin du portail peut modifier tout
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut modifier documents de son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  )
  WITH CHECK (
    -- Admin du portail peut modifier tout
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut modifier documents de son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );

-- Policy DELETE : Admins du portail peuvent supprimer tout, utilisateurs leurs documents
CREATE POLICY "Users and admins can delete documents"
  ON document_templates
  FOR DELETE
  TO authenticated
  USING (
    -- Admin du portail peut supprimer n'importe quel document
    EXISTS (SELECT 1 FROM platform_admins WHERE id = auth.uid())
    OR
    -- Utilisateur peut supprimer documents de son entreprise
    company_id IN (SELECT company_id FROM profiles WHERE id = auth.uid())
  );