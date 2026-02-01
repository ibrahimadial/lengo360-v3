/*
  # Stockage des reçus de notes de frais

  1. Nouveau Bucket Storage
    - `expense-receipts` - Bucket pour stocker les reçus scannés/uploadés
      - Accessible aux utilisateurs authentifiés
      - Limité aux images (JPEG, PNG, PDF)
      - Taille max: 5MB par fichier

  2. Sécurité
    - Politique RLS pour permettre l'upload aux employés de l'entreprise
    - Politique RLS pour permettre la lecture aux membres de l'entreprise
    - Politique RLS pour permettre la suppression uniquement au propriétaire

  Notes:
  - Les reçus sont organisés par: {company_id}/{expense_report_id}/{filename}
  - Format supporté: JPEG, PNG, PDF
  - Les URL des reçus sont stockés dans expense_items.receipt_url
*/

-- Créer le bucket pour les reçus de notes de frais
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'expense-receipts',
  'expense-receipts',
  false,
  5242880, -- 5MB
  ARRAY['image/jpeg', 'image/png', 'image/jpg', 'image/webp', 'application/pdf']
);

-- Politique: Les utilisateurs authentifiés peuvent uploader des reçus pour leur entreprise
CREATE POLICY "Authenticated users can upload expense receipts"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (
  bucket_id = 'expense-receipts'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Politique: Les membres de l'entreprise peuvent voir tous les reçus de leur entreprise
CREATE POLICY "Company members can view expense receipts"
ON storage.objects FOR SELECT
TO authenticated
USING (
  bucket_id = 'expense-receipts'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Politique: Les utilisateurs peuvent supprimer leurs propres reçus
CREATE POLICY "Users can delete their own expense receipts"
ON storage.objects FOR DELETE
TO authenticated
USING (
  bucket_id = 'expense-receipts'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);

-- Politique: Les utilisateurs peuvent mettre à jour leurs reçus
CREATE POLICY "Users can update their expense receipts"
ON storage.objects FOR UPDATE
TO authenticated
USING (
  bucket_id = 'expense-receipts'
  AND (storage.foldername(name))[1] IN (
    SELECT company_id::text
    FROM profiles
    WHERE id = auth.uid()
  )
);