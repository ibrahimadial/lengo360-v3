/*
  # Système de notifications pour l'application

  1. Nouvelle Table
    - `notifications`
      - `id` (uuid, primary key)
      - `company_id` (uuid, référence vers companies)
      - `user_id` (uuid, référence vers profiles)
      - `title` (text, titre de la notification)
      - `message` (text, contenu de la notification)
      - `type` (text: info, success, warning, error)
      - `link` (text, lien optionnel)
      - `is_read` (boolean, lu ou non)
      - `read_at` (timestamptz, date de lecture)
      - `metadata` (jsonb, données supplémentaires)
      - `created_at` (timestamptz)

  2. Sécurité
    - Enable RLS on `notifications` table
    - Les utilisateurs peuvent voir leurs propres notifications
    - Les utilisateurs peuvent marquer leurs notifications comme lues
    - Les utilisateurs peuvent supprimer leurs notifications

  3. Realtime
    - Enable realtime for instant notification delivery
*/

-- Create notifications table
CREATE TABLE IF NOT EXISTS notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  user_id uuid NOT NULL REFERENCES profiles(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('info', 'success', 'warning', 'error')),
  link text,
  is_read boolean DEFAULT false,
  read_at timestamptz,
  metadata jsonb DEFAULT '{}'::jsonb,
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_notifications_user_id ON notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_notifications_company_id ON notifications(company_id);
CREATE INDEX IF NOT EXISTS idx_notifications_is_read ON notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_notifications_created_at ON notifications(created_at DESC);

-- RLS Policies
CREATE POLICY "Users can view their own notifications"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "Users can update their own notifications"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

CREATE POLICY "Users can delete their own notifications"
  ON notifications FOR DELETE
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "System can insert notifications"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;