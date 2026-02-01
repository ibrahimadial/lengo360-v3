/*
  # Ajout des politiques RLS pour la gestion des packs de tokens AI par les admins portail

  1. Politiques ajoutées
    - SELECT: Permet aux admins portail de voir tous les packs (actifs et inactifs)
    - INSERT: Permet aux admins portail de créer de nouveaux packs
    - UPDATE: Permet aux admins portail de modifier les packs existants
    - DELETE: Permet aux admins portail de supprimer des packs
  
  2. Sécurité
    - Seuls les utilisateurs authentifiés avec un enregistrement dans platform_admins peuvent gérer les packs
    - Les utilisateurs normaux peuvent uniquement voir les packs actifs (politique existante)
*/

-- Politique de sélection pour les admins portail (tous les packs)
CREATE POLICY "Portal admins can view all token packs"
  ON ai_token_packs
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Politique d'insertion pour les admins portail
CREATE POLICY "Portal admins can insert token packs"
  ON ai_token_packs
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Politique de mise à jour pour les admins portail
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

-- Politique de suppression pour les admins portail
CREATE POLICY "Portal admins can delete token packs"
  ON ai_token_packs
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );