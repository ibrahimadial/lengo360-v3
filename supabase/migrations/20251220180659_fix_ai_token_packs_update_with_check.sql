/*
  # Correction de la politique UPDATE pour ai_token_packs
  
  1. Modifications
    - Suppression de l'ancienne politique UPDATE
    - Création d'une nouvelle politique avec WITH CHECK pour permettre la lecture après mise à jour
  
  2. Sécurité
    - Seuls les admins du portail peuvent mettre à jour les packs
    - La clause WITH CHECK permet de voir les résultats après l'update
*/

-- Supprimer l'ancienne politique
DROP POLICY IF EXISTS "Portal admins can update token packs" ON ai_token_packs;

-- Créer la nouvelle politique avec WITH CHECK
CREATE POLICY "Portal admins can update token packs"
  ON ai_token_packs
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );