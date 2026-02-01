/*
  # Ajout du statut 'validated' aux factures

  1. Modifications
    - Ajoute le statut 'validated' à la contrainte CHECK de la table invoices
    - Le statut 'validated' représente une facture validée mais pas encore envoyée
  
  2. Notes
    - Le workflow devient : draft → validated → sent → paid/partially_paid/overdue/cancelled
    - 'validated' permet de séparer la validation de l'envoi
*/

-- Drop the existing constraint
ALTER TABLE invoices DROP CONSTRAINT IF EXISTS valid_status;

-- Add the new constraint with 'validated' status
ALTER TABLE invoices ADD CONSTRAINT valid_status 
  CHECK (status IN ('draft', 'validated', 'sent', 'paid', 'partially_paid', 'overdue', 'cancelled'));