/*
  # Synchroniser les numéros de téléphone de auth.users vers profiles

  1. Objectif
    - Copier les numéros de téléphone stockés dans auth.users.raw_user_meta_data vers profiles.phone
    - Créer un trigger pour synchroniser automatiquement les futurs utilisateurs

  2. Changements
    - Mise à jour des profils existants avec les téléphones de auth.users
    - Création d'une fonction trigger pour synchroniser automatiquement
    - Ajout d'un trigger sur auth.users pour mise à jour automatique

  3. Sécurité
    - Utilise SECURITY DEFINER pour accéder à auth.users
*/

-- Fonction pour synchroniser le téléphone de auth.users vers profiles
CREATE OR REPLACE FUNCTION sync_phone_to_profile()
RETURNS trigger
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  phone_number text;
BEGIN
  -- Extraire le téléphone de raw_user_meta_data
  phone_number := NEW.raw_user_meta_data->>'phone';
  
  -- Mettre à jour le profil si un téléphone existe
  IF phone_number IS NOT NULL AND phone_number != '' THEN
    UPDATE profiles 
    SET phone = phone_number,
        updated_at = now()
    WHERE id = NEW.id;
  END IF;
  
  RETURN NEW;
END;
$$;

-- Créer le trigger sur auth.users (INSERT et UPDATE)
DROP TRIGGER IF EXISTS sync_phone_on_user_change ON auth.users;
CREATE TRIGGER sync_phone_on_user_change
  AFTER INSERT OR UPDATE OF raw_user_meta_data ON auth.users
  FOR EACH ROW
  EXECUTE FUNCTION sync_phone_to_profile();

-- Synchroniser les numéros de téléphone existants
UPDATE profiles p
SET phone = (au.raw_user_meta_data->>'phone'),
    updated_at = now()
FROM auth.users au
WHERE p.id = au.id
  AND au.raw_user_meta_data->>'phone' IS NOT NULL
  AND au.raw_user_meta_data->>'phone' != ''
  AND (p.phone IS NULL OR p.phone = '');
