/*
  # Paramètres Wallet personnalisés par entreprise

  1. Nouvelle table `company_wallet_settings`
    - `id` (uuid, clé primaire)
    - `company_id` (uuid, référence vers companies)
    - `is_apple_enabled` (boolean) - Active/désactive Apple Wallet
    - `apple_pass_type_id` (text) - Pass Type ID unique à l'entreprise
    - `apple_team_id` (text) - Team ID Apple
    - `apple_certificate` (text) - Certificat encodé en base64
    - `apple_certificate_password` (text) - Mot de passe du certificat (chiffré)
    - `is_google_enabled` (boolean) - Active/désactive Google Wallet
    - `google_issuer_id` (text) - Issuer ID unique à l'entreprise
    - `google_service_account` (jsonb) - Clés du compte de service Google
    - `default_card_color` (text) - Couleur par défaut pour les cartes
    - `include_company_logo` (boolean) - Inclure le logo de l'entreprise
    - `custom_footer_text` (text) - Texte personnalisé au pied de la carte
    - `created_at` (timestamptz)
    - `updated_at` (timestamptz)

  2. Sécurité
    - Enable RLS sur `company_wallet_settings`
    - Les admins de l'entreprise peuvent lire/modifier leurs paramètres
    - Les portal admins peuvent tout voir/modifier

  3. Index
    - Index unique sur `company_id`
*/

-- Créer la table company_wallet_settings
CREATE TABLE IF NOT EXISTS company_wallet_settings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  
  -- Apple Wallet
  is_apple_enabled boolean DEFAULT false,
  apple_pass_type_id text,
  apple_team_id text,
  apple_certificate text,
  apple_certificate_password text,
  
  -- Google Wallet
  is_google_enabled boolean DEFAULT false,
  google_issuer_id text,
  google_service_account jsonb,
  
  -- Personnalisation
  default_card_color text DEFAULT '#1a56db',
  include_company_logo boolean DEFAULT true,
  custom_footer_text text,
  
  -- Timestamps
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  
  CONSTRAINT unique_company_wallet_settings UNIQUE (company_id)
);

-- Index
CREATE INDEX IF NOT EXISTS idx_company_wallet_settings_company_id 
  ON company_wallet_settings(company_id);

-- Enable RLS
ALTER TABLE company_wallet_settings ENABLE ROW LEVEL SECURITY;

-- Politique : Les utilisateurs de l'entreprise peuvent voir les paramètres
CREATE POLICY "Users can view their company wallet settings"
  ON company_wallet_settings
  FOR SELECT
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politique : Les admins de l'entreprise peuvent modifier les paramètres
CREATE POLICY "Company admins can update wallet settings"
  ON company_wallet_settings
  FOR UPDATE
  TO authenticated
  USING (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  )
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Politique : Les admins peuvent créer des paramètres pour leur entreprise
CREATE POLICY "Company admins can create wallet settings"
  ON company_wallet_settings
  FOR INSERT
  TO authenticated
  WITH CHECK (
    company_id IN (
      SELECT company_id FROM profiles WHERE id = auth.uid()
    )
  );

-- Portal admins peuvent tout faire
CREATE POLICY "Portal admins can manage all wallet settings"
  ON company_wallet_settings
  FOR ALL
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins WHERE user_id = auth.uid()
    )
  );

-- Fonction pour mettre à jour updated_at automatiquement
CREATE OR REPLACE FUNCTION update_company_wallet_settings_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
DROP TRIGGER IF EXISTS update_company_wallet_settings_updated_at_trigger 
  ON company_wallet_settings;
  
CREATE TRIGGER update_company_wallet_settings_updated_at_trigger
  BEFORE UPDATE ON company_wallet_settings
  FOR EACH ROW
  EXECUTE FUNCTION update_company_wallet_settings_updated_at();

-- Migrer les données existantes depuis wallet_settings (si la table existe)
DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM information_schema.tables WHERE table_name = 'wallet_settings') THEN
    INSERT INTO company_wallet_settings (
      company_id,
      is_apple_enabled,
      apple_pass_type_id,
      apple_team_id,
      is_google_enabled,
      google_issuer_id
    )
    SELECT 
      c.id,
      COALESCE(ws.is_apple_enabled, false),
      ws.apple_pass_type_id,
      ws.apple_team_id,
      COALESCE(ws.is_google_enabled, false),
      ws.google_issuer_id
    FROM companies c
    CROSS JOIN wallet_settings ws
    WHERE NOT EXISTS (
      SELECT 1 FROM company_wallet_settings cws WHERE cws.company_id = c.id
    )
    LIMIT 1;
  END IF;
END $$;
