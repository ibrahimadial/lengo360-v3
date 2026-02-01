/*
  # Créer une fonction RPC pour l'authentification qui bypass le RLS

  Cette fonction utilise SECURITY DEFINER pour accéder à auth.users
  même si le RLS est activé.
*/

-- Créer une fonction qui vérifie les credentials et retourne les infos user
CREATE OR REPLACE FUNCTION public.verify_user_credentials(
  p_email text,
  p_password text
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth, extensions
AS $$
DECLARE
  v_user_id uuid;
  v_encrypted_password text;
  v_email text;
  v_password_match boolean;
  v_result json;
BEGIN
  -- Récupérer l'utilisateur depuis auth.users (bypass RLS avec SECURITY DEFINER)
  SELECT 
    id,
    email,
    encrypted_password
  INTO 
    v_user_id,
    v_email,
    v_encrypted_password
  FROM auth.users
  WHERE 
    email = p_email
    AND deleted_at IS NULL
    AND (banned_until IS NULL OR banned_until < now())
  LIMIT 1;

  -- Si l'utilisateur n'existe pas
  IF v_user_id IS NULL THEN
    RETURN json_build_object(
      'success', false,
      'error', 'User not found'
    );
  END IF;

  -- Vérifier le mot de passe avec crypt
  v_password_match := (v_encrypted_password = crypt(p_password, v_encrypted_password));

  IF NOT v_password_match THEN
    RETURN json_build_object(
      'success', false,
      'error', 'Invalid password'
    );
  END IF;

  -- Retourner les informations de l'utilisateur
  RETURN json_build_object(
    'success', true,
    'user_id', v_user_id,
    'email', v_email
  );

EXCEPTION
  WHEN OTHERS THEN
    RETURN json_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;

-- Donner les permissions
GRANT EXECUTE ON FUNCTION public.verify_user_credentials(text, text) TO anon;
GRANT EXECUTE ON FUNCTION public.verify_user_credentials(text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION public.verify_user_credentials(text, text) TO service_role;
