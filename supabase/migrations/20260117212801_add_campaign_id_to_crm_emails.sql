/*
  # Ajouter campaign_id à crm_emails

  1. Changements
    - Ajoute une colonne campaign_id à crm_emails pour lier les emails aux campagnes
    - Permet de filtrer plus précisément les emails de campagne
    
  2. Sécurité
    - Ajoute une contrainte de clé étrangère vers promotion_campaigns
*/

-- Ajouter campaign_id à crm_emails
ALTER TABLE crm_emails 
ADD COLUMN IF NOT EXISTS campaign_id uuid REFERENCES promotion_campaigns(id) ON DELETE SET NULL;

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_crm_emails_campaign_id ON crm_emails(campaign_id);