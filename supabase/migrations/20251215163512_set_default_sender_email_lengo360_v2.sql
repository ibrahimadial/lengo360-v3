/*
  # Configurer l'email expéditeur par défaut de Lengo360

  1. Modifications
    - Mettre à jour sender_email par défaut à "no-reply@lengo360.com"
    - Mettre à jour sender_name par défaut à "Lengo360"
    
  2. Notes
    - Cet email sera utilisé par défaut pour tous les utilisateurs qui utilisent
      les identifiants Elastic Email de la plateforme
*/

-- Mettre à jour les paramètres de la plateforme avec l'email expéditeur par défaut
UPDATE platform_settings
SET 
  sender_email = COALESCE(sender_email, 'no-reply@lengo360.com'),
  sender_name = COALESCE(sender_name, 'Lengo360'),
  updated_at = now()
WHERE sender_email IS NULL OR sender_email = '';

-- Si aucune ligne n'existe, insérer les valeurs par défaut
INSERT INTO platform_settings (
  platform_name,
  platform_url,
  support_email,
  sender_email,
  sender_name,
  maintenance_mode,
  allow_new_registrations,
  max_companies,
  session_timeout_minutes,
  password_min_length,
  require_email_verification,
  updated_at
)
SELECT
  'LENGO360',
  'https://lengo360.com',
  'support@lengo360.com',
  'no-reply@lengo360.com',
  'Lengo360',
  false,
  true,
  1000,
  60,
  8,
  false,
  now()
WHERE NOT EXISTS (SELECT 1 FROM platform_settings LIMIT 1);

-- Ajouter un commentaire
COMMENT ON COLUMN platform_settings.sender_email IS 'Email expéditeur par défaut utilisé pour tous les envois d''emails de la plateforme (recommandé: no-reply@lengo360.com)';
COMMENT ON COLUMN platform_settings.sender_name IS 'Nom expéditeur par défaut affiché dans les emails (ex: Lengo360)';
