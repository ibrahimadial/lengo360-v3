/*
  # Ajout des colonnes manquantes dans invoice_items
  
  1. Modifications
    - Ajouter la colonne `item_type` (product ou service)
    - Ajouter la colonne `name` pour le nom de l'item
    - Ajouter la colonne `discount_rate` pour le taux de remise
    - Ajouter la colonne `order_index` pour l'ordre d'affichage
    - Ajouter la colonne `total` pour le total calculé
    - Ajouter la colonne `updated_at` pour la date de mise à jour
    
  2. Impact
    - Permettre au formulaire de facture d'afficher et modifier correctement les items
    - Compatibilité avec le code existant
*/

-- Ajouter les colonnes manquantes
ALTER TABLE invoice_items
ADD COLUMN IF NOT EXISTS item_type text DEFAULT 'product' CHECK (item_type IN ('product', 'service')),
ADD COLUMN IF NOT EXISTS name text,
ADD COLUMN IF NOT EXISTS discount_rate numeric(5,2) DEFAULT 0,
ADD COLUMN IF NOT EXISTS order_index integer DEFAULT 0,
ADD COLUMN IF NOT EXISTS total numeric(15,2),
ADD COLUMN IF NOT EXISTS updated_at timestamptz DEFAULT now();

-- Mettre à jour les valeurs existantes
UPDATE invoice_items
SET 
  name = COALESCE(name, description),
  total = COALESCE(total, amount)
WHERE name IS NULL OR total IS NULL;

-- Créer un index sur order_index pour les tris
CREATE INDEX IF NOT EXISTS idx_invoice_items_order ON invoice_items(invoice_id, order_index);
