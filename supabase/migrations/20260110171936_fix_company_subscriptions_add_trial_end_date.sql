/*
  # Ajouter la colonne trial_end_date à company_subscriptions

  La fonction initialize_trial_subscription utilise trial_end_date mais cette colonne n'existe pas.
  
  ## Changements
  
  - Ajoute la colonne trial_end_date à company_subscriptions si elle n'existe pas
*/

-- Ajouter la colonne trial_end_date si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_subscriptions' AND column_name = 'trial_end_date'
  ) THEN
    ALTER TABLE company_subscriptions 
    ADD COLUMN trial_end_date date;
  END IF;
END $$;
