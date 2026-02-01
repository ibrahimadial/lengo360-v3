/*
  # Ajout de la limite d'employés RH aux plans d'abonnement

  1. Nouvelle colonne
    - `max_employees` (integer) - Nombre maximum d'employés RH

  2. Modifications
    - Ajout de cette colonne à la table `subscription_plans`
    - Valeurs par défaut définies selon le type de plan
*/

-- Ajout de la colonne max_employees
ALTER TABLE subscription_plans 
ADD COLUMN IF NOT EXISTS max_employees integer DEFAULT 50;

-- Mise à jour des plans existants avec des valeurs appropriées
UPDATE subscription_plans SET 
  max_employees = CASE 
    WHEN name ILIKE '%gratuit%' OR name ILIKE '%free%' THEN 5
    WHEN name ILIKE '%starter%' THEN 20
    WHEN name ILIKE '%premium%' OR name ILIKE '%pro%' THEN 100
    WHEN name ILIKE '%enterprise%' THEN 999999
    ELSE 50
  END
WHERE max_employees IS NULL;