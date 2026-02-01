/*
  # Initialisation des flags is_admin et is_superadmin pour les utilisateurs existants

  1. Met à jour tous les utilisateurs existants avec des valeurs par défaut
  2. Assure que toutes les valeurs NULL sont remplacées par false

  ## Changements

  - Met is_admin à false pour tous les utilisateurs où la valeur est NULL
  - Met is_superadmin à false pour tous les utilisateurs où la valeur est NULL
*/

-- Mettre à jour les utilisateurs existants avec des valeurs par défaut
UPDATE profiles
SET 
  is_admin = COALESCE(is_admin, false),
  is_superadmin = COALESCE(is_superadmin, false)
WHERE is_admin IS NULL OR is_superadmin IS NULL;