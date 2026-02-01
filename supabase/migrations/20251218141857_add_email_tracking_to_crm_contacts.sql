/*
  # Ajouter le suivi des emails aux contacts CRM

  1. Modifications
    - Ajout du champ `email_count` (integer) - Nombre d'emails échangés
    - Ajout du champ `last_contact_date` (timestamptz) - Date du dernier contact
    - Ajout du champ `last_contact_type` (text) - Type du dernier contact (email, call, meeting, etc.)

  2. Triggers
    - Mettre à jour automatiquement ces champs quand un email CRM est créé
*/

-- Ajouter les champs de suivi des emails aux contacts CRM
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'email_count'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN email_count integer DEFAULT 0;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'last_contact_date'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN last_contact_date timestamptz;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'crm_contacts' AND column_name = 'last_contact_type'
  ) THEN
    ALTER TABLE crm_contacts ADD COLUMN last_contact_type text;
  END IF;
END $$;

-- Fonction pour mettre à jour le compteur d'emails d'un contact
CREATE OR REPLACE FUNCTION update_crm_contact_email_stats()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.contact_id IS NOT NULL THEN
    UPDATE crm_contacts
    SET
      email_count = (
        SELECT COUNT(*)
        FROM crm_emails
        WHERE contact_id = NEW.contact_id
      ),
      last_contact_date = NEW.created_at,
      last_contact_type = 'email'
    WHERE id = NEW.contact_id;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger sur crm_emails
DROP TRIGGER IF EXISTS trigger_update_crm_contact_email_stats ON crm_emails;
CREATE TRIGGER trigger_update_crm_contact_email_stats
  AFTER INSERT OR UPDATE ON crm_emails
  FOR EACH ROW
  WHEN (NEW.contact_id IS NOT NULL)
  EXECUTE FUNCTION update_crm_contact_email_stats();

-- Initialiser les compteurs pour les contacts existants
UPDATE crm_contacts
SET email_count = (
  SELECT COUNT(*)
  FROM crm_emails
  WHERE contact_id = crm_contacts.id
),
last_contact_date = (
  SELECT MAX(created_at)
  FROM crm_emails
  WHERE contact_id = crm_contacts.id
),
last_contact_type = CASE
  WHEN (SELECT COUNT(*) FROM crm_emails WHERE contact_id = crm_contacts.id) > 0 THEN 'email'
  ELSE last_contact_type
END
WHERE EXISTS (
  SELECT 1 FROM crm_emails WHERE contact_id = crm_contacts.id
);