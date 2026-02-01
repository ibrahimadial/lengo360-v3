/*
  # Fix Company Assets Public Access

  ## Summary
  Ajoute une politique pour permettre l'accès public en lecture aux fichiers du bucket company-assets.
  Le bucket est marqué comme public mais les politiques RLS bloquaient l'accès anonyme.

  ## Changes
  1. Ajoute une politique SELECT pour permettre l'accès public (anon + authenticated)
  2. Permet l'affichage des logos et cachets sur les documents PDF publics

  ## Security
  - Les fichiers sont uniquement visibles en lecture
  - Les utilisateurs doivent toujours être authentifiés pour upload/update/delete
*/

-- Supprimer l'ancienne politique si elle existe
DROP POLICY IF EXISTS "Public can view company assets" ON storage.objects;

-- Permettre l'accès public en lecture pour tous les fichiers du bucket company-assets
CREATE POLICY "Public can view company assets"
ON storage.objects
FOR SELECT
TO public
USING (bucket_id = 'company-assets');
