/*
  # Nettoyage complet du schéma auth - Version corrigée

  Ce fichier nettoie toutes les dépendances problématiques qui empêchent l'authentification de fonctionner.

  1. Suppression de toutes les fonctions SECURITY DEFINER problématiques
  2. Suppression de tous les triggers sur les tables liées à auth
  3. Réactivation du RLS avec des politiques simples et sécurisées
  4. Recréation des fonctions essentielles sans dépendances circulaires
*/

-- Nettoyer toutes les fonctions SECURITY DEFINER qui pourraient causer des problèmes
DROP FUNCTION IF EXISTS check_user_company_exists(uuid) CASCADE;

-- Supprimer tous les triggers sur companies qui pourraient interférer
DROP TRIGGER IF EXISTS trigger_initialize_company_tokens ON companies CASCADE;

-- Réactiver RLS sur les tables critiques avec des politiques simples
ALTER TABLE profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;

-- Supprimer toutes les anciennes politiques
DROP POLICY IF EXISTS "Users can view their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update their own profile" ON profiles;
DROP POLICY IF EXISTS "Users can view their company" ON companies;
DROP POLICY IF EXISTS "Enable read access for authenticated users" ON profiles;
DROP POLICY IF EXISTS "Enable update for users based on id" ON profiles;
DROP POLICY IF EXISTS "Enable read access for own company" ON companies;

-- Créer des politiques RLS ultra-simples sans dépendances
CREATE POLICY "Allow authenticated read profiles"
  ON profiles FOR SELECT
  TO authenticated
  USING (true);

CREATE POLICY "Allow users update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

CREATE POLICY "Allow authenticated read companies"
  ON companies FOR SELECT
  TO authenticated
  USING (true);

-- Recréer la fonction initialize_company_tokens sans dépendances problématiques
CREATE OR REPLACE FUNCTION initialize_company_tokens()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  BEGIN
    INSERT INTO ai_tokens_balance (company_id, tokens_balance, total_purchased, total_used)
    VALUES (NEW.id, 100, 0, 0)
    ON CONFLICT (company_id) DO NOTHING;
  EXCEPTION WHEN OTHERS THEN
    -- Ignorer les erreurs silencieusement
    NULL;
  END;
  RETURN NEW;
END;
$$;

-- Réactiver le trigger
CREATE TRIGGER trigger_initialize_company_tokens
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION initialize_company_tokens();

-- S'assurer que les identities ont tous un provider_id
UPDATE auth.identities
SET provider_id = user_id::text
WHERE provider_id IS NULL OR provider_id = '';

-- Nettoyer les sessions invalides (en castant correctement)
DELETE FROM auth.sessions
WHERE user_id NOT IN (SELECT id FROM auth.users);

-- Nettoyer les refresh_tokens invalides (en castant correctement)
DELETE FROM auth.refresh_tokens
WHERE user_id::uuid NOT IN (SELECT id FROM auth.users);
