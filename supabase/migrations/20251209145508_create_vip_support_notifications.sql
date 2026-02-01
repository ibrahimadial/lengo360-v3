/*
  # Create VIP Support Notifications System

  1. Changes
    - Create trigger function to notify users when admin replies to VIP tickets
    - Create trigger function to notify portal admins when users create new VIP tickets
    - Add automatic notification creation for VIP support interactions
  
  2. Purpose
    - Send notification to user when admin replies to their VIP support ticket
    - Send notification to portal admins when a new VIP support ticket is created
    - Enable real-time notification alerts in both App and Portal
*/

-- Function to notify user when admin replies
CREATE OR REPLACE FUNCTION notify_user_on_admin_reply()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create notification if the message is from admin
  IF NEW.sender_type = 'admin' THEN
    -- Get the ticket details
    DECLARE
      v_ticket RECORD;
    BEGIN
      SELECT * INTO v_ticket
      FROM vip_support_tickets
      WHERE id = NEW.ticket_id;

      -- Insert notification for the user
      INSERT INTO notifications (
        company_id,
        user_id,
        title,
        message,
        type,
        link,
        is_read,
        metadata,
        created_at
      )
      VALUES (
        v_ticket.company_id,
        v_ticket.user_id,
        'Réponse du Support VIP',
        'Votre gestionnaire de compte a répondu à votre ticket: ' || v_ticket.subject,
        'info',
        '/network?tab=support',
        false,
        jsonb_build_object(
          'ticket_id', NEW.ticket_id,
          'message_id', NEW.id,
          'type', 'vip_support_reply'
        ),
        NOW()
      );
    END;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Function to notify portal admins when user creates ticket or replies
CREATE OR REPLACE FUNCTION notify_admins_on_user_activity()
RETURNS TRIGGER AS $$
BEGIN
  -- Only create notification if the message/ticket is from user
  IF TG_OP = 'INSERT' THEN
    IF TG_TABLE_NAME = 'vip_support_tickets' THEN
      -- New ticket created - notify all portal admins
      INSERT INTO notifications (
        company_id,
        user_id,
        title,
        message,
        type,
        link,
        is_read,
        metadata,
        created_at
      )
      SELECT
        NEW.company_id,
        pa.id,
        'Nouveau Ticket Support VIP',
        'Un nouveau ticket VIP a été créé: ' || NEW.subject,
        'warning',
        '/portal/support-vip',
        false,
        jsonb_build_object(
          'ticket_id', NEW.id,
          'company_id', NEW.company_id,
          'type', 'vip_support_new_ticket'
        ),
        NOW()
      FROM platform_admins pa
      WHERE pa.role IN ('super_admin', 'support');
    ELSIF TG_TABLE_NAME = 'vip_ticket_messages' AND NEW.sender_type = 'user' THEN
      -- User replied to ticket - notify portal admins
      DECLARE
        v_ticket RECORD;
      BEGIN
        SELECT * INTO v_ticket
        FROM vip_support_tickets
        WHERE id = NEW.ticket_id;

        INSERT INTO notifications (
          company_id,
          user_id,
          title,
          message,
          type,
          link,
          is_read,
          metadata,
          created_at
        )
        SELECT
          v_ticket.company_id,
          pa.id,
          'Réponse Ticket VIP',
          'Un utilisateur a répondu au ticket: ' || v_ticket.subject,
          'info',
          '/portal/support-vip',
          false,
          jsonb_build_object(
            'ticket_id', NEW.ticket_id,
            'message_id', NEW.id,
            'company_id', v_ticket.company_id,
            'type', 'vip_support_user_reply'
          ),
          NOW()
        FROM platform_admins pa
        WHERE pa.role IN ('super_admin', 'support');
      END;
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Drop existing triggers if they exist
DROP TRIGGER IF EXISTS trigger_notify_user_on_admin_reply ON vip_ticket_messages;
DROP TRIGGER IF EXISTS trigger_notify_admins_on_new_ticket ON vip_support_tickets;
DROP TRIGGER IF EXISTS trigger_notify_admins_on_user_message ON vip_ticket_messages;

-- Create trigger for admin replies
CREATE TRIGGER trigger_notify_user_on_admin_reply
  AFTER INSERT ON vip_ticket_messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_user_on_admin_reply();

-- Create trigger for new tickets
CREATE TRIGGER trigger_notify_admins_on_new_ticket
  AFTER INSERT ON vip_support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION notify_admins_on_user_activity();

-- Create trigger for user replies
CREATE TRIGGER trigger_notify_admins_on_user_message
  AFTER INSERT ON vip_ticket_messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_admins_on_user_activity();
