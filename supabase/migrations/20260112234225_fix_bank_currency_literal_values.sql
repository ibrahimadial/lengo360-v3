/*
  # Correction des valeurs littérales de devise dans les banques

  1. Corrections
    - Remplace toutes les valeurs "{currency}" par NULL dans la colonne currency de la table banks
    - Met à jour les valeurs NULL avec la devise de l'entreprise correspondante
  
  2. Notes
    - Cette migration corrige un bug où la chaîne littérale "{currency}" a pu être stockée au lieu de la vraie devise
*/

-- Remplacer les valeurs littérales {currency} par NULL
UPDATE banks
SET currency = NULL
WHERE currency = '{currency}';

-- Mettre à jour les valeurs NULL avec la devise de l'entreprise
UPDATE banks b
SET currency = c.currency
FROM companies c
WHERE b.company_id = c.id
  AND b.currency IS NULL
  AND c.currency IS NOT NULL;

-- Définir une devise par défaut (GNF) pour les cas où l'entreprise n'a pas de devise
UPDATE banks
SET currency = 'GNF'
WHERE currency IS NULL;