/*
  # Add Portal Notifications for Integration Requests

  1. New Trigger
    - Creates a portal notification when a new integration request is submitted
    - Notifies all portal admins about the new request
    
  2. Notification Details
    - Type: integration_request
    - Title: "Nouvelle demande d'intégration"
    - Message: Company name and integration name
    - Link to integration requests manager
*/

CREATE OR REPLACE FUNCTION notify_portal_admins_new_integration_request()
RETURNS TRIGGER AS $$
DECLARE
  company_name text;
BEGIN
  SELECT name INTO company_name
  FROM companies
  WHERE id = NEW.company_id;

  INSERT INTO portal_notifications (
    type,
    title,
    message,
    link,
    metadata,
    created_at
  )
  VALUES (
    'integration_request',
    'Nouvelle demande d''intégration',
    company_name || ' a demandé l''intégration de ' || NEW.integration_name,
    '/portal/admin?menu=integration-requests',
    jsonb_build_object(
      'request_id', NEW.id,
      'company_id', NEW.company_id,
      'integration_name', NEW.integration_name,
      'priority', NEW.priority
    ),
    now()
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

DROP TRIGGER IF EXISTS on_integration_request_created ON integration_requests;

CREATE TRIGGER on_integration_request_created
  AFTER INSERT ON integration_requests
  FOR EACH ROW
  EXECUTE FUNCTION notify_portal_admins_new_integration_request();
