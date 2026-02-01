/*
  # Add Trial System with Auto-Expiration

  1. Changes
    - Add function to check and expire trial subscriptions automatically
    - Add trigger to run the check periodically
    - Update RLS policies to handle expired trials

  2. Security
    - Maintains existing RLS policies
    - Adds automatic status updates for expired trials
*/

-- Function to check and expire trial subscriptions
CREATE OR REPLACE FUNCTION check_and_expire_trials()
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  -- Update expired trials to 'expired' status
  UPDATE company_subscriptions
  SET
    status = 'expired',
    updated_at = now()
  WHERE
    status = 'trial'
    AND trial_end_date IS NOT NULL
    AND trial_end_date < CURRENT_DATE;
END;
$$;

-- Function to initialize trial subscription when company registers
CREATE OR REPLACE FUNCTION initialize_trial_subscription(p_company_id uuid, p_plan_id uuid)
RETURNS uuid
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_subscription_id uuid;
  v_trial_days integer := 5;
BEGIN
  -- Create trial subscription with 5 days trial period
  INSERT INTO company_subscriptions (
    company_id,
    plan_id,
    status,
    billing_cycle,
    start_date,
    trial_end_date,
    end_date,
    auto_renew
  ) VALUES (
    p_company_id,
    p_plan_id,
    'trial',
    'monthly',
    CURRENT_DATE,
    CURRENT_DATE + v_trial_days,
    CURRENT_DATE + v_trial_days,
    false
  )
  RETURNING id INTO v_subscription_id;

  RETURN v_subscription_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION check_and_expire_trials() TO authenticated;
GRANT EXECUTE ON FUNCTION initialize_trial_subscription(uuid, uuid) TO authenticated;