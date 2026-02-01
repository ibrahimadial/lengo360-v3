/*
  # Add Portal Notification Triggers

  Creates triggers to automatically generate notifications for portal admins when important events occur:
  
  1. New VIP Support Tickets
  2. New VIP Support Messages from users
  3. New Company Registrations
  4. New Subscription Payments
*/

-- Function to notify all portal admins about new VIP support tickets
CREATE OR REPLACE FUNCTION notify_portal_admins_new_vip_ticket()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin RECORD;
  v_company_name TEXT;
BEGIN
  -- Get company name
  SELECT name INTO v_company_name
  FROM companies
  WHERE id = NEW.company_id;

  -- Create notification for all portal admins with support or super_admin role
  FOR v_admin IN 
    SELECT id 
    FROM platform_admins 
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
      'Nouveau ticket Support VIP',
      'Nouveau ticket de ' || COALESCE(v_company_name, 'Entreprise') || ': ' || NEW.subject,
      'info',
      '/portal/admin?menu=vip-support',
      jsonb_build_object(
        'ticket_id', NEW.id,
        'company_id', NEW.company_id,
        'priority', NEW.priority
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- Function to notify portal admins about new VIP support messages from users
CREATE OR REPLACE FUNCTION notify_portal_admins_new_vip_message()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin RECORD;
  v_ticket RECORD;
  v_company_name TEXT;
BEGIN
  -- Only create notification if the message is from user
  IF NEW.sender_type = 'user' THEN
    -- Get ticket details
    SELECT * INTO v_ticket
    FROM vip_support_tickets
    WHERE id = NEW.ticket_id;

    -- Get company name
    SELECT name INTO v_company_name
    FROM companies
    WHERE id = v_ticket.company_id;

    -- Create notification for all portal admins with support or super_admin role
    FOR v_admin IN 
      SELECT id 
      FROM platform_admins 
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
        'Nouveau message Support VIP',
        COALESCE(v_company_name, 'Entreprise') || ' a répondu au ticket: ' || v_ticket.subject,
        'info',
        '/portal/admin?menu=vip-support',
        jsonb_build_object(
          'ticket_id', NEW.ticket_id,
          'message_id', NEW.id,
          'company_id', v_ticket.company_id
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- Function to notify portal admins about new company registrations
CREATE OR REPLACE FUNCTION notify_portal_admins_new_company()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin RECORD;
BEGIN
  -- Create notification for all portal admins
  FOR v_admin IN 
    SELECT id 
    FROM platform_admins 
    WHERE is_active = true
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
      'Nouvelle entreprise enregistrée',
      'L''entreprise ' || NEW.name || ' vient de s''inscrire sur la plateforme',
      'success',
      '/portal/admin?menu=companies',
      jsonb_build_object(
        'company_id', NEW.id,
        'company_name', NEW.name,
        'business_type', NEW.business_type
      )
    );
  END LOOP;

  RETURN NEW;
END;
$$;

-- Function to notify portal admins about new subscription payments
CREATE OR REPLACE FUNCTION notify_portal_admins_new_subscription_payment()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_admin RECORD;
  v_company_name TEXT;
  v_plan_name TEXT;
BEGIN
  -- Only notify for successful payments
  IF NEW.status = 'completed' THEN
    -- Get company and plan details
    SELECT c.name, sp.name
    INTO v_company_name, v_plan_name
    FROM subscriptions s
    JOIN companies c ON c.id = s.company_id
    JOIN subscription_plans sp ON sp.id = s.plan_id
    WHERE s.id = NEW.subscription_id;

    -- Create notification for finance admins
    FOR v_admin IN 
      SELECT id 
      FROM platform_admins 
      WHERE role IN ('super_admin', 'finance')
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
        'Nouveau paiement reçu',
        COALESCE(v_company_name, 'Une entreprise') || ' a payé l''abonnement ' || COALESCE(v_plan_name, ''),
        'success',
        '/portal/admin?menu=invoices',
        jsonb_build_object(
          'payment_id', NEW.id,
          'subscription_id', NEW.subscription_id,
          'amount', NEW.amount
        )
      );
    END LOOP;
  END IF;

  RETURN NEW;
END;
$$;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_notify_portal_admins_new_vip_ticket ON vip_support_tickets;
CREATE TRIGGER trigger_notify_portal_admins_new_vip_ticket
  AFTER INSERT ON vip_support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_vip_ticket();

DROP TRIGGER IF EXISTS trigger_notify_portal_admins_new_vip_message ON vip_ticket_messages;
CREATE TRIGGER trigger_notify_portal_admins_new_vip_message
  AFTER INSERT ON vip_ticket_messages
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_vip_message();

DROP TRIGGER IF EXISTS trigger_notify_portal_admins_new_company ON companies;
CREATE TRIGGER trigger_notify_portal_admins_new_company
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_company();

DROP TRIGGER IF EXISTS trigger_notify_portal_admins_new_subscription_payment ON subscription_payments;
CREATE TRIGGER trigger_notify_portal_admins_new_subscription_payment
  AFTER INSERT ON subscription_payments
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_subscription_payment();