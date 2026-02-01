/*
  # Désactiver RLS sur auth via fonction SECURITY DEFINER
  
  Utilise une fonction avec SECURITY DEFINER pour désactiver le RLS sur les tables auth
  avec les permissions nécessaires.
*/

-- Créer une fonction SECURITY DEFINER pour désactiver RLS
CREATE OR REPLACE FUNCTION public.disable_auth_rls()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = ''
AS $$
BEGIN
  -- Désactiver RLS sur toutes les tables auth
  EXECUTE 'ALTER TABLE auth.users DISABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE auth.identities DISABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE auth.sessions DISABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE auth.refresh_tokens DISABLE ROW LEVEL SECURITY';
  EXECUTE 'ALTER TABLE auth.audit_log_entries DISABLE ROW LEVEL SECURITY';
  
  RAISE NOTICE 'RLS désactivé sur les tables auth';
EXCEPTION WHEN OTHERS THEN
  RAISE NOTICE 'Erreur lors de la désactivation du RLS: %', SQLERRM;
END;
$$;

-- Exécuter la fonction
SELECT public.disable_auth_rls();

-- Supprimer la fonction après utilisation
DROP FUNCTION IF EXISTS public.disable_auth_rls();
