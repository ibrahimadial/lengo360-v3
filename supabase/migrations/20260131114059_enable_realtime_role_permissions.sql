/*
  # Activer Realtime pour les permissions

  1. Configuration
    - Active Realtime sur la table `role_permissions`
    - Permet aux utilisateurs de recevoir les changements de permissions en temps réel
  
  2. Sécurité
    - Les utilisateurs ne reçoivent QUE les mises à jour de leurs propres permissions
    - Pas de fuites de données vers d'autres entreprises
*/

-- Activer Realtime sur role_permissions
ALTER PUBLICATION supabase_realtime ADD TABLE role_permissions;

-- Créer une fonction pour notifier les changements de permissions d'un utilisateur
CREATE OR REPLACE FUNCTION notify_permission_change()
RETURNS TRIGGER AS $$
DECLARE
  affected_users RECORD;
BEGIN
  -- Pour chaque utilisateur affecté par ce changement de permission
  FOR affected_users IN 
    SELECT DISTINCT p.id, p.email
    FROM profiles p
    WHERE p.role_id = COALESCE(NEW.role_id, OLD.role_id)
  LOOP
    -- Créer une notification pour cet utilisateur
    INSERT INTO notifications (
      user_id,
      company_id,
      title,
      message,
      type,
      read
    )
    SELECT 
      affected_users.id,
      p.company_id,
      'Mise à jour de vos permissions',
      'Vos permissions d''accès ont été modifiées. Veuillez actualiser votre page pour appliquer les changements.',
      'system',
      false
    FROM profiles p
    WHERE p.id = affected_users.id
    ON CONFLICT DO NOTHING;
  END LOOP;

  RETURN COALESCE(NEW, OLD);
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Créer le trigger sur les changements de permissions
DROP TRIGGER IF EXISTS role_permissions_changed ON role_permissions;
CREATE TRIGGER role_permissions_changed
  AFTER INSERT OR UPDATE OR DELETE ON role_permissions
  FOR EACH ROW
  EXECUTE FUNCTION notify_permission_change();

-- Créer aussi un trigger sur les changements de rôle d'un utilisateur
CREATE OR REPLACE FUNCTION notify_role_change()
RETURNS TRIGGER AS $$
BEGIN
  -- Notifier l'utilisateur que son rôle a changé
  IF OLD.role_id IS DISTINCT FROM NEW.role_id THEN
    INSERT INTO notifications (
      user_id,
      company_id,
      title,
      message,
      type,
      read
    )
    VALUES (
      NEW.id,
      NEW.company_id,
      'Changement de rôle',
      'Votre rôle a été modifié. Veuillez actualiser votre page pour appliquer les changements.',
      'system',
      false
    )
    ON CONFLICT DO NOTHING;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS profile_role_changed ON profiles;
CREATE TRIGGER profile_role_changed
  AFTER UPDATE ON profiles
  FOR EACH ROW
  WHEN (OLD.role_id IS DISTINCT FROM NEW.role_id)
  EXECUTE FUNCTION notify_role_change();
