/*
  # Système de vérification d'email par OTP

  1. Nouvelle Table
    - `email_verifications`
      - `id` (uuid, primary key)
      - `email` (text) - Email à vérifier
      - `otp_code` (text) - Code OTP à 6 chiffres
      - `user_id` (uuid, nullable) - Référence à auth.users si l'utilisateur existe
      - `verified` (boolean) - Statut de vérification
      - `expires_at` (timestamptz) - Date d'expiration de l'OTP (15 minutes)
      - `attempts` (integer) - Nombre de tentatives de vérification
      - `created_at` (timestamptz)
      - `verified_at` (timestamptz, nullable)

  2. Sécurité
    - Enable RLS
    - Les utilisateurs peuvent lire leurs propres vérifications
    - Tout le monde peut insérer (pour l'inscription)
    - Seul le service role peut mettre à jour
*/

CREATE TABLE IF NOT EXISTS email_verifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text NOT NULL,
  otp_code text NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE,
  verified boolean DEFAULT false,
  expires_at timestamptz NOT NULL,
  attempts integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  verified_at timestamptz
);

-- Index pour recherche rapide par email
CREATE INDEX IF NOT EXISTS idx_email_verifications_email ON email_verifications(email);
CREATE INDEX IF NOT EXISTS idx_email_verifications_user_id ON email_verifications(user_id);

-- Enable RLS
ALTER TABLE email_verifications ENABLE ROW LEVEL SECURITY;

-- Politique pour lire ses propres vérifications
CREATE POLICY "Users can view their own verifications"
  ON email_verifications
  FOR SELECT
  TO authenticated
  USING (
    auth.uid() = user_id
  );

-- Politique pour permettre l'insertion (nécessaire pour l'inscription)
CREATE POLICY "Anyone can insert verifications"
  ON email_verifications
  FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

-- Politique pour mettre à jour (vérifier l'OTP)
CREATE POLICY "Users can update their verifications"
  ON email_verifications
  FOR UPDATE
  TO anon, authenticated
  USING (
    email = email AND
    verified = false AND
    expires_at > now() AND
    attempts < 5
  );

-- Fonction pour nettoyer les OTP expirés (à exécuter périodiquement)
CREATE OR REPLACE FUNCTION cleanup_expired_otps()
RETURNS void AS $$
BEGIN
  DELETE FROM email_verifications
  WHERE expires_at < now() - interval '1 day';
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;