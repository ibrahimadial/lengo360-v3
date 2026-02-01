/*
  # Système de notifications Workspace en temps réel

  1. Tables créées
    - `workspace_notifications` : Stocke les notifications pour les nouveaux posts, documents, membres
  
  2. Triggers
    - Notification automatique lors de nouveau post
    - Notification automatique lors de nouveau document
    - Notification automatique lors de nouveau membre ajouté
  
  3. Sécurité
    - RLS activé pour que chaque utilisateur ne voie que ses notifications
    - Fonction de marquage comme lu
*/

-- Table des notifications workspace
CREATE TABLE IF NOT EXISTS workspace_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id uuid NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  department_id uuid REFERENCES workplace_departments(id) ON DELETE CASCADE,
  channel_id uuid REFERENCES workplace_channels(id) ON DELETE CASCADE,
  type text NOT NULL CHECK (type IN ('new_post', 'new_document', 'new_member', 'post_reaction', 'post_comment')),
  title text NOT NULL,
  message text NOT NULL,
  related_id uuid,
  related_user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  related_user_name text,
  is_read boolean DEFAULT false,
  created_at timestamptz DEFAULT now()
);

-- Index pour les requêtes fréquentes
CREATE INDEX IF NOT EXISTS idx_workspace_notifications_user_id ON workspace_notifications(user_id);
CREATE INDEX IF NOT EXISTS idx_workspace_notifications_company_id ON workspace_notifications(company_id);
CREATE INDEX IF NOT EXISTS idx_workspace_notifications_department_id ON workspace_notifications(department_id);
CREATE INDEX IF NOT EXISTS idx_workspace_notifications_is_read ON workspace_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_workspace_notifications_created_at ON workspace_notifications(created_at DESC);

-- RLS
ALTER TABLE workspace_notifications ENABLE ROW LEVEL SECURITY;

-- Les utilisateurs peuvent voir leurs propres notifications
CREATE POLICY "Users can view their own workspace notifications"
  ON workspace_notifications FOR SELECT
  TO authenticated
  USING (auth.uid() = user_id);

-- Les utilisateurs peuvent marquer leurs notifications comme lues
CREATE POLICY "Users can update their own workspace notifications"
  ON workspace_notifications FOR UPDATE
  TO authenticated
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

-- Les utilisateurs peuvent supprimer leurs propres notifications
CREATE POLICY "Users can delete their own workspace notifications"
  ON workspace_notifications FOR DELETE
  TO authenticated
  USING (auth.uid() = user_id);

