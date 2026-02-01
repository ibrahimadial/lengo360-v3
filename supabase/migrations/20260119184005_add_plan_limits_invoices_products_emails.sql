/*
  # Ajout de limites supplémentaires aux plans d'abonnement

  1. Nouvelles colonnes
    - `max_invoices_per_month` (integer) - Nombre maximum de factures par mois
    - `max_products_services` (integer) - Nombre maximum de produits/services
    - `max_emails` (integer) - Nombre maximum d'emails (emailing)

  2. Modifications
    - Ajout de ces colonnes à la table `subscription_plans`
    - Valeurs par défaut définies pour compatibilité
*/

-- Ajout des nouvelles colonnes de limites
ALTER TABLE subscription_plans 
ADD COLUMN IF NOT EXISTS max_invoices_per_month integer DEFAULT 100,
ADD COLUMN IF NOT EXISTS max_products_services integer DEFAULT 500,
ADD COLUMN IF NOT EXISTS max_emails integer DEFAULT 1000;

-- Mise à jour des plans existants avec des valeurs par défaut
UPDATE subscription_plans SET 
  max_invoices_per_month = CASE 
    WHEN name ILIKE '%gratuit%' OR name ILIKE '%free%' THEN 10
    WHEN name ILIKE '%starter%' THEN 50
    WHEN name ILIKE '%premium%' OR name ILIKE '%pro%' THEN 200
    WHEN name ILIKE '%enterprise%' THEN 999999
    ELSE 100
  END,
  max_products_services = CASE 
    WHEN name ILIKE '%gratuit%' OR name ILIKE '%free%' THEN 50
    WHEN name ILIKE '%starter%' THEN 200
    WHEN name ILIKE '%premium%' OR name ILIKE '%pro%' THEN 1000
    WHEN name ILIKE '%enterprise%' THEN 999999
    ELSE 500
  END,
  max_emails = CASE 
    WHEN name ILIKE '%gratuit%' OR name ILIKE '%free%' THEN 100
    WHEN name ILIKE '%starter%' THEN 500
    WHEN name ILIKE '%premium%' OR name ILIKE '%pro%' THEN 5000
    WHEN name ILIKE '%enterprise%' THEN 999999
    ELSE 1000
  END
WHERE max_invoices_per_month IS NULL 
   OR max_products_services IS NULL 
   OR max_emails IS NULL;