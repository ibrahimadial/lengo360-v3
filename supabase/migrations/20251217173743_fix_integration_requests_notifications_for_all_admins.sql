/*
  # Fix Integration Requests Notifications for All Admins

  1. Changes
    - Update trigger to create notifications for all portal admins
    - Each admin gets their own notification record
    
  2. Notification System
    - Creates one notification per admin when a new integration request is submitted
    - Type: info (to match the notification bell component types)
*/

CREATE OR REPLACE FUNCTION notify_portal_admins_new_integration_request()
RETURNS TRIGGER AS $$
DECLARE
  company_name text;
  admin_record RECORD;
BEGIN
  SELECT name INTO company_name
  FROM companies
  WHERE id = NEW.company_id;

  FOR admin_record IN 
    SELECT id FROM platform_admins
  LOOP
    INSERT INTO portal_notifications (
      admin_id,
      type,
      title,
      message,
      link,
      metadata,
      is_read,
      created_at
    )
    VALUES (
      admin_record.id,
      'info',
      'Nouvelle demande d''intégration',
      company_name || ' a demandé l''intégration de ' || NEW.integration_name,
      '/portal/admin?menu=integration-requests',
      jsonb_build_object(
        'request_id', NEW.id,
        'company_id', NEW.company_id,
        'integration_name', NEW.integration_name,
        'priority', NEW.priority
      ),
      false,
      now()
    );
  END LOOP;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
