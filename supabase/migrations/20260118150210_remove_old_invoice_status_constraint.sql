/*
  # Suppression de l'ancienne contrainte de statut

  1. Modifications
    - Supprime l'ancienne contrainte invoices_status_check qui ne contient pas 'validated'
    - Conserve uniquement la contrainte valid_status qui inclut 'validated'
*/

-- Supprimer l'ancienne contrainte
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS invoices_status_check;