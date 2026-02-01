/*
  # Add Portal Notifications for Support Tickets

  1. New Functions
    - `notify_portal_admins_new_support_ticket()` - Notifie tous les admins lors d'un nouveau ticket
    - `notify_portal_admins_new_ticket_message()` - Notifie lors d'un nouveau message sur un ticket

  2. Triggers
    - Sur INSERT dans support_tickets
    - Sur INSERT dans ticket_messages (si table existe)

  3. Security
    - Accessible uniquement via triggers automatiques
*/

-- Function: Notify portal admins when a new support ticket is created
CREATE OR REPLACE FUNCTION notify_portal_admins_new_support_ticket()
RETURNS TRIGGER AS $$
DECLARE
  v_admin RECORD;
  v_company_name TEXT;
  v_user_name TEXT;
BEGIN
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = NEW.company_id;

  -- Get user name
  SELECT full_name INTO v_user_name
  FROM profiles
  WHERE id = NEW.user_id;

  -- Create notification for all portal admins with support or super_admin role
  FOR v_admin IN 
    SELECT id 
    FROM platform_admin_credentials 
    WHERE role IN ('super_admin', 'support')
    AND is_active = true
  LOOP
    INSERT INTO portal_notifications (
      admin_id,
      title,
      message,
      type,
      link,
      metadata
    )
    VALUES (
      v_admin.id,
      'Nouveau ticket de support',
      COALESCE(v_user_name, 'Un utilisateur') || ' de ' || COALESCE(v_company_name, 'l''entreprise') || ' a créé un ticket: ' || COALESCE(NEW.subject, NEW.title),
      'info',
      '/portal/admin?menu=support-tickets',
      jsonb_build_object(
        'ticket_id', NEW.id,
        'company_id', NEW.company_id,
        'user_id', NEW.user_id,
        'priority', NEW.priority,
        'ticket_number', NEW.ticket_number
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Create portal notification on new support ticket
DROP TRIGGER IF EXISTS trigger_notify_portal_new_support_ticket ON support_tickets;
CREATE TRIGGER trigger_notify_portal_new_support_ticket
  AFTER INSERT ON support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_support_ticket();

-- Function: Notify portal admins when a ticket is updated (status change, new message, etc.)
CREATE OR REPLACE FUNCTION notify_portal_admins_support_ticket_update()
RETURNS TRIGGER AS $$
DECLARE
  v_admin RECORD;
  v_company_name TEXT;
  v_user_name TEXT;
  v_notification_title TEXT;
  v_notification_message TEXT;
BEGIN
  -- Only notify on important changes
  IF (OLD.status IS DISTINCT FROM NEW.status) OR
     (OLD.priority IS DISTINCT FROM NEW.priority) THEN
    
    -- Get company name
    SELECT name INTO v_company_name
    FROM companies
    WHERE id = NEW.company_id;

    -- Get user name
    SELECT full_name INTO v_user_name
    FROM profiles
    WHERE id = NEW.user_id;

    -- Determine notification content based on what changed
    IF OLD.status IS DISTINCT FROM NEW.status THEN
      v_notification_title := 'Ticket mis à jour';
      v_notification_message := 'Le ticket #' || COALESCE(NEW.ticket_number, NEW.id::text) || ' de ' || 
                                COALESCE(v_company_name, 'l''entreprise') || ' a changé de statut: ' || NEW.status;
    ELSIF OLD.priority IS DISTINCT FROM NEW.priority THEN
      v_notification_title := 'Priorité ticket modifiée';
      v_notification_message := 'La priorité du ticket #' || COALESCE(NEW.ticket_number, NEW.id::text) || 
                                ' a été changée en: ' || NEW.priority;
    END IF;

    -- Create notification for all portal admins with support or super_admin role
    FOR v_admin IN 
      SELECT id 
      FROM platform_admin_credentials 
      WHERE role IN ('super_admin', 'support')
      AND is_active = true
    LOOP
      INSERT INTO portal_notifications (
        admin_id,
        title,
        message,
        type,
        link,
        metadata
      )
      VALUES (
        v_admin.id,
        v_notification_title,
        v_notification_message,
        'warning',
        '/portal/admin?menu=support-tickets',
        jsonb_build_object(
          'ticket_id', NEW.id,
          'company_id', NEW.company_id,
          'old_status', OLD.status,
          'new_status', NEW.status,
          'old_priority', OLD.priority,
          'new_priority', NEW.priority
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger: Notify on support ticket update
DROP TRIGGER IF EXISTS trigger_notify_portal_support_ticket_update ON support_tickets;
CREATE TRIGGER trigger_notify_portal_support_ticket_update
  AFTER UPDATE ON support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_support_ticket_update();

-- Check if ticket_messages table exists and add trigger if it does
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.tables 
    WHERE table_schema = 'public' 
    AND table_name = 'ticket_messages'
  ) THEN
    
    -- Create function for ticket messages
    CREATE OR REPLACE FUNCTION notify_portal_admins_new_ticket_message()
    RETURNS TRIGGER AS $func$
    DECLARE
      v_admin RECORD;
      v_company_name TEXT;
      v_ticket_subject TEXT;
    BEGIN
      -- Only notify if message is from user (not admin)
      IF NEW.sender_type = 'user' OR NEW.sender_type IS NULL THEN
        
        -- Get ticket details
        SELECT t.subject, c.name INTO v_ticket_subject, v_company_name
        FROM support_tickets t
        JOIN companies c ON c.id = t.company_id
        WHERE t.id = NEW.ticket_id;

        -- Create notification for all portal admins with support or super_admin role
        FOR v_admin IN 
          SELECT id 
          FROM platform_admin_credentials 
          WHERE role IN ('super_admin', 'support')
          AND is_active = true
        LOOP
          INSERT INTO portal_notifications (
            admin_id,
            title,
            message,
            type,
            link,
            metadata
          )
          VALUES (
            v_admin.id,
            'Nouveau message ticket',
            'Nouveau message sur le ticket: ' || COALESCE(v_ticket_subject, 'Sans titre'),
            'info',
            '/portal/admin?menu=support-tickets',
            jsonb_build_object(
              'ticket_id', NEW.ticket_id,
              'message_id', NEW.id
            )
          );
        END LOOP;
      END IF;

      RETURN NEW;
    END;
    $func$ LANGUAGE plpgsql SECURITY DEFINER;

    -- Create trigger
    DROP TRIGGER IF EXISTS trigger_notify_portal_new_ticket_message ON ticket_messages;
    CREATE TRIGGER trigger_notify_portal_new_ticket_message
      AFTER INSERT ON ticket_messages
      FOR EACH ROW
      EXECUTE FUNCTION notify_portal_admins_new_ticket_message();
  END IF;
END $$;
