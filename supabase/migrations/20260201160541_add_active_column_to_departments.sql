/*
  # Ajouter colonne active aux départements

  1. Modifications
    - Ajout d'une colonne `active` à la table `departments` pour activer/désactiver les départements
    - Par défaut, tous les départements existants sont actifs

  2. Notes
    - Les départements désactivés ne seront pas affichés dans les sélections mais restent en base
    - Permet de gérer les départements sans perdre l'historique
*/

-- Ajouter la colonne active
ALTER TABLE departments
ADD COLUMN IF NOT EXISTS active boolean DEFAULT true NOT NULL;

-- Activer tous les départements existants
UPDATE departments
SET active = true
WHERE active IS NULL;
