/*
  # Optimize RLS Policies Part 2 - Accounting & Warehouse

  Continue optimizing RLS policies for accounting and warehouse tables.
*/

-- Fiscal years policies
DROP POLICY IF EXISTS "Users can view fiscal years of their company" ON fiscal_years;
DROP POLICY IF EXISTS "Users can create fiscal years for their company" ON fiscal_years;
DROP POLICY IF EXISTS "Users can update fiscal years of their company" ON fiscal_years;

CREATE POLICY "Users can view fiscal years of their company"
  ON fiscal_years FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create fiscal years for their company"
  ON fiscal_years FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update fiscal years of their company"
  ON fiscal_years FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Accounting plan policies
DROP POLICY IF EXISTS "Users can view chart of accounts of their company" ON accounting_plan;
DROP POLICY IF EXISTS "Users can create accounts for their company" ON accounting_plan;
DROP POLICY IF EXISTS "Users can update accounts of their company" ON accounting_plan;

CREATE POLICY "Users can view chart of accounts of their company"
  ON accounting_plan FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create accounts for their company"
  ON accounting_plan FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update accounts of their company"
  ON accounting_plan FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Accounting journals policies
DROP POLICY IF EXISTS "Users can view journals of their company" ON accounting_journals;
DROP POLICY IF EXISTS "Users can create journals for their company" ON accounting_journals;
DROP POLICY IF EXISTS "Users can update journals of their company" ON accounting_journals;

CREATE POLICY "Users can view journals of their company"
  ON accounting_journals FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create journals for their company"
  ON accounting_journals FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update journals of their company"
  ON accounting_journals FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Accounting entries policies
DROP POLICY IF EXISTS "Users can view entries of their company" ON accounting_entries;
DROP POLICY IF EXISTS "Users can create entries for their company" ON accounting_entries;
DROP POLICY IF EXISTS "Users can update entries of their company" ON accounting_entries;
DROP POLICY IF EXISTS "Users can delete entries of their company" ON accounting_entries;

CREATE POLICY "Users can view entries of their company"
  ON accounting_entries FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create entries for their company"
  ON accounting_entries FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update entries of their company"
  ON accounting_entries FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can delete entries of their company"
  ON accounting_entries FOR DELETE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Accounting entry lines policies
DROP POLICY IF EXISTS "Users can view entry lines of their company" ON accounting_entry_lines;
DROP POLICY IF EXISTS "Users can create entry lines for their company" ON accounting_entry_lines;
DROP POLICY IF EXISTS "Users can update entry lines of their company" ON accounting_entry_lines;
DROP POLICY IF EXISTS "Users can delete entry lines of their company" ON accounting_entry_lines;

CREATE POLICY "Users can view entry lines of their company"
  ON accounting_entry_lines FOR SELECT TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can create entry lines for their company"
  ON accounting_entry_lines FOR INSERT TO authenticated
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update entry lines of their company"
  ON accounting_entry_lines FOR UPDATE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can delete entry lines of their company"
  ON accounting_entry_lines FOR DELETE TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Warehouses policy
DROP POLICY IF EXISTS "Users can manage warehouses in their company" ON warehouses;

CREATE POLICY "Users can manage warehouses in their company"
  ON warehouses FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Stock movements policy
DROP POLICY IF EXISTS "Users can manage stock movements in their company" ON stock_movements;

CREATE POLICY "Users can manage stock movements in their company"
  ON stock_movements FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Stock levels policy
DROP POLICY IF EXISTS "Users can manage stock levels in their company" ON stock_levels;

CREATE POLICY "Users can manage stock levels in their company"
  ON stock_levels FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Shipments policy
DROP POLICY IF EXISTS "Users can manage shipments in their company" ON shipments;

CREATE POLICY "Users can manage shipments in their company"
  ON shipments FOR ALL TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));