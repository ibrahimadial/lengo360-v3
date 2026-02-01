/*
  # Correction des politiques RLS pour currency_api_settings

  1. Modifications
    - Suppression de l'ancienne politique restrictive
    - Ajout de politiques séparées pour SELECT, INSERT, UPDATE, DELETE
    - Accès complet pour les admins du portail (lecture et modification)

  2. Sécurité
    - Seuls les admins du portail peuvent accéder à ces données
    - Pas d'accès public
*/

-- Supprimer l'ancienne politique
DROP POLICY IF EXISTS "Portal admins can manage currency API settings" ON currency_api_settings;

-- Politique de lecture pour les admins du portail
CREATE POLICY "Portal admins can view currency API settings"
  ON currency_api_settings
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Politique d'insertion pour les admins du portail
CREATE POLICY "Portal admins can insert currency API settings"
  ON currency_api_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Politique de mise à jour pour les admins du portail
CREATE POLICY "Portal admins can update currency API settings"
  ON currency_api_settings
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Politique de suppression pour les admins du portail
CREATE POLICY "Portal admins can delete currency API settings"
  ON currency_api_settings
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );