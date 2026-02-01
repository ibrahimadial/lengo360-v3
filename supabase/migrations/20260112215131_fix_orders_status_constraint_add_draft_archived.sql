/*
  # Correction de la contrainte status dans orders

  1. Modification
    - Supprimer l'ancienne contrainte status_check
    - Créer une nouvelle contrainte incluant 'draft' et 'archived'

  2. Statuts acceptés
    - draft: Brouillon
    - pending: En attente
    - confirmed: Confirmée
    - processing: En traitement
    - shipped: Expédiée
    - delivered: Livrée
    - cancelled: Annulée
    - archived: Archivée
*/

-- Supprimer l'ancienne contrainte
ALTER TABLE orders DROP CONSTRAINT IF EXISTS orders_status_check;

-- Créer la nouvelle contrainte avec tous les statuts nécessaires
ALTER TABLE orders
  ADD CONSTRAINT orders_status_check
  CHECK (status IN ('draft', 'pending', 'confirmed', 'processing', 'shipped', 'delivered', 'cancelled', 'archived'));

-- Mettre à jour la valeur par défaut si nécessaire
ALTER TABLE orders 
  ALTER COLUMN status SET DEFAULT 'draft';
