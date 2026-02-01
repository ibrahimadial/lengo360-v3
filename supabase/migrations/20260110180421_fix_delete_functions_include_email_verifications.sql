/*
  # Fix delete functions to include email_verifications cleanup

  1. Changes
    - Update delete_company_with_archive to delete email_verifications
    - Update admin_delete_auth_user to delete email_verifications
    - Ensures OTP codes are removed when users/companies are deleted

  2. Security
    - Maintains SECURITY DEFINER for elevated privileges
    - Prevents orphaned OTP codes in database
*/

-- Update delete_company_with_archive function to include email_verifications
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
    'invoices_count', (SELECT COUNT(*) FROM invoices WHERE company_id = p_company_id)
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

  -- Delete email verifications for company users
  DELETE FROM email_verifications 
  WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Delete in proper order to respect foreign keys
  
  -- Subscription data
  DELETE FROM subscription_payments WHERE company_id = p_company_id;
  DELETE FROM subscription_history WHERE subscription_id IN (SELECT id FROM company_subscriptions WHERE company_id = p_company_id);
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;

  -- User sessions
  DELETE FROM active_sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);
  DELETE FROM auth.sessions WHERE user_id IN (SELECT id FROM profiles WHERE company_id = p_company_id);

  -- Sales document items
  DELETE FROM invoice_items WHERE invoice_id IN (SELECT id FROM invoices WHERE company_id = p_company_id);
  DELETE FROM order_items WHERE order_id IN (SELECT id FROM orders WHERE company_id = p_company_id);
  DELETE FROM quote_items WHERE quote_id IN (SELECT id FROM quotes WHERE company_id = p_company_id);
  DELETE FROM supplier_invoice_items WHERE invoice_id IN (SELECT id FROM supplier_invoices WHERE company_id = p_company_id);

  -- Projects (before customers)
  DELETE FROM tasks WHERE company_id = p_company_id;
  DELETE FROM project_events WHERE company_id = p_company_id;
  DELETE FROM projects WHERE company_id = p_company_id;

  -- Sales documents
  DELETE FROM payments WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM customers WHERE company_id = p_company_id;

  -- Supplier documents
  DELETE FROM supplier_invoices WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;

  -- Stock and warehouse
  DELETE FROM stock_levels WHERE company_id = p_company_id;
  DELETE FROM stock_movements WHERE company_id = p_company_id;
  DELETE FROM shipment_items WHERE shipment_id IN (SELECT id FROM shipments WHERE company_id = p_company_id);
  DELETE FROM shipments WHERE company_id = p_company_id;
  DELETE FROM warehouses WHERE company_id = p_company_id;

  -- Products and services
  DELETE FROM products WHERE company_id = p_company_id;
  DELETE FROM product_categories WHERE company_id = p_company_id;
  DELETE FROM service_categories WHERE company_id = p_company_id;

  -- CRM
  DELETE FROM crm_activities WHERE company_id = p_company_id;
  DELETE FROM crm_interactions WHERE company_id = p_company_id;
  DELETE FROM crm_opportunities WHERE company_id = p_company_id;
  DELETE FROM crm_tasks WHERE company_id = p_company_id;
  DELETE FROM crm_documents WHERE company_id = p_company_id;
  DELETE FROM crm_emails WHERE company_id = p_company_id;
  DELETE FROM crm_tags WHERE company_id = p_company_id;
  DELETE FROM crm_contacts WHERE company_id = p_company_id;

  -- HR
  DELETE FROM employee_skills WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM employee_documents WHERE employee_id IN (SELECT id FROM employees WHERE company_id = p_company_id);
  DELETE FROM leave_requests WHERE company_id = p_company_id;
  DELETE FROM time_entries WHERE company_id = p_company_id;
  DELETE FROM expense_items WHERE expense_report_id IN (SELECT id FROM expense_reports WHERE company_id = p_company_id);
  DELETE FROM expense_reports WHERE company_id = p_company_id;
  DELETE FROM payroll_records WHERE company_id = p_company_id;
  DELETE FROM payroll_slips WHERE company_id = p_company_id;
  DELETE FROM job_applications WHERE job_posting_id IN (SELECT id FROM job_postings WHERE company_id = p_company_id);
  DELETE FROM job_postings WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;
  DELETE FROM skills WHERE company_id = p_company_id;

  -- Accounting
  DELETE FROM accounting_entry_lines WHERE company_id = p_company_id;
  DELETE FROM accounting_entries WHERE company_id = p_company_id;
  DELETE FROM accounting_journals WHERE company_id = p_company_id;
  DELETE FROM accounting_plan WHERE company_id = p_company_id;
  DELETE FROM internal_transfers WHERE company_id = p_company_id;
  DELETE FROM deposit_slips WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;
  DELETE FROM fiscal_years WHERE company_id = p_company_id;

  -- Legal
  DELETE FROM dispute_fees WHERE company_id = p_company_id;
  DELETE FROM disputes WHERE company_id = p_company_id;
  DELETE FROM contract_parties WHERE contract_id IN (SELECT id FROM contracts WHERE company_id = p_company_id);
  DELETE FROM contracts WHERE company_id = p_company_id;
  DELETE FROM legal_fees WHERE company_id = p_company_id;
  DELETE FROM legal_consultants WHERE company_id = p_company_id;
  DELETE FROM law_firms WHERE company_id = p_company_id;

  -- Partnerships
  DELETE FROM partnership_activities WHERE company_id = p_company_id;
  DELETE FROM partnership_contracts WHERE company_id = p_company_id;
  DELETE FROM partnership_opportunities WHERE company_id = p_company_id;
  DELETE FROM partners WHERE company_id = p_company_id;

  -- Promotion/Marketing
  DELETE FROM campaign_recipients WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM campaign_analytics WHERE campaign_id IN (SELECT id FROM promotion_campaigns WHERE company_id = p_company_id);
  DELETE FROM promotion_campaigns WHERE company_id = p_company_id;
  DELETE FROM professional_notes WHERE company_id = p_company_id;
  DELETE FROM sms_templates WHERE company_id = p_company_id;
  DELETE FROM email_templates WHERE company_id = p_company_id;

  -- Workplace (complex cascading deletes)
  DELETE FROM workplace_reactions WHERE target_type = 'post' AND target_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_mentions WHERE target_type = 'post' AND target_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_comments WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_poll_votes WHERE poll_id IN (
    SELECT id FROM workplace_polls WHERE post_id IN (
      SELECT id FROM workplace_posts WHERE channel_id IN (
        SELECT id FROM workplace_channels WHERE team_id IN (
          SELECT id FROM workplace_teams WHERE company_id = p_company_id
        )
      )
    )
  );
  DELETE FROM workplace_polls WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_event_attendees WHERE event_id IN (
    SELECT id FROM workplace_events WHERE post_id IN (
      SELECT id FROM workplace_posts WHERE channel_id IN (
        SELECT id FROM workplace_channels WHERE team_id IN (
          SELECT id FROM workplace_teams WHERE company_id = p_company_id
        )
      )
    )
  );
  DELETE FROM workplace_events WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  DELETE FROM workplace_posts WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  DELETE FROM workplace_channel_members WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  DELETE FROM workplace_channels WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  DELETE FROM workplace_team_members WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  DELETE FROM workplace_teams WHERE company_id = p_company_id;
  DELETE FROM workplace_document_members WHERE document_id IN (
    SELECT id FROM workplace_documents WHERE company_id = p_company_id
  );
  DELETE FROM workplace_documents WHERE company_id = p_company_id;
  DELETE FROM workplace_department_members WHERE department_id IN (
    SELECT id FROM workplace_departments WHERE company_id = p_company_id
  );
  DELETE FROM workplace_departments WHERE company_id = p_company_id;
  DELETE FROM work_health WHERE company_id = p_company_id;

  -- Network and messaging
  DELETE FROM messages WHERE sender_company_id = p_company_id;
  DELETE FROM network_connections WHERE requester_company_id = p_company_id OR receiver_company_id = p_company_id;
  DELETE FROM business_opportunities WHERE company_id = p_company_id;
  DELETE FROM opportunity_applications WHERE company_id = p_company_id;

  -- Support
  DELETE FROM ticket_messages WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM ticket_attachments WHERE ticket_id IN (SELECT id FROM support_tickets WHERE company_id = p_company_id);
  DELETE FROM support_tickets WHERE company_id = p_company_id;
  DELETE FROM company_chat_messages WHERE room_id IN (SELECT id FROM company_chat_rooms WHERE company_id = p_company_id);
  DELETE FROM company_chat_rooms WHERE company_id = p_company_id;

  -- Platform data
  DELETE FROM platform_activity_logs WHERE company_id = p_company_id;
  DELETE FROM platform_campaign_recipients WHERE company_id = p_company_id;
  DELETE FROM platform_invoices WHERE company_id = p_company_id;
  DELETE FROM platform_payment_reminders WHERE company_id = p_company_id;
  DELETE FROM platform_payments WHERE company_id = p_company_id;
  DELETE FROM platform_recurring_billing WHERE company_id = p_company_id;
  DELETE FROM platform_sms_logs WHERE company_id = p_company_id;

  -- Settings and misc
  DELETE FROM sales_representatives WHERE company_id = p_company_id;
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  DELETE FROM notifications WHERE company_id = p_company_id;
  DELETE FROM company_ai_usage WHERE company_id = p_company_id;
  DELETE FROM company_settings WHERE company_id = p_company_id;
  DELETE FROM email_settings WHERE company_id = p_company_id;
  DELETE FROM payment_settings WHERE company_id = p_company_id;
  DELETE FROM pusher_settings WHERE company_id = p_company_id;
  DELETE FROM api_credentials WHERE company_id = p_company_id;
  DELETE FROM document_templates WHERE company_id = p_company_id;
  DELETE FROM company_segmentation_data WHERE company_id = p_company_id;

  -- User roles
  DELETE FROM role_permissions WHERE role_id IN (SELECT id FROM roles WHERE company_id = p_company_id);
  DELETE FROM roles WHERE company_id = p_company_id;
  DELETE FROM departments WHERE company_id = p_company_id;

  -- Update profiles
  UPDATE profiles SET company_id = NULL WHERE company_id = p_company_id;

  -- Finally delete company
  DELETE FROM companies WHERE id = p_company_id;

  RETURN jsonb_build_object(
    'success', true,
    'archive_id', v_archive_id,
    'users_affected', v_users_count,
    'related_data', v_related_data
  );
END;
$$;

-- Update admin_delete_auth_user function to include email_verifications
CREATE OR REPLACE FUNCTION admin_delete_auth_user(user_id uuid)
RETURNS boolean
SECURITY DEFINER
SET search_path = public
LANGUAGE plpgsql
AS $$
BEGIN
  -- Delete email verifications first
  DELETE FROM email_verifications WHERE email_verifications.user_id = admin_delete_auth_user.user_id;
  
  -- Delete from auth.users (will cascade to profiles)
  DELETE FROM auth.users WHERE id = user_id;
  
  RETURN true;
EXCEPTION
  WHEN OTHERS THEN
    RETURN false;
END;
$$;

GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text, text) TO authenticated;
GRANT EXECUTE ON FUNCTION admin_delete_auth_user(uuid) TO authenticated;