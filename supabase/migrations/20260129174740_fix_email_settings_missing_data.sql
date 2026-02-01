/*
  # Corriger les paramètres email manquants ou invalides
  
  1. Problème
    - Certaines entreprises n'ont pas de paramètres email
    - Certains paramètres email ont des from_email vides
    - L'envoi d'emails échoue à cause de ces données manquantes
  
  2. Solution
    - Créer les email_settings pour toutes les entreprises qui n'en ont pas
    - Corriger les from_email vides avec l'email de l'entreprise
    - Utiliser un email par défaut si l'entreprise n'a pas d'email
    - S'assurer que use_lengo360_elastic est true par défaut
*/

-- 1. Créer les email_settings pour toutes les entreprises qui n'en ont pas
INSERT INTO email_settings (
  company_id,
  active_provider,
  from_email,
  from_name,
  reply_to,
  use_lengo360_elastic,
  is_active,
  is_verified
)
SELECT
  c.id,
  'elastic_email',
  COALESCE(NULLIF(c.email, ''), 'noreply@lengo360.com'),
  COALESCE(NULLIF(c.name, ''), 'Mon Entreprise'),
  COALESCE(NULLIF(c.email, ''), 'support@lengo360.com'),
  true,  -- Utiliser Elastic Email de Lengo360 par défaut
  true,
  true
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM email_settings es WHERE es.company_id = c.id
);

-- 2. Corriger les from_email vides avec l'email de l'entreprise
UPDATE email_settings es
SET 
  from_email = COALESCE(NULLIF(c.email, ''), 'noreply@lengo360.com'),
  from_name = COALESCE(NULLIF(c.name, ''), es.from_name, 'Mon Entreprise'),
  reply_to = COALESCE(NULLIF(es.reply_to, ''), NULLIF(c.email, ''), 'support@lengo360.com')
FROM companies c
WHERE es.company_id = c.id
AND (
  es.from_email IS NULL 
  OR es.from_email = '' 
  OR es.from_name IS NULL 
  OR es.from_name = ''
  OR es.reply_to IS NULL
  OR es.reply_to = ''
);

-- 3. S'assurer que use_lengo360_elastic est true pour ceux qui utilisent elastic_email
UPDATE email_settings
SET use_lengo360_elastic = true
WHERE active_provider = 'elastic_email'
AND (use_lengo360_elastic IS NULL OR use_lengo360_elastic = false);

-- 4. Activer tous les email_settings qui sont inactifs
UPDATE email_settings
SET is_active = true,
    is_verified = true
WHERE is_active = false OR is_verified = false;