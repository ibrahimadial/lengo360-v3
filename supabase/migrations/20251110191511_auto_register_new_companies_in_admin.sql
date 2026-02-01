/*
  # Auto-register new companies in platform admin system

  1. Changes
    - Create trigger function to log company creation
    - Create trigger to automatically add activity logs when companies are created
    - Create trigger to log important company events
    - Ensure companies appear in all admin sections

  2. Security
    - Function runs with SECURITY DEFINER to bypass RLS
    - Only triggers on company table changes
*/

-- Function to log company creation
CREATE OR REPLACE FUNCTION log_company_creation()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
BEGIN
  -- Insert activity log for company creation
  INSERT INTO platform_activity_logs (
    company_id,
    action,
    details,
    ip_address
  ) VALUES (
    NEW.id,
    'company_created',
    jsonb_build_object(
      'company_name', NEW.name,
      'email', NEW.email,
      'business_type', NEW.business_type
    ),
    NULL
  );

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for company creation
DROP TRIGGER IF EXISTS on_company_created ON companies;
CREATE TRIGGER on_company_created
  AFTER INSERT ON companies
  FOR EACH ROW
  EXECUTE FUNCTION log_company_creation();

-- Function to log subscription changes
CREATE OR REPLACE FUNCTION log_subscription_changes()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
BEGIN
  -- Log subscription creation or update
  IF TG_OP = 'INSERT' THEN
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      NEW.company_id,
      'subscription_created',
      jsonb_build_object(
        'plan_id', NEW.plan_id,
        'status', NEW.status,
        'billing_cycle', NEW.billing_cycle,
        'price', NEW.price
      ),
      NULL
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      NEW.company_id,
      'subscription_status_changed',
      jsonb_build_object(
        'old_status', OLD.status,
        'new_status', NEW.status,
        'plan_id', NEW.plan_id
      ),
      NULL
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for subscription changes
DROP TRIGGER IF EXISTS on_subscription_changed ON company_subscriptions;
CREATE TRIGGER on_subscription_changed
  AFTER INSERT OR UPDATE ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION log_subscription_changes();

-- Function to log payment events
CREATE OR REPLACE FUNCTION log_subscription_payments()
RETURNS TRIGGER
SECURITY DEFINER
AS $$
BEGIN
  IF TG_OP = 'INSERT' THEN
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      NEW.company_id,
      'payment_initiated',
      jsonb_build_object(
        'subscription_id', NEW.subscription_id,
        'amount', NEW.amount,
        'payment_method', NEW.payment_method,
        'transaction_id', NEW.transaction_id,
        'status', NEW.status
      ),
      NULL
    );
  ELSIF TG_OP = 'UPDATE' AND OLD.status != NEW.status THEN
    INSERT INTO platform_activity_logs (
      company_id,
      action,
      details,
      ip_address
    ) VALUES (
      NEW.company_id,
      'payment_status_changed',
      jsonb_build_object(
        'subscription_id', NEW.subscription_id,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'amount', NEW.amount,
        'transaction_id', NEW.transaction_id
      ),
      NULL
    );
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Trigger for payment events
DROP TRIGGER IF EXISTS on_subscription_payment_changed ON subscription_payments;
CREATE TRIGGER on_subscription_payment_changed
  AFTER INSERT OR UPDATE ON subscription_payments
  FOR EACH ROW
  EXECUTE FUNCTION log_subscription_payments();

-- Add activity logs for existing company that doesn't have logs
INSERT INTO platform_activity_logs (company_id, action, details, ip_address)
SELECT 
  c.id,
  'company_created',
  jsonb_build_object(
    'company_name', c.name,
    'email', c.email,
    'business_type', c.business_type,
    'note', 'Logged retroactively'
  ),
  NULL
FROM companies c
WHERE NOT EXISTS (
  SELECT 1 FROM platform_activity_logs 
  WHERE company_id = c.id AND action = 'company_created'
);
