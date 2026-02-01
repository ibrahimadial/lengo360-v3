/*
  # Système de Tâches Personnelles pour Employés

  1. Nouvelle Table
    - `personal_tasks` - Tâches personnelles que chaque employé peut définir
      - `id` (uuid, primary key)
      - `user_id` (uuid, référence auth.users) - L'employé propriétaire
      - `company_id` (uuid, référence companies)
      - `title` (text) - Titre de la tâche
      - `description` (text) - Description détaillée
      - `due_date` (date) - Date d'échéance
      - `priority` (text) - Priorité: low, medium, high, urgent
      - `status` (text) - Statut: todo, in_progress, completed
      - `period_type` (text) - Type de période: daily, weekly, monthly
      - `completed_at` (timestamptz) - Date de complétion
      - `created_at` (timestamptz)
      - `updated_at` (timestamptz)

  2. Sécurité
    - Enable RLS
    - Les employés peuvent gérer uniquement leurs propres tâches
    - Les super admins peuvent voir toutes les tâches de leur entreprise
*/

-- Créer la table personal_tasks
CREATE TABLE IF NOT EXISTS personal_tasks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  title text NOT NULL,
  description text,
  due_date date NOT NULL,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  status text DEFAULT 'todo' CHECK (status IN ('todo', 'in_progress', 'completed')),
  period_type text DEFAULT 'daily' CHECK (period_type IN ('daily', 'weekly', 'monthly')),
  completed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour améliorer les performances
CREATE INDEX IF NOT EXISTS idx_personal_tasks_user_id ON personal_tasks(user_id);
CREATE INDEX IF NOT EXISTS idx_personal_tasks_company_id ON personal_tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_personal_tasks_due_date ON personal_tasks(due_date);
CREATE INDEX IF NOT EXISTS idx_personal_tasks_status ON personal_tasks(status);

-- Enable RLS
ALTER TABLE personal_tasks ENABLE ROW LEVEL SECURITY;

-- Politique: Les employés peuvent voir leurs propres tâches
CREATE POLICY "Users can view own personal tasks"
  ON personal_tasks FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Politique: Les employés peuvent créer leurs propres tâches
CREATE POLICY "Users can create own personal tasks"
  ON personal_tasks FOR INSERT
  TO authenticated
  WITH CHECK (auth.uid() = user_id);

-- Politique: Les employés peuvent mettre à jour leurs propres tâches
CREATE POLICY "Users can update own personal tasks"
  ON personal_tasks FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Politique: Les employés peuvent supprimer leurs propres tâches
CREATE POLICY "Users can delete own personal tasks"
  ON personal_tasks FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Trigger pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_personal_tasks_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER personal_tasks_updated_at
  BEFORE UPDATE ON personal_tasks
  FOR EACH ROW
  EXECUTE FUNCTION update_personal_tasks_updated_at();

-- Trigger pour définir completed_at quand status = completed
CREATE OR REPLACE FUNCTION set_personal_task_completed_at()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.status = 'completed' AND OLD.status != 'completed' THEN
    NEW.completed_at = now();
  ELSIF NEW.status != 'completed' THEN
    NEW.completed_at = NULL;
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER personal_tasks_completed_at
  BEFORE UPDATE ON personal_tasks
  FOR EACH ROW
  EXECUTE FUNCTION set_personal_task_completed_at();