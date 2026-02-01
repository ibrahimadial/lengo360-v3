/*
  # Correction de la contrainte UNIQUE sur email_verifications
  
  1. Modifications
    - Retirer la contrainte UNIQUE sur la colonne email
    - Cela permet d'avoir plusieurs OTP pour le même email (historique)
    - La fonction edge se chargera de nettoyer les anciens codes
  
  2. Sécurité
    - Les codes expirés sont automatiquement invalides
    - Un seul code actif par email à la fois (géré par la fonction)
*/

-- Retirer la contrainte UNIQUE sur email
ALTER TABLE email_verifications 
DROP CONSTRAINT IF EXISTS email_verifications_email_key;

-- Ajouter un index pour améliorer les performances des recherches par email
CREATE INDEX IF NOT EXISTS idx_email_verifications_email 
ON email_verifications(email);

-- Ajouter un index composite pour les recherches fréquentes
CREATE INDEX IF NOT EXISTS idx_email_verifications_email_verified_expires 
ON email_verifications(email, verified, expires_at);
