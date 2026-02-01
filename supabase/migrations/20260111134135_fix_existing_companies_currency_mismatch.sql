/*
  # Correction des devises des entreprises existantes

  ## Changements

  1. Met à jour la devise de toutes les entreprises existantes en fonction de leur pays
  2. Récupère la devise correcte depuis la table `active_countries`
  3. Ne modifie que les entreprises où le pays et la devise ne correspondent pas

  ## Important

  Cette migration corrige les incohérences existantes :
  - Les entreprises marocaines auront MAD au lieu de GNF
  - Les entreprises guinéennes conserveront GNF
  - Les entreprises sénégalaises auront XOF
  - etc.
*/

-- Mettre à jour les devises des entreprises en fonction du pays
UPDATE companies c
SET 
  currency = ac.currency,
  updated_at = NOW()
FROM active_countries ac
WHERE 
  c.country = ac.name 
  AND c.currency != ac.currency
  AND ac.is_active = true;

-- Afficher un résumé des modifications
DO $$
DECLARE
  v_updated_count INTEGER;
BEGIN
  GET DIAGNOSTICS v_updated_count = ROW_COUNT;
  RAISE NOTICE 'Nombre d''entreprises mises à jour: %', v_updated_count;
END $$;