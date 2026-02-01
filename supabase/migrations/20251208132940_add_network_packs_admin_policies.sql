/*
  # Ajout des politiques RLS pour les administrateurs de plateforme

  1. Sécurité
    - Permet aux admins de plateforme de voir tous les packs (actifs et inactifs)
    - Permet aux admins de plateforme de créer, modifier et supprimer des packs
    - Permet aux admins de plateforme de gérer tous les abonnements aux packs
*/

-- Politiques pour network_packs (admins de plateforme)
CREATE POLICY "Platform admins can view all network packs"
  ON network_packs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can insert network packs"
  ON network_packs FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can update network packs"
  ON network_packs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can delete network packs"
  ON network_packs FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Politiques pour company_network_packs (admins de plateforme)
CREATE POLICY "Platform admins can view all company network packs"
  ON company_network_packs FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

CREATE POLICY "Platform admins can manage company network packs"
  ON company_network_packs FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );
