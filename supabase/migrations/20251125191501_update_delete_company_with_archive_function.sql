/*
  # Update delete_company_with_archive function

  1. Changes
    - Accept both user_id and platform_admin_id
    - Store platform_admin_id separately from deleted_by

  2. Security
    - Maintain SECURITY DEFINER for proper execution
*/

-- Update the function to handle platform admin IDs
CREATE OR REPLACE FUNCTION delete_company_with_archive(
  p_company_id uuid,
  p_deleted_by uuid DEFAULT NULL,
  p_deletion_reason text DEFAULT NULL,
  p_platform_admin_id text DEFAULT NULL
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_company_data jsonb;
  v_users_count int;
  v_related_data jsonb;
  v_archive_id uuid;
  v_result jsonb;
BEGIN
  -- Get company data
  SELECT to_jsonb(c.*) INTO v_company_data
  FROM companies c
  WHERE id = p_company_id;

  IF v_company_data IS NULL THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Company not found'
    );
  END IF;

  -- Count related users
  SELECT COUNT(*) INTO v_users_count
  FROM profiles
  WHERE company_id = p_company_id;

  -- Build related data summary
  v_related_data := jsonb_build_object(
    'users_count', v_users_count,
    'customers_count', (SELECT COUNT(*) FROM customers WHERE company_id = p_company_id),
    'invoices_count', (SELECT COUNT(*) FROM invoices WHERE company_id = p_company_id),
    'quotes_count', (SELECT COUNT(*) FROM quotes WHERE company_id = p_company_id),
    'orders_count', (SELECT COUNT(*) FROM orders WHERE company_id = p_company_id),
    'products_count', (SELECT COUNT(*) FROM products WHERE company_id = p_company_id)
  );

  -- Archive the company
  INSERT INTO deleted_companies (
    original_company_id,
    company_data,
    deleted_by,
    platform_admin_id,
    deletion_reason,
    related_users_count,
    related_data_summary
  )
  VALUES (
    p_company_id,
    v_company_data,
    p_deleted_by,
    p_platform_admin_id,
    p_deletion_reason,
    v_users_count,
    v_related_data
  )
  RETURNING id INTO v_archive_id;

  -- Now perform the hard delete cascade
  -- Delete subscription payments first
  DELETE FROM subscription_payments WHERE subscription_id IN (
    SELECT id FROM subscriptions WHERE company_id = p_company_id
  );

  -- Delete subscriptions
  DELETE FROM subscriptions WHERE company_id = p_company_id;

  -- Delete company admins
  DELETE FROM company_admins WHERE company_id = p_company_id;

  -- Delete user sessions for company users
  DELETE FROM user_sessions WHERE user_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );

  -- Sign out all users by deleting their auth sessions
  DELETE FROM auth.sessions WHERE user_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );

  -- Delete all related data
  DELETE FROM customers WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM products WHERE company_id = p_company_id;
  DELETE FROM services WHERE company_id = p_company_id;
  DELETE FROM projects WHERE company_id = p_company_id;
  DELETE FROM crm_contacts WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;
  DELETE FROM warehouses WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;
  DELETE FROM sales_representatives WHERE company_id = p_company_id;

  -- Update profiles to remove company_id reference
  UPDATE profiles SET company_id = NULL WHERE company_id = p_company_id;

  -- Finally delete the company
  DELETE FROM companies WHERE id = p_company_id;

  v_result := jsonb_build_object(
    'success', true,
    'archive_id', v_archive_id,
    'users_affected', v_users_count,
    'related_data', v_related_data
  );

  RETURN v_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text, text) TO authenticated;
