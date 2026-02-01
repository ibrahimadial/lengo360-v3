/*
  # Fix Support Ticket Notifications - Use Correct Creator Name

  1. Changes
    - Update notification functions to use the actual ticket creator (user_id)
    - Fix user name retrieval to show the person who created the ticket
    - Ensure notifications show "support ELG de EASY LINK GUINEA" instead of "Elhadji Ibrahima Diallo"

  2. Functions Updated
    - notify_portal_admins_new_support_ticket
    - notify_portal_admins_support_ticket_update

  3. Note
    - The user_id in support_tickets should be the ID of the user who created the ticket
    - This is the authenticated user when creating the ticket
*/

-- Function: Notify portal admins when a new support ticket is created (CORRECTED)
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

  -- Get user name from the actual creator (user_id is the person who created the ticket)
  SELECT TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) INTO v_user_name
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
      COALESCE(NULLIF(TRIM(v_user_name), ''), 'Un utilisateur') || ' de ' || COALESCE(v_company_name, 'l''entreprise') || ' a créé un ticket: ' || COALESCE(NEW.subject, NEW.title),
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

-- Function: Notify portal admins when a ticket is updated (CORRECTED)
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

    -- Get user name from the actual creator (user_id is the person who created the ticket)
    SELECT TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))) INTO v_user_name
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
