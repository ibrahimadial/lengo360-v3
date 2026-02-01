/*
  # Fix Company Assets Bucket - Set Public

  ## Summary
  Le bucket company-assets était marqué comme private (public = false) au lieu de public.
  Cela empêchait l'affichage des logos et cachets malgré les politiques RLS.

  ## Changes
  1. Met à jour le bucket company-assets pour le marquer comme public
  2. Permet l'accès direct aux URLs publiques sans authentification

  ## Security
  - Les politiques RLS existantes contrôlent toujours qui peut upload/update/delete
  - Seule la lecture publique est permise
*/

-- Mettre à jour le bucket pour le rendre public
UPDATE storage.buckets 
SET public = true 
WHERE id = 'company-assets';
