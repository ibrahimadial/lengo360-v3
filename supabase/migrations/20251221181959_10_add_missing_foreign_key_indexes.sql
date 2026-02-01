/*
  # Add Missing Foreign Key Indexes for Performance

  This migration adds indexes to all foreign key columns that don't have covering indexes.
  This improves query performance significantly, especially for JOIN operations and foreign key constraint checks.

  ## Foreign Key Indexes Added
  - All unindexed foreign key columns across all tables
*/

-- Accounting entries indexes
CREATE INDEX IF NOT EXISTS idx_accounting_entries_created_by ON accounting_entries(created_by);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_fiscal_year_id ON accounting_entries(fiscal_year_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_posted_by ON accounting_entries(posted_by);
CREATE INDEX IF NOT EXISTS idx_accounting_entries_validated_by ON accounting_entries(validated_by);

-- Accounting entry lines indexes
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_company_id ON accounting_entry_lines(company_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_customer_id ON accounting_entry_lines(customer_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_invoice_id ON accounting_entry_lines(invoice_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_payment_id ON accounting_entry_lines(payment_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_supplier_id ON accounting_entry_lines(supplier_id);
CREATE INDEX IF NOT EXISTS idx_accounting_entry_lines_supplier_invoice_id ON accounting_entry_lines(supplier_invoice_id);

-- Active sessions indexes
CREATE INDEX IF NOT EXISTS idx_active_sessions_company_id ON active_sessions(company_id);
CREATE INDEX IF NOT EXISTS idx_active_sessions_user_id ON active_sessions(user_id);

-- Business opportunities indexes
CREATE INDEX IF NOT EXISTS idx_business_opportunities_company_id ON business_opportunities(company_id);

-- CRM contacts indexes
CREATE INDEX IF NOT EXISTS idx_crm_contacts_company_id ON crm_contacts(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_contacts_customer_id ON crm_contacts(customer_id);

-- CRM interactions indexes
CREATE INDEX IF NOT EXISTS idx_crm_interactions_company_id ON crm_interactions(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_contact_id ON crm_interactions(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_interactions_created_by ON crm_interactions(created_by);

-- CRM opportunities indexes
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_assigned_to ON crm_opportunities(assigned_to);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_company_id ON crm_opportunities(company_id);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_contact_id ON crm_opportunities(contact_id);
CREATE INDEX IF NOT EXISTS idx_crm_opportunities_customer_id ON crm_opportunities(customer_id);

-- Customers indexes
CREATE INDEX IF NOT EXISTS idx_customers_company_id ON customers(company_id);
CREATE INDEX IF NOT EXISTS idx_customers_sales_representative_id ON customers(sales_representative_id);

-- Departments indexes
CREATE INDEX IF NOT EXISTS idx_departments_manager_id ON departments(manager_id);

-- Employee skills indexes
CREATE INDEX IF NOT EXISTS idx_employee_skills_skill_id ON employee_skills(skill_id);

-- Employees indexes
CREATE INDEX IF NOT EXISTS idx_employees_company_id ON employees(company_id);
CREATE INDEX IF NOT EXISTS idx_employees_department_id ON employees(department_id);
CREATE INDEX IF NOT EXISTS idx_employees_user_id ON employees(user_id);

-- Expense reports indexes
CREATE INDEX IF NOT EXISTS idx_expense_reports_approved_by ON expense_reports(approved_by);
CREATE INDEX IF NOT EXISTS idx_expense_reports_company_id ON expense_reports(company_id);
CREATE INDEX IF NOT EXISTS idx_expense_reports_employee_id ON expense_reports(employee_id);

-- Fiscal years indexes
CREATE INDEX IF NOT EXISTS idx_fiscal_years_closed_by ON fiscal_years(closed_by);

-- Internal transfers indexes
CREATE INDEX IF NOT EXISTS idx_internal_transfers_company_id ON internal_transfers(company_id);
CREATE INDEX IF NOT EXISTS idx_internal_transfers_from_account_id ON internal_transfers(from_account_id);
CREATE INDEX IF NOT EXISTS idx_internal_transfers_to_account_id ON internal_transfers(to_account_id);

-- Invoice items indexes
CREATE INDEX IF NOT EXISTS idx_invoice_items_invoice_id ON invoice_items(invoice_id);
CREATE INDEX IF NOT EXISTS idx_invoice_items_product_id ON invoice_items(product_id);

-- Invoices indexes
CREATE INDEX IF NOT EXISTS idx_invoices_customer_id ON invoices(customer_id);
CREATE INDEX IF NOT EXISTS idx_invoices_order_id ON invoices(order_id);
CREATE INDEX IF NOT EXISTS idx_invoices_quote_id ON invoices(quote_id);

-- Leave requests indexes
CREATE INDEX IF NOT EXISTS idx_leave_requests_approved_by ON leave_requests(approved_by);
CREATE INDEX IF NOT EXISTS idx_leave_requests_company_id ON leave_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_leave_requests_employee_id ON leave_requests(employee_id);

-- Messages indexes
CREATE INDEX IF NOT EXISTS idx_messages_recipient_company_id ON messages(recipient_company_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender_company_id ON messages(sender_company_id);

-- Network connections indexes
CREATE INDEX IF NOT EXISTS idx_network_connections_recipient_company_id ON network_connections(recipient_company_id);

-- Order items indexes
CREATE INDEX IF NOT EXISTS idx_order_items_order_id ON order_items(order_id);
CREATE INDEX IF NOT EXISTS idx_order_items_product_id ON order_items(product_id);

-- Orders indexes
CREATE INDEX IF NOT EXISTS idx_orders_customer_id ON orders(customer_id);
CREATE INDEX IF NOT EXISTS idx_orders_quote_id ON orders(quote_id);

-- Payments indexes
CREATE INDEX IF NOT EXISTS idx_payments_company_id ON payments(company_id);
CREATE INDEX IF NOT EXISTS idx_payments_customer_id ON payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_payments_invoice_id ON payments(invoice_id);

-- Platform activity logs indexes
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_admin_id ON platform_activity_logs(admin_id);

-- Products indexes
CREATE INDEX IF NOT EXISTS idx_products_category_id ON products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_company_id ON products(company_id);

-- Profiles indexes
CREATE INDEX IF NOT EXISTS idx_profiles_company_id ON profiles(company_id);

-- Project events indexes
CREATE INDEX IF NOT EXISTS idx_project_events_company_id ON project_events(company_id);
CREATE INDEX IF NOT EXISTS idx_project_events_project_id ON project_events(project_id);

-- Projects indexes
CREATE INDEX IF NOT EXISTS idx_projects_company_id ON projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_customer_id ON projects(customer_id);
CREATE INDEX IF NOT EXISTS idx_projects_manager_id ON projects(manager_id);

-- Quote items indexes
CREATE INDEX IF NOT EXISTS idx_quote_items_product_id ON quote_items(product_id);
CREATE INDEX IF NOT EXISTS idx_quote_items_quote_id ON quote_items(quote_id);

-- Quotes indexes
CREATE INDEX IF NOT EXISTS idx_quotes_customer_id ON quotes(customer_id);

-- Sales representatives indexes
CREATE INDEX IF NOT EXISTS idx_sales_representatives_company_id ON sales_representatives(company_id);

-- Service categories indexes
CREATE INDEX IF NOT EXISTS idx_service_categories_company_id ON service_categories(company_id);

-- Shipments indexes
CREATE INDEX IF NOT EXISTS idx_shipments_company_id ON shipments(company_id);
CREATE INDEX IF NOT EXISTS idx_shipments_customer_id ON shipments(customer_id);
CREATE INDEX IF NOT EXISTS idx_shipments_order_id ON shipments(order_id);

-- Skills indexes
CREATE INDEX IF NOT EXISTS idx_skills_company_id ON skills(company_id);

-- Stock levels indexes
CREATE INDEX IF NOT EXISTS idx_stock_levels_company_id ON stock_levels(company_id);
CREATE INDEX IF NOT EXISTS idx_stock_levels_warehouse_id ON stock_levels(warehouse_id);

-- Stock movements indexes
CREATE INDEX IF NOT EXISTS idx_stock_movements_company_id ON stock_movements(company_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_created_by ON stock_movements(created_by);
CREATE INDEX IF NOT EXISTS idx_stock_movements_product_id ON stock_movements(product_id);
CREATE INDEX IF NOT EXISTS idx_stock_movements_warehouse_id ON stock_movements(warehouse_id);

-- Subscription payments indexes
CREATE INDEX IF NOT EXISTS idx_subscription_payments_company_id ON subscription_payments(company_id);
CREATE INDEX IF NOT EXISTS idx_subscription_payments_subscription_id ON subscription_payments(subscription_id);

-- Subscriptions indexes
CREATE INDEX IF NOT EXISTS idx_subscriptions_company_id ON subscriptions(company_id);
CREATE INDEX IF NOT EXISTS idx_subscriptions_plan_id ON subscriptions(plan_id);

-- Supplier invoices indexes
CREATE INDEX IF NOT EXISTS idx_supplier_invoices_supplier_id ON supplier_invoices(supplier_id);

-- Suppliers indexes
CREATE INDEX IF NOT EXISTS idx_suppliers_company_id ON suppliers(company_id);

-- Support tickets indexes
CREATE INDEX IF NOT EXISTS idx_support_tickets_assigned_to ON support_tickets(assigned_to);
CREATE INDEX IF NOT EXISTS idx_support_tickets_company_id ON support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_created_by ON support_tickets(created_by);

-- Tasks indexes
CREATE INDEX IF NOT EXISTS idx_tasks_assigned_to ON tasks(assigned_to);
CREATE INDEX IF NOT EXISTS idx_tasks_company_id ON tasks(company_id);
CREATE INDEX IF NOT EXISTS idx_tasks_created_by ON tasks(created_by);
CREATE INDEX IF NOT EXISTS idx_tasks_project_id ON tasks(project_id);

-- Ticket messages indexes
CREATE INDEX IF NOT EXISTS idx_ticket_messages_ticket_id ON ticket_messages(ticket_id);

-- Time entries indexes
CREATE INDEX IF NOT EXISTS idx_time_entries_company_id ON time_entries(company_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_employee_id ON time_entries(employee_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_project_id ON time_entries(project_id);
CREATE INDEX IF NOT EXISTS idx_time_entries_task_id ON time_entries(task_id);

-- Workplace channels indexes
CREATE INDEX IF NOT EXISTS idx_workplace_channels_company_id ON workplace_channels(company_id);
CREATE INDEX IF NOT EXISTS idx_workplace_channels_created_by ON workplace_channels(created_by);
CREATE INDEX IF NOT EXISTS idx_workplace_channels_team_id ON workplace_channels(team_id);

-- Workplace comments indexes
CREATE INDEX IF NOT EXISTS idx_workplace_comments_author_id ON workplace_comments(author_id);
CREATE INDEX IF NOT EXISTS idx_workplace_comments_post_id ON workplace_comments(post_id);

-- Workplace posts indexes
CREATE INDEX IF NOT EXISTS idx_workplace_posts_author_id ON workplace_posts(author_id);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_channel_id ON workplace_posts(channel_id);
CREATE INDEX IF NOT EXISTS idx_workplace_posts_company_id ON workplace_posts(company_id);

-- Workplace reactions indexes
CREATE INDEX IF NOT EXISTS idx_workplace_reactions_user_id ON workplace_reactions(user_id);

-- Workplace teams indexes
CREATE INDEX IF NOT EXISTS idx_workplace_teams_created_by ON workplace_teams(created_by);