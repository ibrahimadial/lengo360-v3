/*
  # Enhance Activity Logs System

  1. Tables Enhanced
    - Add indexes to platform_activity_logs for better performance
    - Add user_agent field for tracking browser/device info
    
  2. New Features
    - Create triggers to automatically log important activities
    - Add function to log user activities
    - Track company creation, subscription changes, ticket creation, etc.

  3. Security
    - Keep existing RLS policies
    - Add policy for automatic logging
*/

-- Add user_agent column if not exists
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_activity_logs' AND column_name = 'user_agent'
  ) THEN
    ALTER TABLE platform_activity_logs ADD COLUMN user_agent text;
  END IF;
END $$;

-- Add company_id column to track which company is affected
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_activity_logs' AND column_name = 'company_id'
  ) THEN
    ALTER TABLE platform_activity_logs ADD COLUMN company_id uuid REFERENCES companies(id);
  END IF;
END $$;

-- Add severity level for filtering critical activities
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'platform_activity_logs' AND column_name = 'severity'
  ) THEN
    ALTER TABLE platform_activity_logs ADD COLUMN severity text DEFAULT 'info' CHECK (severity IN ('info', 'warning', 'error', 'critical'));
  END IF;
END $$;

-- Create indexes for better query performance
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_admin_id ON platform_activity_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_company_id ON platform_activity_logs(company_id);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_action ON platform_activity_logs(action);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_entity_type ON platform_activity_logs(entity_type);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_created_at ON platform_activity_logs(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_severity ON platform_activity_logs(severity);

-- Function to log platform admin activities
CREATE OR REPLACE FUNCTION log_platform_activity(
  p_admin_id uuid,
  p_action text,
  p_entity_type text DEFAULT NULL,
  p_entity_id uuid DEFAULT NULL,
  p_company_id uuid DEFAULT NULL,
  p_details jsonb DEFAULT '{}'::jsonb,
  p_severity text DEFAULT 'info'
) RETURNS void AS $$
BEGIN
  INSERT INTO platform_activity_logs (
    admin_id,
    action,
    entity_type,
    entity_id,
    company_id,
    details,
    severity,
    created_at
  ) VALUES (
    p_admin_id,
    p_action,
    p_entity_type,
    p_entity_id,
    p_company_id,
    p_details,
    p_severity,
    now()
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to log subscription changes
CREATE OR REPLACE FUNCTION log_subscription_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_admin_id uuid;
  v_action text;
  v_details jsonb;
BEGIN
  -- Get admin_id from current session if available
  v_admin_id := NULL;
  
  IF TG_OP = 'INSERT' THEN
    v_action := 'subscription_created';
    v_details := jsonb_build_object(
      'plan_id', NEW.plan_id,
      'billing_cycle', NEW.billing_cycle,
      'price', NEW.price,
      'status', NEW.status
    );
    
    INSERT INTO platform_activity_logs (
      action,
      entity_type,
      entity_id,
      company_id,
      details,
      severity
    ) VALUES (
      v_action,
      'subscription',
      NEW.id,
      NEW.company_id,
      v_details,
      'info'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      v_action := 'subscription_status_changed';
      v_details := jsonb_build_object(
        'old_status', OLD.status,
        'new_status', NEW.status,
        'plan_id', NEW.plan_id
      );
      
      INSERT INTO platform_activity_logs (
        action,
        entity_type,
        entity_id,
        company_id,
        details,
        severity
      ) VALUES (
        v_action,
        'subscription',
        NEW.id,
        NEW.company_id,
        v_details,
        CASE 
          WHEN NEW.status = 'cancelled' THEN 'warning'
          WHEN NEW.status = 'suspended' THEN 'error'
          ELSE 'info'
        END
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to log support ticket changes
CREATE OR REPLACE FUNCTION log_ticket_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action text;
  v_details jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'ticket_created';
    v_details := jsonb_build_object(
      'ticket_number', NEW.ticket_number,
      'subject', NEW.subject,
      'priority', NEW.priority
    );
    
    INSERT INTO platform_activity_logs (
      action,
      entity_type,
      entity_id,
      company_id,
      details,
      severity
    ) VALUES (
      v_action,
      'support_ticket',
      NEW.id,
      NEW.company_id,
      v_details,
      CASE 
        WHEN NEW.priority = 'urgent' THEN 'critical'
        WHEN NEW.priority = 'high' THEN 'warning'
        ELSE 'info'
      END
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.status != NEW.status THEN
      v_action := 'ticket_status_changed';
      v_details := jsonb_build_object(
        'ticket_number', NEW.ticket_number,
        'old_status', OLD.status,
        'new_status', NEW.status,
        'assigned_to', NEW.assigned_to
      );
      
      INSERT INTO platform_activity_logs (
        admin_id,
        action,
        entity_type,
        entity_id,
        company_id,
        details,
        severity
      ) VALUES (
        NEW.assigned_to,
        v_action,
        'support_ticket',
        NEW.id,
        NEW.company_id,
        v_details,
        'info'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger function to log company changes
CREATE OR REPLACE FUNCTION log_company_changes()
RETURNS TRIGGER AS $$
DECLARE
  v_action text;
  v_details jsonb;
BEGIN
  IF TG_OP = 'INSERT' THEN
    v_action := 'company_created';
    v_details := jsonb_build_object(
      'name', NEW.name,
      'business_type', NEW.business_type
    );
    
    INSERT INTO platform_activity_logs (
      action,
      entity_type,
      entity_id,
      company_id,
      details,
      severity
    ) VALUES (
      v_action,
      'company',
      NEW.id,
      NEW.id,
      v_details,
      'info'
    );
    
  ELSIF TG_OP = 'UPDATE' THEN
    IF OLD.name != NEW.name THEN
      v_action := 'company_renamed';
      v_details := jsonb_build_object(
        'old_name', OLD.name,
        'new_name', NEW.name
      );
      
      INSERT INTO platform_activity_logs (
        action,
        entity_type,
        entity_id,
        company_id,
        details,
        severity
      ) VALUES (
        v_action,
        'company',
        NEW.id,
        NEW.id,
        v_details,
        'info'
      );
    END IF;
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Create triggers
DROP TRIGGER IF EXISTS trigger_log_subscription_changes ON company_subscriptions;
CREATE TRIGGER trigger_log_subscription_changes
  AFTER INSERT OR UPDATE ON company_subscriptions
  FOR EACH ROW
  EXECUTE FUNCTION log_subscription_changes();

DROP TRIGGER IF EXISTS trigger_log_ticket_changes ON support_tickets;
CREATE TRIGGER trigger_log_ticket_changes
  AFTER INSERT OR UPDATE ON support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION log_ticket_changes();

DROP TRIGGER IF EXISTS trigger_log_company_changes ON companies;
CREATE TRIGGER trigger_log_company_changes
  AFTER INSERT OR UPDATE ON companies
  FOR EACH ROW
  EXECUTE FUNCTION log_company_changes();

-- Enable realtime for activity logs
ALTER PUBLICATION supabase_realtime ADD TABLE platform_activity_logs;
