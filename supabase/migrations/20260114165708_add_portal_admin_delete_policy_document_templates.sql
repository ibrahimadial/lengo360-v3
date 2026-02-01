/*
  # Ajouter policy DELETE pour les admins du portail

  1. Changements
    - Ajouter une policy permettant aux admins du portail de supprimer les documents administratifs
  
  2. Sécurité
    - Seuls les admins du portail peuvent supprimer les documents administratifs (is_admin_document = true)
*/

-- Policy pour permettre aux admins du portail de supprimer les documents administratifs
CREATE POLICY "Portal admins can delete admin documents"
  ON document_templates FOR DELETE
  TO authenticated
  USING (
    is_admin_document = true
    AND EXISTS (
      SELECT 1 FROM platform_admins
      WHERE email = (SELECT email FROM auth.users WHERE id = auth.uid())
    )
  );