-- Fonction pour créer des notifications pour tous les membres d'un département
CREATE OR REPLACE FUNCTION notify_department_members(
  p_department_id uuid,
  p_company_id uuid,
  p_type text,
  p_title text,
  p_message text,
  p_related_id uuid DEFAULT NULL,
  p_related_user_id uuid DEFAULT NULL,
  p_related_user_name text DEFAULT NULL,
  p_channel_id uuid DEFAULT NULL,
  p_exclude_user_id uuid DEFAULT NULL
) RETURNS void AS $$
BEGIN
  -- Créer une notification pour chaque membre du département (sauf l'auteur)
  INSERT INTO workspace_notifications (
    user_id,
    company_id,
    department_id,
    channel_id,
    type,
    title,
    message,
    related_id,
    related_user_id,
    related_user_name
  )
  SELECT 
    wdm.user_id,
    p_company_id,
    p_department_id,
    p_channel_id,
    p_type,
    p_title,
    p_message,
    p_related_id,
    p_related_user_id,
    p_related_user_name
  FROM workplace_department_members wdm
  WHERE wdm.department_id = p_department_id
    AND (p_exclude_user_id IS NULL OR wdm.user_id != p_exclude_user_id);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger : Notification lors d'un nouveau post
CREATE OR REPLACE FUNCTION notify_new_post() RETURNS trigger AS $$
DECLARE
  v_author_name text;
  v_channel_name text;
  v_department_id uuid;
BEGIN
  -- Récupérer le nom de l'auteur
  SELECT COALESCE(e.first_name || ' ' || e.last_name, p.full_name, 'Un membre')
  INTO v_author_name
  FROM employees e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.id = NEW.author_id;

  -- Récupérer le nom du canal et le department_id
  SELECT name, department_id
  INTO v_channel_name, v_department_id
  FROM workplace_channels
  WHERE id = NEW.channel_id;

  -- Créer les notifications pour tous les membres du département (sauf l'auteur)
  PERFORM notify_department_members(
    v_department_id,
    NEW.company_id,
    'new_post',
    'Nouveau post dans ' || COALESCE(v_channel_name, 'un canal'),
    v_author_name || ' a publié un nouveau post',
    NEW.id,
    (SELECT user_id FROM employees WHERE id = NEW.author_id),
    v_author_name,
    NEW.channel_id,
    (SELECT user_id FROM employees WHERE id = NEW.author_id)
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_new_post ON workplace_posts;
CREATE TRIGGER trigger_notify_new_post
  AFTER INSERT ON workplace_posts
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_post();

-- Trigger : Notification lors d'un nouveau document
CREATE OR REPLACE FUNCTION notify_new_document() RETURNS trigger AS $$
DECLARE
  v_uploader_name text;
BEGIN
  -- Récupérer le nom de l'uploader
  SELECT COALESCE(e.first_name || ' ' || e.last_name, p.full_name, 'Un membre')
  INTO v_uploader_name
  FROM employees e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.user_id = NEW.uploaded_by;

  -- Créer les notifications pour tous les membres du département (sauf l'uploader)
  PERFORM notify_department_members(
    NEW.department_id,
    NEW.company_id,
    'new_document',
    'Nouveau document',
    v_uploader_name || ' a partagé un document : ' || NEW.name,
    NEW.id,
    NEW.uploaded_by,
    v_uploader_name,
    NULL,
    NEW.uploaded_by
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_new_document ON workplace_documents;
CREATE TRIGGER trigger_notify_new_document
  AFTER INSERT ON workplace_documents
  FOR EACH ROW
  WHEN (NEW.department_id IS NOT NULL)
  EXECUTE FUNCTION notify_new_document();

-- Trigger : Notification lors d'un nouveau membre
CREATE OR REPLACE FUNCTION notify_new_member() RETURNS trigger AS $$
DECLARE
  v_member_name text;
  v_department_name text;
BEGIN
  -- Récupérer le nom du nouveau membre
  SELECT COALESCE(e.first_name || ' ' || e.last_name, p.full_name, 'Un nouveau membre')
  INTO v_member_name
  FROM employees e
  LEFT JOIN profiles p ON e.user_id = p.id
  WHERE e.user_id = NEW.user_id;

  -- Récupérer le nom du département
  SELECT name INTO v_department_name
  FROM workplace_departments
  WHERE id = NEW.department_id;

  -- Créer les notifications pour tous les membres du département (sauf le nouveau membre)
  PERFORM notify_department_members(
    NEW.department_id,
    (SELECT company_id FROM workplace_departments WHERE id = NEW.department_id),
    'new_member',
    'Nouveau membre',
    v_member_name || ' a rejoint le département ' || COALESCE(v_department_name, ''),
    NEW.id,
    NEW.user_id,
    v_member_name,
    NULL,
    NEW.user_id
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS trigger_notify_new_member ON workplace_department_members;
CREATE TRIGGER trigger_notify_new_member
  AFTER INSERT ON workplace_department_members
  FOR EACH ROW
  EXECUTE FUNCTION notify_new_member();

-- Fonction pour marquer une notification comme lue
CREATE OR REPLACE FUNCTION mark_workspace_notification_read(notification_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE workspace_notifications
  SET is_read = true
  WHERE id = notification_id
    AND user_id = auth.uid();
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Fonction pour marquer toutes les notifications comme lues
CREATE OR REPLACE FUNCTION mark_all_workspace_notifications_read(p_company_id uuid)
RETURNS void AS $$
BEGIN
  UPDATE workspace_notifications
  SET is_read = true
  WHERE user_id = auth.uid()
    AND company_id = p_company_id
    AND is_read = false;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Enable realtime
ALTER PUBLICATION supabase_realtime ADD TABLE workspace_notifications;
