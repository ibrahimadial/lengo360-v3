/*
  # Fonction pour trouver l'email associé à un numéro de téléphone
  
  1. Fonction
    - `find_email_by_phone(phone_number text)` - Cherche l'email associé à un numéro dans companies et profiles
    
  2. Logique
    - Cherche d'abord dans companies.phone
    - Si pas trouvé, cherche dans profiles.phone
    - Retourne l'email trouvé ou null
    
  3. Sécurité
    - Fonction accessible publiquement pour permettre la connexion
    - Ne retourne que l'email, pas d'autres données sensibles
*/

-- Fonction pour trouver l'email associé à un numéro de téléphone
CREATE OR REPLACE FUNCTION find_email_by_phone(phone_number text)
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  found_email text;
BEGIN
  -- Chercher d'abord dans companies.phone
  SELECT email INTO found_email
  FROM companies
  WHERE phone = phone_number
  LIMIT 1;
  
  -- Si trouvé dans companies, retourner
  IF found_email IS NOT NULL THEN
    RETURN found_email;
  END IF;
  
  -- Sinon chercher dans profiles.phone
  SELECT email INTO found_email
  FROM profiles
  WHERE phone = phone_number
  LIMIT 1;
  
  -- Retourner l'email trouvé (ou null si pas trouvé)
  RETURN found_email;
END;
$$;

-- Créer un index sur profiles.phone pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_phone ON profiles(phone) WHERE phone IS NOT NULL;

-- Créer un index sur companies.phone pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_companies_phone ON companies(phone) WHERE phone IS NOT NULL;
