/*
  # Correction de la table email_verifications - Ajout colonne user_id
  
  1. Modifications
    - Ajouter la colonne `user_id` manquante
    - Cette colonne permet de lier la vérification à un utilisateur spécifique
  
  2. Détails
    - `user_id` (uuid, nullable) - Référence à auth.users
    - Ajout d'un index pour améliorer les performances
  
  3. Sécurité
    - La colonne est nullable pour permettre la vérification avant la création du compte
    - Foreign key avec cascade delete pour nettoyer automatiquement
*/

-- Ajouter la colonne user_id si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'email_verifications' AND column_name = 'user_id'
  ) THEN
    ALTER TABLE email_verifications 
    ADD COLUMN user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE;
    
    CREATE INDEX IF NOT EXISTS idx_email_verifications_user_id 
    ON email_verifications(user_id);
  END IF;
END $$;
