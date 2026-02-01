/*
  # Ajouter la colonne billing_cycle à company_subscriptions

  La fonction initialize_trial_subscription utilise billing_cycle mais cette colonne n'existe pas.
  
  ## Changements
  
  - Ajoute la colonne billing_cycle à company_subscriptions si elle n'existe pas
*/

-- Ajouter la colonne billing_cycle si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'company_subscriptions' AND column_name = 'billing_cycle'
  ) THEN
    ALTER TABLE company_subscriptions 
    ADD COLUMN billing_cycle text DEFAULT 'monthly' CHECK (billing_cycle IN ('monthly', 'yearly'));
  END IF;
END $$;
