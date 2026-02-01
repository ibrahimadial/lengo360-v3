/*
  # Ajout du champ de réduction annuelle

  1. Modifications
    - Ajoute le champ `annual_discount_percent` à la table `subscription_plans`
    - Permet de stocker le pourcentage de réduction appliqué sur l'abonnement annuel
    - Valeur par défaut : 17% (équivalent à environ 2 mois gratuits)
    
  2. Notes
    - Ce champ facilite le calcul automatique du prix annuel dans le portail admin
    - La formule est : prix_annuel = (prix_mensuel × 12) - (prix_mensuel × 12 × discount%)
*/

-- Ajout du champ de réduction annuelle si il n'existe pas déjà
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'subscription_plans' 
    AND column_name = 'annual_discount_percent'
  ) THEN
    ALTER TABLE subscription_plans 
    ADD COLUMN annual_discount_percent numeric(5,2) DEFAULT 17.00 CHECK (annual_discount_percent >= 0 AND annual_discount_percent <= 100);
    
    COMMENT ON COLUMN subscription_plans.annual_discount_percent IS 'Pourcentage de réduction appliqué sur le prix annuel par rapport à 12 fois le prix mensuel';
  END IF;
END $$;