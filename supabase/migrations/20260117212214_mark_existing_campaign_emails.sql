/*
  # Marquer les emails de campagne existants

  1. Changements
    - Marquer tous les emails existants qui ne sont liés ni à un contact ni à une opportunité comme 'manual'
    - Les futurs emails de campagne seront marqués automatiquement avec 'campaign'
    
  2. Notes
    - Cette migration nettoie les données existantes
    - Les emails sans contact_id ni opportunity_id sont considérés comme manuels
*/

-- Marquer tous les emails existants qui ne sont liés ni à un contact ni à une opportunité comme 'manual'
UPDATE crm_emails
SET source = 'manual'
WHERE source = 'crm'
  AND contact_id IS NULL
  AND opportunity_id IS NULL;