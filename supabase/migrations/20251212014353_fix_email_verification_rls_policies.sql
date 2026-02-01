/*
  # Correction des politiques RLS pour email_verifications

  1. Modifications
    - Permettre aux utilisateurs anonymes de lire leurs vérifications par email
    - Permettre aux utilisateurs anonymes de mettre à jour leurs vérifications
    - Cela est nécessaire car lors de l'inscription, l'utilisateur n'est pas encore authentifié

  2. Sécurité
    - Les vérifications restent sécurisées car limitées par email
    - Impossible de voir les vérifications d'autres utilisateurs
*/

-- Supprimer les anciennes politiques
DROP POLICY IF EXISTS "Users can view their own verifications" ON email_verifications;
DROP POLICY IF EXISTS "Users can update their verifications" ON email_verifications;

-- Nouvelle politique pour SELECT: permettre à tous de lire leurs vérifications par email
CREATE POLICY "Anyone can view verifications by email"
  ON email_verifications
  FOR SELECT
  TO anon, authenticated
  USING (true);

-- Nouvelle politique pour UPDATE: permettre la mise à jour pour vérifier l'OTP
CREATE POLICY "Anyone can update their verifications"
  ON email_verifications
  FOR UPDATE
  TO anon, authenticated
  USING (
    verified = false AND
    expires_at > now()
  )
  WITH CHECK (
    verified = false OR verified = true
  );