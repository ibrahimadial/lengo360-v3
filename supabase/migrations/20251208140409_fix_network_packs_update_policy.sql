/*
  # Correction de la politique UPDATE pour network_packs

  1. Modifications
    - Ajoute WITH CHECK à la politique UPDATE pour network_packs
    - Assure que les mises à jour fonctionnent correctement
*/

-- Supprimer l'ancienne politique UPDATE
DROP POLICY IF EXISTS "Platform admins can update network packs" ON network_packs;

-- Recréer avec USING et WITH CHECK
CREATE POLICY "Platform admins can update network packs"
  ON network_packs FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );