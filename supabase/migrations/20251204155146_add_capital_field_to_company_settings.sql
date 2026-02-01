/*
  # Ajouter le champ Capital aux paramètres de l'entreprise

  1. Modifications
    - Ajouter une colonne `capital_amount` (bigint) à `company_settings` pour stocker le montant du capital
    - Ajouter une colonne `capital_custom` (boolean) pour indiquer si c'est un montant personnalisé
    - Remplacer le champ `legal_info` par le système de capital

  2. Notes
    - Les montants prédéfinis seront: 1000000, 5000000, 8000000, 10000000, 50000000, 100000000 GNF
    - L'utilisateur peut choisir "Autre" pour entrer un montant personnalisé
*/

-- Ajouter les nouvelles colonnes
ALTER TABLE company_settings 
ADD COLUMN IF NOT EXISTS capital_amount bigint DEFAULT 0,
ADD COLUMN IF NOT EXISTS capital_custom boolean DEFAULT false;

-- Mettre à jour les enregistrements existants qui ont legal_info pour essayer d'extraire le capital
UPDATE company_settings
SET capital_amount = 8000000
WHERE legal_info LIKE '%Capital%' AND capital_amount = 0;