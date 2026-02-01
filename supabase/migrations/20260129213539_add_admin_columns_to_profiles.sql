/*
  # Ajout des colonnes is_admin et is_superadmin à profiles

  1. Ajoute les colonnes is_admin et is_superadmin
  2. Initialise les valeurs par défaut
  3. Simplifie les policies RLS pour éviter la récursion

  ## Changements

  - Ajoute `is_admin` (boolean, default false)
  - Ajoute `is_superadmin` (boolean, default false)
*/

-- Ajouter les colonnes si elles n'existent pas déjà
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'is_admin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_admin BOOLEAN DEFAULT false;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'profiles' AND column_name = 'is_superadmin'
  ) THEN
    ALTER TABLE profiles ADD COLUMN is_superadmin BOOLEAN DEFAULT false;
  END IF;
END $$;

-- Supprimer la policy problématique qui cause la récursion
DROP POLICY IF EXISTS "Admins can update company profiles" ON profiles;

-- Ajouter une policy simple pour permettre aux super admins de tout mettre à jour
CREATE POLICY "Super admins can update all profiles in company"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.company_id = profiles.company_id
      AND p.is_superadmin = true
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.company_id = profiles.company_id
      AND p.is_superadmin = true
    )
  );

-- Ajouter une policy pour les admins
CREATE POLICY "Admins can update profiles in company"
  ON profiles
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.company_id = profiles.company_id
      AND (p.is_admin = true OR p.is_superadmin = true)
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles p
      WHERE p.id = auth.uid()
      AND p.company_id = profiles.company_id
      AND (p.is_admin = true OR p.is_superadmin = true)
    )
  );

-- Créer un index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_profiles_admin_flags ON profiles(is_admin, is_superadmin);

COMMENT ON COLUMN profiles.is_admin IS 'Indique si l''utilisateur est administrateur de son entreprise';
COMMENT ON COLUMN profiles.is_superadmin IS 'Indique si l''utilisateur est super administrateur avec tous les pouvoirs';