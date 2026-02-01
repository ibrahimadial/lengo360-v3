/*
  # Create Support Ticket Notifications System

  1. Changes
    - Create function to send notification when a new ticket message is created
    - Create trigger to automatically call the function
    - Notify the user when admin sends a message
    - Notify admins when user sends a message

  2. Security
    - Function runs with security definer to bypass RLS
    - Only creates notifications for non-internal messages
*/

-- Create function to notify on new ticket message
CREATE OR REPLACE FUNCTION notify_on_ticket_message()
RETURNS TRIGGER
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
DECLARE
  v_ticket support_tickets%ROWTYPE;
  v_notification_title TEXT;
  v_notification_message TEXT;
  v_target_user_id UUID;
BEGIN
  -- Skip internal messages
  IF NEW.is_internal THEN
    RETURN NEW;
  END IF;

  -- Get ticket info
  SELECT * INTO v_ticket
  FROM support_tickets
  WHERE id = NEW.ticket_id;

  -- If message is from admin, notify the user
  IF NEW.sender_type = 'admin' THEN
    v_notification_title := 'Réponse à votre ticket de support';
    v_notification_message := 'Vous avez reçu une réponse de l''équipe support pour le ticket: ' || v_ticket.subject;
    v_target_user_id := v_ticket.user_id;

    -- Insert notification for the user
    INSERT INTO notifications (
      company_id,
      user_id,
      title,
      message,
      type,
      link,
      is_read,
      metadata
    ) VALUES (
      v_ticket.company_id,
      v_target_user_id,
      v_notification_title,
      v_notification_message,
      'support',
      '/dashboard?section=support&ticket=' || v_ticket.id,
      false,
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'ticket_number', v_ticket.ticket_number,
        'message_id', NEW.id
      )
    );

  -- If message is from user, notify all active platform admins
  ELSIF NEW.sender_type = 'user' THEN
    v_notification_title := 'Nouveau message sur ticket #' || v_ticket.ticket_number;
    v_notification_message := 'Un utilisateur a répondu sur le ticket: ' || v_ticket.subject;

    -- Create notifications for all active platform admins
    -- Note: Platform admins don't have user_id in regular auth, so we'll log this differently
    -- For now, we'll insert a notification for the company admin
    IF v_ticket.company_id IS NOT NULL THEN
      INSERT INTO notifications (
        company_id,
        user_id,
        title,
        message,
        type,
        link,
        is_read,
        metadata
      )
      SELECT
        v_ticket.company_id,
        p.id,
        v_notification_title,
        v_notification_message,
        'support',
        '/dashboard?section=support&ticket=' || v_ticket.id,
        false,
        jsonb_build_object(
          'ticket_id', v_ticket.id,
          'ticket_number', v_ticket.ticket_number,
          'message_id', NEW.id,
          'sender_name', NEW.sender_name
        )
      FROM profiles p
      WHERE p.company_id = v_ticket.company_id
        AND p.role IN ('admin', 'owner')
      LIMIT 1;
    END IF;
  END IF;

  RETURN NEW;
END;
$$;

-- Drop trigger if exists
DROP TRIGGER IF EXISTS trigger_notify_on_ticket_message ON ticket_messages;

-- Create trigger
CREATE TRIGGER trigger_notify_on_ticket_message
  AFTER INSERT ON ticket_messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_on_ticket_message();