/*
  # Créer une fonction pour désactiver le RLS sur auth

  Crée une fonction RPC que l'Edge Function peut appeler pour désactiver le RLS.
*/

CREATE OR REPLACE FUNCTION public.admin_disable_auth_rls()
RETURNS boolean
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_result boolean := false;
BEGIN
  -- Tenter de désactiver le RLS sur auth.users
  BEGIN
    EXECUTE 'ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY';
    EXECUTE 'ALTER TABLE auth.identities DISABLE ROW LEVEL SECURITY';
    EXECUTE 'ALTER TABLE auth.sessions DISABLE ROW LEVEL SECURITY';
    EXECUTE 'ALTER TABLE auth.refresh_tokens DISABLE ROW LEVEL SECURITY';
    v_result := true;
    RAISE NOTICE 'RLS désactivé sur les tables auth';
  EXCEPTION WHEN OTHERS THEN
    RAISE NOTICE 'Erreur lors de la désactivation du RLS: %', SQLERRM;
    v_result := false;
  END;
  
  RETURN v_result;
END;
$$;

-- Donner les permissions nécessaires
GRANT EXECUTE ON FUNCTION public.admin_disable_auth_rls() TO service_role;
GRANT EXECUTE ON FUNCTION public.admin_disable_auth_rls() TO postgres;

-- Exécuter la fonction immédiatement
SELECT public.admin_disable_auth_rls();
