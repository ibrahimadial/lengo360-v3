/*
  # Créer des comptes auth.users pour les admins du portail

  1. Modifications
    - Crée des comptes auth.users pour chaque admin dans platform_admin_credentials
    - Lie les IDs pour que le 2FA fonctionne correctement
  
  2. Sécurité
    - Utilise les emails du portail pour les comptes auth
    - Conserve les mots de passe hashés existants
*/

-- Fonction pour créer un compte auth.users pour un admin du portail
CREATE OR REPLACE FUNCTION create_auth_user_for_portal_admin(
  admin_id uuid,
  admin_email text,
  admin_password_hash text
) RETURNS uuid AS $$
DECLARE
  new_user_id uuid;
BEGIN
  -- Insérer dans auth.users avec le même ID que platform_admin_credentials
  INSERT INTO auth.users (
    id,
    instance_id,
    email,
    encrypted_password,
    email_confirmed_at,
    created_at,
    updated_at,
    raw_app_meta_data,
    raw_user_meta_data,
    aud,
    role
  ) VALUES (
    admin_id,
    '00000000-0000-0000-0000-000000000000',
    admin_email,
    admin_password_hash,
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"],"is_portal_admin":true}'::jsonb,
    '{}'::jsonb,
    'authenticated',
    'authenticated'
  )
  ON CONFLICT (id) DO UPDATE SET
    email = EXCLUDED.email,
    encrypted_password = EXCLUDED.encrypted_password,
    updated_at = now();

  RETURN admin_id;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer les comptes auth pour les admins existants
DO $$
DECLARE
  admin_record RECORD;
BEGIN
  FOR admin_record IN 
    SELECT id, email, password_hash 
    FROM platform_admin_credentials 
    WHERE is_active = true
  LOOP
    PERFORM create_auth_user_for_portal_admin(
      admin_record.id,
      admin_record.email,
      admin_record.password_hash
    );
  END LOOP;
END $$;
