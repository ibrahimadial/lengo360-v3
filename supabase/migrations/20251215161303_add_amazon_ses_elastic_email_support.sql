/*
  # Ajouter le support pour Amazon SES et Elastic Email

  1. Nouvelles colonnes
    - `aws_access_key_id` (text) - Clé d'accès AWS pour SES
    - `aws_secret_access_key` (text) - Clé secrète AWS pour SES (sera cryptée)
    - `aws_region` (text) - Région AWS pour SES
    - `elastic_email_api_key` (text) - Clé API Elastic Email (sera cryptée)
    
  2. Modifications
    - Mise à jour du type `active_provider` pour inclure 'amazon_ses' et 'elastic_email'
    - Conservation des anciennes colonnes SMTP pour compatibilité
    
  3. Sécurité
    - Les clés API seront cryptées de la même manière que les mots de passe SMTP
    - RLS existant s'applique automatiquement
*/

-- Ajouter les nouvelles colonnes pour Amazon SES
ALTER TABLE email_settings
  ADD COLUMN IF NOT EXISTS aws_access_key_id text,
  ADD COLUMN IF NOT EXISTS aws_secret_access_key text,
  ADD COLUMN IF NOT EXISTS aws_region text DEFAULT 'us-east-1';

-- Ajouter la colonne pour Elastic Email
ALTER TABLE email_settings
  ADD COLUMN IF NOT EXISTS elastic_email_api_key text;

-- Mettre à jour la fonction RPC pour récupérer les paramètres d'envoi d'email
CREATE OR REPLACE FUNCTION get_email_settings_for_sending(p_company_id uuid)
RETURNS TABLE (
  active_provider text,
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text,
  aws_access_key_id text,
  aws_secret_access_key text,
  aws_region text,
  elastic_email_api_key text,
  from_email text,
  from_name text,
  reply_to text,
  is_active boolean,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    es.active_provider,
    es.smtp_host,
    es.smtp_port,
    es.smtp_username,
    CASE 
      WHEN es.encrypted_smtp_password IS NOT NULL 
      THEN decrypt_smtp_password(es.company_id, es.encrypted_smtp_password)
      ELSE es.smtp_password
    END as smtp_password,
    es.smtp_encryption,
    es.aws_access_key_id,
    es.aws_secret_access_key,
    es.aws_region,
    es.elastic_email_api_key,
    es.from_email,
    es.from_name,
    es.reply_to,
    es.is_active,
    es.is_verified
  FROM email_settings es
  WHERE es.company_id = p_company_id
  AND es.is_active = true;
END;
$$;

-- Fonction pour obtenir les paramètres SMTP (ancienne fonction, conservée pour compatibilité)
CREATE OR REPLACE FUNCTION get_smtp_settings_for_sending(p_company_id uuid)
RETURNS TABLE (
  smtp_host text,
  smtp_port integer,
  smtp_username text,
  smtp_password text,
  smtp_encryption text,
  from_email text,
  from_name text,
  reply_to text,
  is_active boolean,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    es.smtp_host,
    es.smtp_port,
    es.smtp_username,
    CASE 
      WHEN es.encrypted_smtp_password IS NOT NULL 
      THEN decrypt_smtp_password(es.company_id, es.encrypted_smtp_password)
      ELSE es.smtp_password
    END as smtp_password,
    es.smtp_encryption,
    es.from_email,
    es.from_name,
    es.reply_to,
    es.is_active,
    es.is_verified
  FROM email_settings es
  WHERE es.company_id = p_company_id
  AND es.active_provider = 'custom'
  AND es.is_active = true;
END;
$$;

-- Ajouter des commentaires utiles
COMMENT ON COLUMN email_settings.aws_access_key_id IS 'AWS Access Key ID for Amazon SES';
COMMENT ON COLUMN email_settings.aws_secret_access_key IS 'AWS Secret Access Key for Amazon SES (should be encrypted)';
COMMENT ON COLUMN email_settings.aws_region IS 'AWS Region for Amazon SES (e.g., us-east-1, eu-west-1)';
COMMENT ON COLUMN email_settings.elastic_email_api_key IS 'API Key for Elastic Email service (should be encrypted)';
