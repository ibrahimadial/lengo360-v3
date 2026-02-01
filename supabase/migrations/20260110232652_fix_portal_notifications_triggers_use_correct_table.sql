/*
  # Fix Portal Notifications Triggers to Use Correct Table
  
  1. Problem
    - portal_notifications.admin_id references platform_admin_credentials.id
    - But triggers are selecting from platform_admins table
    - This causes FK constraint violations when admin IDs don't match
  
  2. Solution
    - Update all notification trigger functions to use platform_admin_credentials
    - Ensures admin_id values always exist in the referenced table
  
  3. Affected Functions
    - notify_portal_admins_new_vip_ticket
    - notify_portal_admins_new_vip_message
    - notify_portal_admins_new_company
    - notify_portal_admins_new_subscription_payment
*/

-- Function to notify all portal admins about new VIP support tickets
CREATE OR REPLACE FUNCTION notify_portal_admins_new_vip_ticket()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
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
SET search_path = public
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
SET search_path = public
AS $$
DECLARE
  v_admin RECORD;
BEGIN
  -- Create notification for all portal admins
  FOR v_admin IN 
    SELECT id 
    FROM platform_admin_credentials 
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
SET search_path = public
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
    FROM company_subscriptions s
    JOIN companies c ON c.id = s.company_id
    JOIN subscription_plans sp ON sp.id = s.plan_id
    WHERE s.id = NEW.subscription_id;

    -- Create notification for finance admins
    FOR v_admin IN 
      SELECT id 
      FROM platform_admin_credentials 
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
