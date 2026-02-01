/*
  # Ajouter la colonne active à sales_representatives

  1. Modifications
    - Ajouter `active` - Statut actif/inactif du représentant commercial
  
  2. Sécurité
    - La colonne utilise les politiques RLS existantes
*/

-- Ajouter la colonne active
ALTER TABLE sales_representatives 
ADD COLUMN IF NOT EXISTS active BOOLEAN DEFAULT true;

-- Créer un index pour les requêtes filtrées par active
CREATE INDEX IF NOT EXISTS idx_sales_representatives_active ON sales_representatives(active) WHERE active = true;
