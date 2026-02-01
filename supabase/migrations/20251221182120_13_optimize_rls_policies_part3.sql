/*
  # Optimize RLS Policies Part 3 - Projects, CRM, HR

  Continue optimizing RLS policies for projects, CRM, and HR tables.
*/

-- Projects policy
DROP POLICY IF EXISTS "Users can manage projects in their company" ON projects;

CREATE POLICY "Users can manage projects in their company"
  ON projects FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Tasks policy
DROP POLICY IF EXISTS "Users can manage tasks in their company" ON tasks;

CREATE POLICY "Users can manage tasks in their company"
  ON tasks FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Project events policy
DROP POLICY IF EXISTS "Users can manage project events in their company" ON project_events;

CREATE POLICY "Users can manage project events in their company"
  ON project_events FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- CRM contacts policy
DROP POLICY IF EXISTS "Users can manage crm contacts in their company" ON crm_contacts;

CREATE POLICY "Users can manage crm contacts in their company"
  ON crm_contacts FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- CRM interactions policy
DROP POLICY IF EXISTS "Users can manage crm interactions in their company" ON crm_interactions;

CREATE POLICY "Users can manage crm interactions in their company"
  ON crm_interactions FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- CRM opportunities policy
DROP POLICY IF EXISTS "Users can manage crm opportunities in their company" ON crm_opportunities;

CREATE POLICY "Users can manage crm opportunities in their company"
  ON crm_opportunities FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Departments policy
DROP POLICY IF EXISTS "Users can manage departments in their company" ON departments;

CREATE POLICY "Users can manage departments in their company"
  ON departments FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Roles policy
DROP POLICY IF EXISTS "Users can manage roles in their company" ON roles;

CREATE POLICY "Users can manage roles in their company"
  ON roles FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Employees policy
DROP POLICY IF EXISTS "Users can manage employees in their company" ON employees;

CREATE POLICY "Users can manage employees in their company"
  ON employees FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Skills policies
DROP POLICY IF EXISTS "Users can view skills" ON skills;
DROP POLICY IF EXISTS "Users can manage skills in their company" ON skills;

CREATE POLICY "Users can view skills"
  ON skills FOR SELECT TO authenticated
  USING (is_global = true OR company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can manage skills in their company"
  ON skills FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update skills in their company"
  ON skills FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can delete skills in their company"
  ON skills FOR DELETE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Employee skills policy
DROP POLICY IF EXISTS "Users can manage employee skills" ON employee_skills;

CREATE POLICY "Users can manage employee skills"
  ON employee_skills FOR ALL TO authenticated
  USING (
    employee_id IN (
      SELECT id FROM employees WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  )
  WITH CHECK (
    employee_id IN (
      SELECT id FROM employees WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

-- Leave requests policy
DROP POLICY IF EXISTS "Users can manage leave requests in their company" ON leave_requests;

CREATE POLICY "Users can manage leave requests in their company"
  ON leave_requests FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Expense reports policy
DROP POLICY IF EXISTS "Users can manage expense reports in their company" ON expense_reports;

CREATE POLICY "Users can manage expense reports in their company"
  ON expense_reports FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Time entries policy
DROP POLICY IF EXISTS "Users can manage time entries in their company" ON time_entries;

CREATE POLICY "Users can manage time entries in their company"
  ON time_entries FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));