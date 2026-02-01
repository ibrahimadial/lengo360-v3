/*
  # Ajouter code de vérification aux paiements

  1. Modifications
    - Ajout de la colonne `verification_code` à la table `payments`
    - Code unique de 16 caractères alphanumériques
    - Index unique sur cette colonne pour la recherche rapide
    - Fonction pour générer automatiquement le code lors de l'insertion

  2. Sécurité
    - Le code de vérification permet d'authentifier les reçus
    - Utilisé pour prévenir la fraude et valider l'authenticité des documents
*/

-- Ajouter la colonne verification_code
ALTER TABLE payments 
ADD COLUMN IF NOT EXISTS verification_code text UNIQUE;

-- Créer un index sur verification_code pour les recherches rapides
CREATE INDEX IF NOT EXISTS idx_payments_verification_code 
ON payments(verification_code);

-- Fonction pour générer un code de vérification unique
CREATE OR REPLACE FUNCTION generate_verification_code()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..16 LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;

-- Trigger pour générer automatiquement un code de vérification
CREATE OR REPLACE FUNCTION set_payment_verification_code()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  IF NEW.verification_code IS NULL THEN
    NEW.verification_code := generate_verification_code();
    
    -- S'assurer que le code est unique
    WHILE EXISTS (SELECT 1 FROM payments WHERE verification_code = NEW.verification_code) LOOP
      NEW.verification_code := generate_verification_code();
    END LOOP;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger
DROP TRIGGER IF EXISTS trigger_set_payment_verification_code ON payments;
CREATE TRIGGER trigger_set_payment_verification_code
  BEFORE INSERT ON payments
  FOR EACH ROW
  EXECUTE FUNCTION set_payment_verification_code();

-- Générer des codes pour les paiements existants
UPDATE payments
SET verification_code = generate_verification_code()
WHERE verification_code IS NULL;