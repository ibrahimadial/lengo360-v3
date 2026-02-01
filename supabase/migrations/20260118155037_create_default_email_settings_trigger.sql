/*
  # Créer automatiquement les paramètres email pour les nouvelles entreprises
  
  1. Trigger
    - Créer un trigger qui ajoute automatiquement les email_settings avec Elastic Email de la plateforme
    - Utiliser les paramètres de l'entreprise (nom, email) comme expéditeur par défaut
    - Activer use_lengo360_elastic par défaut (service gratuit)
  
  2. Migration des entreprises existantes
    - Créer les email_settings pour toutes les entreprises qui n'en ont pas
*/

-- Fonction pour créer les email_settings par défaut
CREATE OR REPLACE FUNCTION create_default_email_settings()
RETURNS TRIGGER AS $$
BEGIN
  -- Créer les email_settings avec Elastic Email de la plateforme activé par défaut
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
  VALUES (
    NEW.id,
    'elastic_email',
    COALESCE(NEW.email, ''),
    COALESCE(NEW.name, 'Mon Entreprise'),
    COALESCE(NEW.email, ''),
    true,  -- Utiliser le service Elastic Email gratuit de Lengo360
    true,
    true
  )
  ON CONFLICT (company_id) DO NOTHING;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_create_default_email_settings ON companies;
CREATE TRIGGER trigger_create_default_email_settings
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION create_default_email_settings();

-- Migrer les entreprises existantes qui n'ont pas d'email_settings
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
  COALESCE(c.email, ''),
  COALESCE(c.name, 'Mon Entreprise'),
  COALESCE(c.email, ''),
  true,
  true,
  true
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM email_settings es WHERE es.company_id = c.id
);
