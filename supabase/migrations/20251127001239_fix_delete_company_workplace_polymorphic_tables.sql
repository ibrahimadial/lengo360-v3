/*
  # Fix delete_company - Handle polymorphic workplace tables correctly

  1. Changes
    - workplace_reactions and workplace_mentions use target_type/target_id (polymorphic)
    - workplace_comments uses post_id directly
    - Fix the deletion logic for these tables
*/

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

  -- Now perform the hard delete cascade in proper order
  
  -- 1. Delete subscription related data
  DELETE FROM subscription_payments WHERE subscription_id IN (
    SELECT id FROM company_subscriptions WHERE company_id = p_company_id
  );
  DELETE FROM subscription_history WHERE subscription_id IN (
    SELECT id FROM company_subscriptions WHERE company_id = p_company_id
  );
  DELETE FROM company_subscriptions WHERE company_id = p_company_id;

  -- 2. Delete user sessions
  DELETE FROM active_sessions WHERE user_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );
  DELETE FROM auth.sessions WHERE user_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );

  -- 3. Delete invoice, order, and quote items (child records first)
  DELETE FROM invoice_items WHERE invoice_id IN (
    SELECT id FROM invoices WHERE company_id = p_company_id
  );
  DELETE FROM order_items WHERE order_id IN (
    SELECT id FROM orders WHERE company_id = p_company_id
  );
  DELETE FROM quote_items WHERE quote_id IN (
    SELECT id FROM quotes WHERE company_id = p_company_id
  );
  DELETE FROM supplier_invoice_items WHERE invoice_id IN (
    SELECT id FROM supplier_invoices WHERE company_id = p_company_id
  );

  -- 4. Delete project data BEFORE customers (projects references customers)
  DELETE FROM tasks WHERE project_id IN (
    SELECT id FROM projects WHERE company_id = p_company_id
  );
  DELETE FROM project_events WHERE project_id IN (
    SELECT id FROM projects WHERE company_id = p_company_id
  );
  DELETE FROM projects WHERE company_id = p_company_id;

  -- 5. Delete sales documents
  DELETE FROM payments WHERE company_id = p_company_id;
  DELETE FROM invoices WHERE company_id = p_company_id;
  DELETE FROM orders WHERE company_id = p_company_id;
  DELETE FROM quotes WHERE company_id = p_company_id;
  DELETE FROM customers WHERE company_id = p_company_id;

  -- 6. Delete supplier documents
  DELETE FROM supplier_invoices WHERE company_id = p_company_id;
  DELETE FROM suppliers WHERE company_id = p_company_id;

  -- 7. Delete stock and warehouse data
  DELETE FROM stock_levels WHERE warehouse_id IN (
    SELECT id FROM warehouses WHERE company_id = p_company_id
  );
  DELETE FROM stock_movements WHERE company_id = p_company_id;
  DELETE FROM shipment_items WHERE shipment_id IN (
    SELECT id FROM shipments WHERE company_id = p_company_id
  );
  DELETE FROM shipments WHERE company_id = p_company_id;
  DELETE FROM warehouses WHERE company_id = p_company_id;

  -- 8. Delete products and services
  DELETE FROM products WHERE company_id = p_company_id;
  DELETE FROM service_categories WHERE company_id = p_company_id;

  -- 9. Delete CRM data
  DELETE FROM crm_activities WHERE company_id = p_company_id;
  DELETE FROM crm_interactions WHERE contact_id IN (
    SELECT id FROM crm_contacts WHERE company_id = p_company_id
  );
  DELETE FROM crm_opportunities WHERE contact_id IN (
    SELECT id FROM crm_contacts WHERE company_id = p_company_id
  );
  DELETE FROM crm_tasks WHERE contact_id IN (
    SELECT id FROM crm_contacts WHERE company_id = p_company_id
  );
  DELETE FROM crm_documents WHERE contact_id IN (
    SELECT id FROM crm_contacts WHERE company_id = p_company_id
  );
  DELETE FROM crm_emails WHERE contact_id IN (
    SELECT id FROM crm_contacts WHERE company_id = p_company_id
  );
  DELETE FROM crm_tags WHERE company_id = p_company_id;
  DELETE FROM crm_contacts WHERE company_id = p_company_id;

  -- 10. Delete HR data
  DELETE FROM employee_skills WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM employee_documents WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM leave_requests WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM time_entries WHERE company_id = p_company_id;
  DELETE FROM expense_items WHERE expense_report_id IN (
    SELECT id FROM expense_reports WHERE employee_id IN (
      SELECT id FROM employees WHERE company_id = p_company_id
    )
  );
  DELETE FROM expense_reports WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM payroll_records WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM payroll_slips WHERE employee_id IN (
    SELECT id FROM employees WHERE company_id = p_company_id
  );
  DELETE FROM job_applications WHERE job_posting_id IN (
    SELECT id FROM job_postings WHERE company_id = p_company_id
  );
  DELETE FROM job_postings WHERE company_id = p_company_id;
  DELETE FROM employees WHERE company_id = p_company_id;

  -- 11. Delete accounting data
  DELETE FROM accounting_entry_lines WHERE entry_id IN (
    SELECT id FROM accounting_entries WHERE company_id = p_company_id
  );
  DELETE FROM accounting_entries WHERE company_id = p_company_id;
  DELETE FROM accounting_journals WHERE company_id = p_company_id;
  DELETE FROM accounting_plan WHERE company_id = p_company_id;
  DELETE FROM internal_transfers WHERE company_id = p_company_id;
  DELETE FROM deposit_slips WHERE company_id = p_company_id;
  DELETE FROM banks WHERE company_id = p_company_id;
  DELETE FROM fiscal_years WHERE company_id = p_company_id;

  -- 12. Delete legal data
  DELETE FROM dispute_fees WHERE dispute_id IN (
    SELECT id FROM disputes WHERE company_id = p_company_id
  );
  DELETE FROM disputes WHERE company_id = p_company_id;
  DELETE FROM contract_parties WHERE contract_id IN (
    SELECT id FROM contracts WHERE company_id = p_company_id
  );
  DELETE FROM contracts WHERE company_id = p_company_id;
  DELETE FROM legal_fees WHERE company_id = p_company_id;
  DELETE FROM legal_consultants WHERE company_id = p_company_id;

  -- 13. Delete partnership data
  DELETE FROM partnership_activities WHERE partner_id IN (
    SELECT id FROM partners WHERE company_id = p_company_id
  );
  DELETE FROM partnership_contracts WHERE partner_id IN (
    SELECT id FROM partners WHERE company_id = p_company_id
  );
  DELETE FROM partnership_opportunities WHERE partner_id IN (
    SELECT id FROM partners WHERE company_id = p_company_id
  );
  DELETE FROM partners WHERE company_id = p_company_id;

  -- 14. Delete promotion/marketing data
  DELETE FROM campaign_recipients WHERE campaign_id IN (
    SELECT id FROM promotion_campaigns WHERE company_id = p_company_id
  );
  DELETE FROM campaign_analytics WHERE campaign_id IN (
    SELECT id FROM promotion_campaigns WHERE company_id = p_company_id
  );
  DELETE FROM promotion_campaigns WHERE company_id = p_company_id;
  DELETE FROM professional_notes WHERE company_id = p_company_id;
  DELETE FROM sms_templates WHERE company_id = p_company_id;
  DELETE FROM email_templates WHERE company_id = p_company_id;

  -- 15. Delete workplace data (FIXED: handle polymorphic tables correctly)
  -- Get all post IDs for this company
  WITH company_posts AS (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  )
  -- Delete reactions for posts (polymorphic table)
  DELETE FROM workplace_reactions 
  WHERE target_type = 'post' AND target_id IN (SELECT id FROM company_posts);
  
  -- Delete mentions for posts (polymorphic table)
  WITH company_posts AS (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  )
  DELETE FROM workplace_mentions 
  WHERE target_type = 'post' AND target_id IN (SELECT id FROM company_posts);
  
  -- Delete comments (has post_id column)
  DELETE FROM workplace_comments WHERE post_id IN (
    SELECT id FROM workplace_posts WHERE channel_id IN (
      SELECT id FROM workplace_channels WHERE team_id IN (
        SELECT id FROM workplace_teams WHERE company_id = p_company_id
      )
    )
  );
  
  -- Delete polls related to posts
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
  
  -- Delete events related to posts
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
  
  -- Delete posts
  DELETE FROM workplace_posts WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  
  -- Delete channels
  DELETE FROM workplace_channel_members WHERE channel_id IN (
    SELECT id FROM workplace_channels WHERE team_id IN (
      SELECT id FROM workplace_teams WHERE company_id = p_company_id
    )
  );
  DELETE FROM workplace_channels WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  
  -- Delete teams
  DELETE FROM workplace_team_members WHERE team_id IN (
    SELECT id FROM workplace_teams WHERE company_id = p_company_id
  );
  DELETE FROM workplace_teams WHERE company_id = p_company_id;
  
  -- Delete documents
  DELETE FROM workplace_document_members WHERE document_id IN (
    SELECT id FROM workplace_documents WHERE company_id = p_company_id
  );
  DELETE FROM workplace_documents WHERE company_id = p_company_id;
  
  -- Delete departments
  DELETE FROM workplace_department_members WHERE department_id IN (
    SELECT id FROM workplace_departments WHERE company_id = p_company_id
  );
  DELETE FROM workplace_departments WHERE company_id = p_company_id;
  
  -- Delete work health
  DELETE FROM work_health WHERE company_id = p_company_id;

  -- 16. Delete network and messaging data
  DELETE FROM messages WHERE sender_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  ) OR receiver_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );
  DELETE FROM network_connections WHERE company_id = p_company_id OR connected_company_id = p_company_id;
  DELETE FROM business_opportunities WHERE company_id = p_company_id;
  DELETE FROM opportunity_applications WHERE company_id = p_company_id;

  -- 17. Delete support and chat data
  DELETE FROM ticket_messages WHERE ticket_id IN (
    SELECT id FROM support_tickets WHERE company_id = p_company_id
  );
  DELETE FROM ticket_attachments WHERE ticket_id IN (
    SELECT id FROM support_tickets WHERE company_id = p_company_id
  );
  DELETE FROM support_tickets WHERE company_id = p_company_id;
  
  DELETE FROM company_chat_messages WHERE room_id IN (
    SELECT id FROM company_chat_rooms WHERE company_id = p_company_id
  );
  DELETE FROM company_chat_rooms WHERE company_id = p_company_id;

  -- 18. Delete company settings and other data
  DELETE FROM sales_representatives WHERE company_id = p_company_id;
  DELETE FROM storage_usage WHERE company_id = p_company_id;
  DELETE FROM notifications WHERE user_id IN (
    SELECT id FROM profiles WHERE company_id = p_company_id
  );
  DELETE FROM company_ai_usage WHERE company_id = p_company_id;
  DELETE FROM company_settings WHERE company_id = p_company_id;
  DELETE FROM email_settings WHERE company_id = p_company_id;
  DELETE FROM payment_settings WHERE company_id = p_company_id;
  DELETE FROM pusher_settings WHERE company_id = p_company_id;
  DELETE FROM sms_settings WHERE company_id = p_company_id;
  DELETE FROM api_credentials WHERE company_id = p_company_id;

  -- 19. Delete user role assignments
  DELETE FROM role_permissions WHERE role_id IN (
    SELECT id FROM roles WHERE company_id = p_company_id
  );
  DELETE FROM roles WHERE company_id = p_company_id;
  DELETE FROM departments WHERE company_id = p_company_id;

  -- 20. Update profiles to remove company_id reference
  UPDATE profiles SET company_id = NULL WHERE company_id = p_company_id;

  -- 21. Finally delete the company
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

GRANT EXECUTE ON FUNCTION delete_company_with_archive(uuid, uuid, text, text) TO authenticated;
