/*
  # Correction des valeurs delivery_method existantes dans les commandes

  1. Mise à jour
    - Convertir les anciennes valeurs de delivery_method vers les nouvelles valeurs
    - Mapper les valeurs vers physical/digital/mixed
  
  2. Changements
    - en_ligne -> digital
    - retrait_magasin, livraison_domicile, livraison_express, coursier -> physical
*/

-- Mettre à jour toutes les anciennes valeurs vers les nouvelles
UPDATE orders 
SET delivery_method = CASE 
  WHEN delivery_method = 'en_ligne' THEN 'digital'
  WHEN delivery_method IN ('retrait_magasin', 'livraison_domicile', 'livraison_express', 'coursier') THEN 'physical'
  WHEN delivery_method NOT IN ('physical', 'digital', 'mixed') THEN 'physical'
  ELSE delivery_method
END
WHERE delivery_method IS NOT NULL;