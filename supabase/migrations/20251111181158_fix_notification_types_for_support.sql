/*
  # Fix Notification Types for Support System

  1. Changes
    - Add 'support' type to notifications type constraint
    - Update trigger function to use correct notification type

  2. Security
    - No security changes, only expanding allowed notification types
*/

-- Drop and recreate the check constraint to include 'support' type
ALTER TABLE notifications 
DROP CONSTRAINT IF EXISTS notifications_type_check;

ALTER TABLE notifications 
ADD CONSTRAINT notifications_type_check 
CHECK (type IN ('info', 'success', 'warning', 'error', 'support'));

-- Update the function to ensure it works correctly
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
      'info',
      '/dashboard?section=support&ticket=' || v_ticket.id,
      false,
      jsonb_build_object(
        'ticket_id', v_ticket.id,
        'ticket_number', v_ticket.ticket_number,
        'message_id', NEW.id,
        'notification_type', 'support'
      )
    );

  -- If message is from user, notify all active platform admins
  ELSIF NEW.sender_type = 'user' THEN
    v_notification_title := 'Nouveau message sur ticket #' || v_ticket.ticket_number;
    v_notification_message := 'Un utilisateur a répondu sur le ticket: ' || v_ticket.subject;

    -- Create notifications for company admins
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
        'info',
        '/dashboard?section=support&ticket=' || v_ticket.id,
        false,
        jsonb_build_object(
          'ticket_id', v_ticket.id,
          'ticket_number', v_ticket.ticket_number,
          'message_id', NEW.id,
          'sender_name', NEW.sender_name,
          'notification_type', 'support'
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