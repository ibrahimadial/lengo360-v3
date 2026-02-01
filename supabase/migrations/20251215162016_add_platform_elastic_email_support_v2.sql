/*
  # Ajouter support pour Elastic Email de la plateforme

  1. Modifications
    - Ajouter `use_platform_credentials` (boolean) à email_settings pour indiquer si on utilise les identifiants de la plateforme
    - Ajouter `elastic_email_api_key` à platform_settings pour stocker les identifiants Elastic Email de Lengo360
    
  2. Comportement
    - Par défaut, use_platform_credentials = true (utilise Elastic Email de Lengo360)
    - Si false, l'utilisateur doit fournir ses propres identifiants
*/

-- Ajouter la colonne pour indiquer si on utilise les identifiants de la plateforme
ALTER TABLE email_settings
  ADD COLUMN IF NOT EXISTS use_platform_credentials boolean DEFAULT true;

-- Ajouter les identifiants Elastic Email de la plateforme
ALTER TABLE platform_settings
  ADD COLUMN IF NOT EXISTS elastic_email_api_key text;

-- Commenter les nouvelles colonnes
COMMENT ON COLUMN email_settings.use_platform_credentials IS 'Si true, utilise les identifiants Elastic Email de Lengo360 (gratuit). Si false, utilise les identifiants propres de l''entreprise.';
COMMENT ON COLUMN platform_settings.elastic_email_api_key IS 'Clé API Elastic Email de la plateforme Lengo360 (partagée avec toutes les entreprises qui utilisent l''option gratuite)';

-- Supprimer l'ancienne fonction
DROP FUNCTION IF EXISTS get_email_settings_for_sending(uuid);

-- Recréer la fonction avec support de la plateforme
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
  use_platform_credentials boolean,
  from_email text,
  from_name text,
  reply_to text,
  is_active boolean,
  is_verified boolean
)
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  platform_elastic_key text;
BEGIN
  -- Récupérer la clé Elastic Email de la plateforme si nécessaire
  SELECT ps.elastic_email_api_key INTO platform_elastic_key
  FROM platform_settings ps
  LIMIT 1;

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
    -- Utiliser la clé de la plateforme si use_platform_credentials = true et active_provider = elastic_email
    CASE 
      WHEN es.active_provider = 'elastic_email' AND es.use_platform_credentials = true 
      THEN platform_elastic_key
      ELSE es.elastic_email_api_key
    END as elastic_email_api_key,
    COALESCE(es.use_platform_credentials, true) as use_platform_credentials,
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

-- Fonction pour vérifier si la plateforme a une clé Elastic Email configurée
CREATE OR REPLACE FUNCTION has_platform_elastic_email()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  has_key boolean;
BEGIN
  SELECT (elastic_email_api_key IS NOT NULL AND elastic_email_api_key != '') INTO has_key
  FROM platform_settings
  LIMIT 1;
  
  RETURN COALESCE(has_key, false);
END;
$$;
