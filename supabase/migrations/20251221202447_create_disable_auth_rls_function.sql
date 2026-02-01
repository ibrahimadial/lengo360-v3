/*
  # Créer une fonction pour désactiver le RLS sur les tables auth

  Cette fonction a les permissions nécessaires pour modifier les tables système.
*/

-- Créer une fonction qui désactive le RLS sur toutes les tables auth
CREATE OR REPLACE FUNCTION public.disable_auth_rls()
RETURNS text
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = auth, pg_catalog
AS $$
DECLARE
  v_result text := '';
BEGIN
  -- Désactiver le RLS sur les principales tables auth
  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.users DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'users: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'users: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.identities DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'identities: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'identities: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.sessions DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'sessions: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'sessions: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.refresh_tokens DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'refresh_tokens: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'refresh_tokens: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.audit_log_entries DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'audit_log_entries: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'audit_log_entries: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.mfa_factors DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'mfa_factors: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'mfa_factors: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.mfa_challenges DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'mfa_challenges: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'mfa_challenges: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.mfa_amr_claims DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'mfa_amr_claims: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'mfa_amr_claims: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.sso_providers DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'sso_providers: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'sso_providers: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.sso_domains DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'sso_domains: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'sso_domains: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.saml_providers DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'saml_providers: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'saml_providers: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.saml_relay_states DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'saml_relay_states: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'saml_relay_states: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.flow_state DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'flow_state: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'flow_state: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.one_time_tokens DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'one_time_tokens: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'one_time_tokens: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.instances DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'instances: disabled, ';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'instances: ' || SQLERRM || ', ';
  END;

  BEGIN
    EXECUTE 'ALTER TABLE IF EXISTS auth.schema_migrations DISABLE ROW LEVEL SECURITY';
    v_result := v_result || 'schema_migrations: disabled';
  EXCEPTION WHEN OTHERS THEN
    v_result := v_result || 'schema_migrations: ' || SQLERRM;
  END;

  RETURN v_result;
END;
$$;

-- Donner les permissions au service_role
GRANT EXECUTE ON FUNCTION public.disable_auth_rls() TO service_role;
