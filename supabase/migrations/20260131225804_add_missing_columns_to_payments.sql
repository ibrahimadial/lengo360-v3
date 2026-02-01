/*
  # Ajouter les colonnes manquantes à la table payments

  1. Problème
    - La table payments a été recréée sans certaines colonnes essentielles
    - La colonne 'currency' est manquante
    - D'autres colonnes de gestion des règlements sont également manquantes

  2. Colonnes ajoutées
    - currency (text) - Devise du règlement
    - account_credited (text) - Compte à créditer
    - payment_number (text) - Numéro de chèque/virement
    - issuer (text) - Émetteur du chèque/virement
    - bank (text) - Banque du chèque
    - verification_code (text) - Code de vérification

  3. Notes
    - Les colonnes sont ajoutées avec IF NOT EXISTS pour éviter les erreurs
    - La devise par défaut est GNF
*/

-- Ajouter la colonne currency si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'currency'
  ) THEN
    ALTER TABLE payments ADD COLUMN currency text NOT NULL DEFAULT 'GNF';
  END IF;
END $$;

-- Ajouter la colonne account_credited si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'account_credited'
  ) THEN
    ALTER TABLE payments ADD COLUMN account_credited text;
  END IF;
END $$;

-- Ajouter la colonne payment_number si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'payment_number'
  ) THEN
    ALTER TABLE payments ADD COLUMN payment_number text;
  END IF;
END $$;

-- Ajouter la colonne issuer si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'issuer'
  ) THEN
    ALTER TABLE payments ADD COLUMN issuer text;
  END IF;
END $$;

-- Ajouter la colonne bank si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'bank'
  ) THEN
    ALTER TABLE payments ADD COLUMN bank text;
  END IF;
END $$;

-- Ajouter la colonne verification_code si elle n'existe pas
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'payments' AND column_name = 'verification_code'
  ) THEN
    ALTER TABLE payments ADD COLUMN verification_code text UNIQUE;
  END IF;
END $$;

-- Créer un index pour verification_code si la colonne existe
CREATE INDEX IF NOT EXISTS idx_payments_verification_code ON payments(verification_code);

-- Créer un commentaire sur la table
COMMENT ON TABLE payments IS 'Table des règlements de factures avec support multi-devises';
COMMENT ON COLUMN payments.currency IS 'Devise du règlement (GNF, EUR, USD, etc.)';
COMMENT ON COLUMN payments.account_credited IS 'Compte bancaire à créditer';
COMMENT ON COLUMN payments.payment_number IS 'Numéro du chèque ou virement';
COMMENT ON COLUMN payments.issuer IS 'Émetteur du chèque ou virement';
COMMENT ON COLUMN payments.bank IS 'Nom de la banque';
COMMENT ON COLUMN payments.verification_code IS 'Code unique de vérification du règlement';
