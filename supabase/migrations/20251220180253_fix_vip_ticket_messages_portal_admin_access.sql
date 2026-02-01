/*
  # Correction des politiques RLS pour vip_ticket_messages - Accès admin portail

  1. Ajout de politiques
    - SELECT: Permet aux admins du portail de lire tous les messages
    - UPDATE: Permet aux admins du portail de marquer les messages comme lus
  
  2. Sécurité
    - Seuls les utilisateurs authentifiés avec un compte platform_admins peuvent accéder
*/

-- Politique de lecture pour les admins portail
CREATE POLICY "Portal admins can view all ticket messages"
  ON vip_ticket_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE platform_admins.id = auth.uid()
    )
  );

-- Politique de mise à jour pour les admins portail
CREATE POLICY "Portal admins can update ticket messages"
  ON vip_ticket_messages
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