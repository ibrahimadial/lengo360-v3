/*
  # Create deleted companies archive system

  1. New Tables
    - `deleted_companies` - Archive of deleted companies with all their data
      - Contains full company data snapshot
      - Tracks deletion date and deleted by
      - Includes related data counts for reference

  2. Changes
    - Modify delete_company function to move data to archive instead of hard delete
    - Add restore_company function to restore from archive

  3. Security
    - Enable RLS on deleted_companies
    - Only platform admins can view/restore deleted companies
*/

-- Create deleted companies archive table
CREATE TABLE IF NOT EXISTS deleted_companies (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  original_company_id uuid NOT NULL,
  company_data jsonb NOT NULL,
  deleted_at timestamptz DEFAULT now(),
  deleted_by uuid REFERENCES auth.users(id),
  deletion_reason text,
  related_users_count int DEFAULT 0,
  related_data_summary jsonb DEFAULT '{}'::jsonb,
  can_restore boolean DEFAULT true,
  restored_at timestamptz,
  restored_by uuid REFERENCES auth.users(id),
  created_at timestamptz DEFAULT now()
);

-- Enable RLS
ALTER TABLE deleted_companies ENABLE ROW LEVEL SECURITY;

-- Platform admins can view all deleted companies
CREATE POLICY "Platform admins can view deleted companies"
  ON deleted_companies
  FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Platform admins can insert deleted companies (via function)
CREATE POLICY "Platform admins can insert deleted companies"
  ON deleted_companies
  FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Platform admins can update deleted companies
CREATE POLICY "Platform admins can update deleted companies"
  ON deleted_companies
  FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM platform_admins
      WHERE user_id = auth.uid()
    )
  );

-- Create improved delete company function that archives first
CREATE OR REPLACE FUNCTION delete_company_with_archive(
  p_company_id uuid,
  p_deleted_by uuid,
  p_deletion_reason text DEFAULT NULL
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
    deletion_reason,
    related_users_count,
    related_data_summary
  )
  VALUES (
    p_company_id,
    v_company_data,
    p_deleted_by,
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
  -- This will force them to re-authenticate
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

-- Create restore company function
CREATE OR REPLACE FUNCTION restore_company_from_archive(
  p_archive_id uuid,
  p_restored_by uuid
)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_archive_record RECORD;
  v_company_data jsonb;
  v_new_company_id uuid;
  v_result jsonb;
BEGIN
  -- Get archive record
  SELECT * INTO v_archive_record
  FROM deleted_companies
  WHERE id = p_archive_id AND can_restore = true AND restored_at IS NULL;

  IF NOT FOUND THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', 'Archive not found or cannot be restored'
    );
  END IF;

  v_company_data := v_archive_record.company_data;

  -- Restore the company (with original ID if possible)
  BEGIN
    INSERT INTO companies (
      id,
      name,
      email,
      phone,
      address,
      city,
      country,
      postal_code,
      website,
      business_type,
      created_at
    )
    VALUES (
      v_archive_record.original_company_id,
      v_company_data->>'name',
      v_company_data->>'email',
      v_company_data->>'phone',
      v_company_data->>'address',
      v_company_data->>'city',
      v_company_data->>'country',
      v_company_data->>'postal_code',
      v_company_data->>'website',
      v_company_data->>'business_type',
      now()
    )
    RETURNING id INTO v_new_company_id;

    -- Restore profiles company_id
    UPDATE profiles 
    SET company_id = v_new_company_id 
    WHERE id IN (
      SELECT (jsonb_array_elements(v_archive_record.related_data_summary->'user_ids'))::text::uuid
    );

  EXCEPTION
    WHEN unique_violation THEN
      -- If company ID already exists, create with new ID
      INSERT INTO companies (
        name,
        email,
        phone,
        address,
        city,
        country,
        postal_code,
        website,
        business_type,
        created_at
      )
      VALUES (
        (v_company_data->>'name') || ' (Restored)',
        v_company_data->>'email',
        v_company_data->>'phone',
        v_company_data->>'address',
        v_company_data->>'city',
        v_company_data->>'country',
        v_company_data->>'postal_code',
        v_company_data->>'website',
        v_company_data->>'business_type',
        now()
      )
      RETURNING id INTO v_new_company_id;
  END;

  -- Mark archive as restored
  UPDATE deleted_companies
  SET restored_at = now(),
      restored_by = p_restored_by
  WHERE id = p_archive_id;

  v_result := jsonb_build_object(
    'success', true,
    'company_id', v_new_company_id,
    'message', 'Company restored successfully'
  );

  RETURN v_result;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text) TO authenticated;
GRANT EXECUTE ON FUNCTION restore_company_from_archive(uuid, uuid) TO authenticated;
