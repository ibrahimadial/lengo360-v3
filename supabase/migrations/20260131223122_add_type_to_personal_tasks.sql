/*
  # Ajouter le type (Note ou Action) aux tâches personnelles

  1. Modifications
    - Ajouter colonne `type` à `personal_tasks`
      - Type: 'note' pour les prises de notes liées au travail
      - Type: 'action' pour les tâches à réaliser, suivies et clôturées
    - Ajouter des champs spécifiques pour les notes:
      - `tags` (text[]) - Tags pour catégoriser les notes
      - `is_archived` (boolean) - Pour archiver les notes
    - Mettre à jour les contraintes existantes

  2. Sécurité
    - Les politiques RLS existantes restent valides
*/

-- Ajouter la colonne type avec une valeur par défaut
ALTER TABLE personal_tasks
ADD COLUMN IF NOT EXISTS type text DEFAULT 'action'
CHECK (type IN ('note', 'action'));

-- Ajouter des champs supplémentaires pour les notes
ALTER TABLE personal_tasks
ADD COLUMN IF NOT EXISTS tags text[] DEFAULT '{}',
ADD COLUMN IF NOT EXISTS is_archived boolean DEFAULT false;

-- Index pour améliorer les performances sur les filtres par type
CREATE INDEX IF NOT EXISTS idx_personal_tasks_type ON personal_tasks(type);
CREATE INDEX IF NOT EXISTS idx_personal_tasks_archived ON personal_tasks(is_archived);

-- Mettre à jour les tâches existantes pour qu'elles soient de type 'action'
UPDATE personal_tasks SET type = 'action' WHERE type IS NULL;

-- Commentaires pour documenter les colonnes
COMMENT ON COLUMN personal_tasks.type IS 'Type: note (prise de notes liées au travail) ou action (tâche à réaliser)';
COMMENT ON COLUMN personal_tasks.tags IS 'Tags pour catégoriser et filtrer les notes';
COMMENT ON COLUMN personal_tasks.is_archived IS 'Indique si la note/action est archivée';
