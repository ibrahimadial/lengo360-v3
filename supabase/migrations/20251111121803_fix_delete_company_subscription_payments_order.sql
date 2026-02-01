/*
  # Fix delete company cascade function - Subscription Payments Order
  
  1. Changes
    - Delete subscription_payments BEFORE company_subscriptions to avoid FK constraint violation
    - This fixes the error: "update or delete on table company_subscriptions violates foreign key constraint subscription_payments_subscription_id_fkey"
*/

CREATE OR REPLACE FUNCTION delete_company_cascade(p_company_id uuid)
RETURNS jsonb
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
DECLARE
  v_user_ids uuid[];
  v_result jsonb;
BEGIN
  -- Get all user IDs for this company
  SELECT ARRAY_AGG(id) INTO v_user_ids
  FROM profiles
  WHERE company_id = p_company_id;

  -- Delete workplace posts (via channels -> teams -> company)
  DELETE FROM workplace_posts 
  WHERE channel_id IN (
    SELECT id FROM workplace_channels 
    WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  
  -- Delete workplace channels (via teams -> company)
  DELETE FROM workplace_channels 
  WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  
  -- Delete workplace teams
  DELETE FROM workplace_teams WHERE company_id = p_company_id;
  
  -- IMPORTANT: Delete subscription_payments BEFORE company_subscriptions
  DELETE FROM subscription_payments WHERE company_id = p_company_id;
  
  -- Delete company subscriptions
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;
  
  -- Delete storage usage
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  
  -- Delete all other related data
  DELETE FROM accounting_entries WHERE company_id = p_company_id;
  DELETE FROM accounting_entry_lines WHERE company_id = p_company_id;
  DELETE FROM accounting_journals WHERE company_id = p_company_id;
  DELETE FROM accounting_plan WHERE company_id = p_company_id;
  DELETE FROM api_credentials WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;
  DELETE FROM business_opportunities WHERE company_id = p_company_id;
  DELETE FROM company_chat_rooms WHERE company_id = p_company_id;
  DELETE FROM company_settings WHERE company_id = p_company_id;
  DELETE FROM contracts WHERE company_id = p_company_id;
  DELETE FROM crm_activities WHERE company_id = p_company_id;
  DELETE FROM crm_contacts WHERE company_id = p_company_id;
  DELETE FROM crm_documents WHERE company_id = p_company_id;
  DELETE FROM crm_interactions WHERE company_id = p_company_id;
  DELETE FROM crm_opportunities WHERE company_id = p_company_id;
  DELETE FROM crm_tags WHERE company_id = p_company_id;
  DELETE FROM crm_tasks WHERE company_id = p_company_id;
  DELETE FROM customers WHERE company_id = p_company_id;
  DELETE FROM departments WHERE company_id = p_company_id;
  DELETE FROM deposit_slips WHERE company_id = p_company_id;
  DELETE FROM dispute_fees WHERE company_id = p_company_id;
  DELETE FROM disputes WHERE company_id = p_company_id;
  DELETE FROM document_templates WHERE company_id = p_company_id;
  DELETE FROM email_settings WHERE company_id = p_company_id;
  DELETE FROM email_templates WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;
  DELETE FROM expense_reports WHERE company_id = p_company_id;
  DELETE FROM fiscal_years WHERE company_id = p_company_id;
  DELETE FROM internal_transfers WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM job_postings WHERE company_id = p_company_id;
  DELETE FROM law_firms WHERE company_id = p_company_id;
  DELETE FROM leave_requests WHERE company_id = p_company_id;
  DELETE FROM legal_consultants WHERE company_id = p_company_id;
  DELETE FROM legal_fees WHERE company_id = p_company_id;
  DELETE FROM notifications WHERE company_id = p_company_id;
  DELETE FROM opportunity_applications WHERE company_id = p_company_id;
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM partners WHERE company_id = p_company_id;
  DELETE FROM partnership_activities WHERE company_id = p_company_id;
  DELETE FROM partnership_contracts WHERE company_id = p_company_id;
  DELETE FROM partnership_opportunities WHERE company_id = p_company_id;
  DELETE FROM payment_settings WHERE company_id = p_company_id;
  DELETE FROM payments WHERE company_id = p_company_id;
  DELETE FROM payroll_records WHERE company_id = p_company_id;
  DELETE FROM payroll_slips WHERE company_id = p_company_id;
  DELETE FROM platform_activity_logs WHERE company_id = p_company_id;
  DELETE FROM platform_invoices WHERE company_id = p_company_id;
  DELETE FROM platform_payment_reminders WHERE company_id = p_company_id;
  DELETE FROM platform_payments WHERE company_id = p_company_id;
  DELETE FROM platform_recurring_billing WHERE company_id = p_company_id;
  DELETE FROM product_categories WHERE company_id = p_company_id;
  DELETE FROM products WHERE company_id = p_company_id;
  DELETE FROM professional_notes WHERE company_id = p_company_id;
  DELETE FROM project_events WHERE company_id = p_company_id;
  DELETE FROM projects WHERE company_id = p_company_id;
  DELETE FROM promotion_campaigns WHERE company_id = p_company_id;
  DELETE FROM pusher_settings WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM roles WHERE company_id = p_company_id;
  DELETE FROM sales_representatives WHERE company_id = p_company_id;
  DELETE FROM service_categories WHERE company_id = p_company_id;
  DELETE FROM shipments WHERE company_id = p_company_id;
  DELETE FROM skills WHERE company_id = p_company_id;
  DELETE FROM sms_templates WHERE company_id = p_company_id;
  DELETE FROM stock_levels WHERE company_id = p_company_id;
  DELETE FROM stock_movements WHERE company_id = p_company_id;
  DELETE FROM supplier_invoices WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;
  DELETE FROM support_tickets WHERE company_id = p_company_id;
  DELETE FROM tasks WHERE company_id = p_company_id;
  DELETE FROM time_entries WHERE company_id = p_company_id;
  DELETE FROM warehouses WHERE company_id = p_company_id;
  DELETE FROM work_health WHERE company_id = p_company_id;
  DELETE FROM workplace_departments WHERE company_id = p_company_id;
  DELETE FROM workplace_documents WHERE company_id = p_company_id;
  
  -- Delete profiles
  DELETE FROM profiles WHERE company_id = p_company_id;
  
  -- Delete the company
  DELETE FROM companies WHERE id = p_company_id;
  
  -- Return user IDs that need to be deleted from auth
  v_result := jsonb_build_object(
    'success', true,
    'user_ids', to_jsonb(COALESCE(v_user_ids, ARRAY[]::uuid[]))
  );
  
  RETURN v_result;
EXCEPTION
  WHEN OTHERS THEN
    RETURN jsonb_build_object(
      'success', false,
      'error', SQLERRM
    );
END;
$$;
