/*
  # Correction des permissions d'accès à lengo_pay_settings pour les admins du portail
  
  1. Problème
    - Les admins du portail ne peuvent pas lire les paramètres LengoPay
    - RLS activé mais pas de policy pour les utilisateurs authenticated
  
  2. Solution
    - Ajouter des policies pour permettre aux admins du portail d'accéder aux données
    - Vérifier que l'utilisateur est un admin du portail via app_metadata
  
  3. Sécurité
    - Seuls les admins du portail peuvent lire/modifier
    - Vérification via app_metadata.is_portal_admin
*/

-- Policy pour permettre aux admins du portail de lire les paramètres LengoPay
CREATE POLICY "Portal admins can view lengo_pay_settings"
  ON lengo_pay_settings FOR SELECT
  TO authenticated
  USING (
    (auth.jwt()->>'is_portal_admin')::boolean = true
    OR
    (auth.jwt()->'app_metadata'->>'is_portal_admin')::boolean = true
  );

-- Policy pour permettre aux admins du portail de mettre à jour les paramètres LengoPay
CREATE POLICY "Portal admins can update lengo_pay_settings"
  ON lengo_pay_settings FOR UPDATE
  TO authenticated
  USING (
    (auth.jwt()->>'is_portal_admin')::boolean = true
    OR
    (auth.jwt()->'app_metadata'->>'is_portal_admin')::boolean = true
  )
  WITH CHECK (
    (auth.jwt()->>'is_portal_admin')::boolean = true
    OR
    (auth.jwt()->'app_metadata'->>'is_portal_admin')::boolean = true
  );

-- Policy pour permettre aux admins du portail d'insérer les paramètres LengoPay
CREATE POLICY "Portal admins can insert lengo_pay_settings"
  ON lengo_pay_settings FOR INSERT
  TO authenticated
  WITH CHECK (
    (auth.jwt()->>'is_portal_admin')::boolean = true
    OR
    (auth.jwt()->'app_metadata'->>'is_portal_admin')::boolean = true
  );

-- Commentaire
COMMENT ON TABLE lengo_pay_settings IS 
  'Paramètres de configuration pour l''API LengoPay (License Key, Site ID, etc.)';
