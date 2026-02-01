/*
  # Changer la devise par défaut des packs de tokens AI en GNF

  1. Modifications
    - Modifier la colonne `currency` dans la table `ai_token_packs` pour avoir GNF comme valeur par défaut au lieu de XOF
    - Mettre à jour tous les packs existants qui sont en XOF pour être en GNF
  
  2. Raison
    - Le Franc Guinéen (GNF) est la devise par défaut de la plateforme
    - Tous les nouveaux packs de tokens AI doivent être créés en GNF par défaut
*/

-- Mettre à jour la valeur par défaut de la colonne currency
ALTER TABLE ai_token_packs 
ALTER COLUMN currency SET DEFAULT 'GNF';

-- Mettre à jour tous les packs existants en XOF vers GNF
UPDATE ai_token_packs
SET currency = 'GNF'
WHERE currency = 'XOF';
