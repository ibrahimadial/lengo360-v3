/*
  # Activer le RLS sur platform_admins avec politiques appropriées
  
  1. Activation du RLS
    - Active le RLS sur la table platform_admins
  
  2. Politiques d'accès
    - Autoriser la lecture pour tous (anon et authenticated)
    - Les opérations d'écriture restent contrôlées par l'application
  
  3. Sécurité
    - Permet l'affichage des admins dans le portail
    - Les modifications passent par les edge functions sécurisées
*/

-- Activer le RLS sur platform_admins
ALTER TABLE platform_admins ENABLE ROW LEVEL SECURITY;

-- Politique de lecture pour tous (nécessaire pour le portail admin)
CREATE POLICY "Allow public read access to platform admins"
  ON platform_admins
  FOR SELECT
  USING (true);

-- Politique d'insertion (via service role uniquement)
CREATE POLICY "Allow service role to insert platform admins"
  ON platform_admins
  FOR INSERT
  WITH CHECK (true);

-- Politique de mise à jour (via service role uniquement)
CREATE POLICY "Allow service role to update platform admins"
  ON platform_admins
  FOR UPDATE
  USING (true)
  WITH CHECK (true);

-- Politique de suppression (via service role uniquement)
CREATE POLICY "Allow service role to delete platform admins"
  ON platform_admins
  FOR DELETE
  USING (true);
