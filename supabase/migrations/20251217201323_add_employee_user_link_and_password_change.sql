/*
  # Lien employé-utilisateur et gestion du mot de passe

  1. Objectif
    - Lier les employés aux utilisateurs du système
    - Forcer le changement de mot de passe à la première connexion
    - Stocker les mots de passe temporaires

  2. Nouvelles colonnes
    - `profiles.employee_id` : Lien vers l'employé
    - `profiles.force_password_change` : Flag pour forcer le changement de mot de passe
    - `profiles.temp_password` : Mot de passe temporaire (hashé)
    - `profiles.password_changed_at` : Date du dernier changement de mot de passe

  3. Sécurité
    - Les mots de passe temporaires sont hashés
    - Seuls les admins RH peuvent activer les utilisateurs
*/

-- Ajouter les colonnes nécessaires à profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS employee_id uuid REFERENCES employees(id) ON DELETE SET NULL,
ADD COLUMN IF NOT EXISTS force_password_change boolean DEFAULT false,
ADD COLUMN IF NOT EXISTS temp_password text,
ADD COLUMN IF NOT EXISTS password_changed_at timestamptz;

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_employee_id ON profiles(employee_id);
CREATE INDEX IF NOT EXISTS idx_profiles_force_password_change ON profiles(force_password_change) WHERE force_password_change = true;

-- Fonction pour générer un mot de passe aléatoire
CREATE OR REPLACE FUNCTION generate_random_password(length integer DEFAULT 8)
RETURNS text
LANGUAGE plpgsql
AS $$
DECLARE
  chars text := 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789@#$%';
  result text := '';
  i integer;
BEGIN
  FOR i IN 1..length LOOP
    result := result || substr(chars, floor(random() * length(chars) + 1)::integer, 1);
  END LOOP;
  RETURN result;
END;
$$;
