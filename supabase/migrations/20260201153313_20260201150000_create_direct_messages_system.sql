/*
  # Système de messagerie directe entre employés

  1. Nouvelle table
    - `workplace_direct_messages`
      - Messages privés entre deux employés
      - Statut de lecture
      - Support des fichiers joints
      - Horodatage

  2. Sécurité
    - RLS activé
    - Les utilisateurs peuvent lire uniquement leurs propres conversations
    - Les utilisateurs peuvent envoyer des messages aux autres employés de leur entreprise

  3. Index
    - Index sur sender_id et receiver_id pour performance
    - Index sur created_at pour tri chronologique
*/

-- Table des messages directs entre employés
CREATE TABLE IF NOT EXISTS workplace_direct_messages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  sender_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  receiver_id uuid NOT NULL REFERENCES employees(id) ON DELETE CASCADE,
  content text NOT NULL,
  attachment_url text,
  attachment_name text,
  is_read boolean DEFAULT false,
  read_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_direct_messages_sender ON workplace_direct_messages(sender_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_receiver ON workplace_direct_messages(receiver_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_company ON workplace_direct_messages(company_id);
CREATE INDEX IF NOT EXISTS idx_direct_messages_created_at ON workplace_direct_messages(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_direct_messages_conversation ON workplace_direct_messages(sender_id, receiver_id);

-- Activer RLS
ALTER TABLE workplace_direct_messages ENABLE ROW LEVEL SECURITY;

-- Politique : Les employés peuvent voir leurs messages (envoyés ou reçus)
CREATE POLICY "Users can view their own direct messages"
  ON workplace_direct_messages
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.user_id = auth.uid()
      AND (e.id = sender_id OR e.id = receiver_id)
      AND e.company_id = workplace_direct_messages.company_id
    )
  );

-- Politique : Les employés peuvent envoyer des messages
CREATE POLICY "Users can send direct messages"
  ON workplace_direct_messages
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.user_id = auth.uid()
      AND e.id = sender_id
      AND e.company_id = company_id
    )
    AND
    EXISTS (
      SELECT 1 FROM employees e2
      WHERE e2.id = receiver_id
      AND e2.company_id = company_id
    )
  );

-- Politique : Les utilisateurs peuvent marquer leurs messages comme lus
CREATE POLICY "Users can mark received messages as read"
  ON workplace_direct_messages
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.user_id = auth.uid()
      AND e.id = receiver_id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.user_id = auth.uid()
      AND e.id = receiver_id
    )
  );

-- Politique : Les utilisateurs peuvent supprimer leurs messages envoyés
CREATE POLICY "Users can delete their sent messages"
  ON workplace_direct_messages
  FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM employees e
      WHERE e.user_id = auth.uid()
      AND e.id = sender_id
    )
  );

-- Fonction pour mettre à jour updated_at
CREATE OR REPLACE FUNCTION update_direct_message_timestamp()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger pour updated_at
CREATE TRIGGER update_direct_message_timestamp
  BEFORE UPDATE ON workplace_direct_messages
  FOR EACH ROW
  EXECUTE FUNCTION update_direct_message_timestamp();

-- Activer realtime pour les messages directs
ALTER PUBLICATION supabase_realtime ADD TABLE workplace_direct_messages;