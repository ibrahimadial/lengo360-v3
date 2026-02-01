/*
  # Optimize RLS Policies for Performance

  This migration optimizes all RLS policies that use auth.uid() to use (select auth.uid()) instead.
  This prevents re-evaluation of auth.uid() for each row, significantly improving query performance.

  ## Changes
  - Drop and recreate all policies with optimized auth.uid() calls
  - Use (select auth.uid()) to cache the user ID for the entire query
*/

-- Companies policies
DROP POLICY IF EXISTS "Users can view their own company" ON companies;
DROP POLICY IF EXISTS "Users can update their own company" ON companies;
DROP POLICY IF EXISTS "Users can insert their own company" ON companies;

CREATE POLICY "Users can view their own company"
  ON companies FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.company_id = companies.id
    )
  );

CREATE POLICY "Users can update their own company"
  ON companies FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.company_id = companies.id
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM profiles WHERE profiles.id = (select auth.uid()) AND profiles.company_id = companies.id
    )
  );

CREATE POLICY "Users can insert their own company"
  ON companies FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Profiles policies
DROP POLICY IF EXISTS "Users can view own profile" ON profiles;
DROP POLICY IF EXISTS "Users can update own profile" ON profiles;
DROP POLICY IF EXISTS "Users can insert own profile" ON profiles;

CREATE POLICY "Users can view own profile"
  ON profiles FOR SELECT
  TO authenticated
  USING (id = (select auth.uid()) OR company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

CREATE POLICY "Users can update own profile"
  ON profiles FOR UPDATE
  TO authenticated
  USING (id = (select auth.uid()))
  WITH CHECK (id = (select auth.uid()));

CREATE POLICY "Users can insert own profile"
  ON profiles FOR INSERT
  TO authenticated
  WITH CHECK (id = (select auth.uid()));

-- Sales representatives policies
DROP POLICY IF EXISTS "Users can view sales reps in their company" ON sales_representatives;
DROP POLICY IF EXISTS "Users can manage sales reps in their company" ON sales_representatives;

CREATE POLICY "Users can manage sales reps in their company"
  ON sales_representatives FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Customers policies
DROP POLICY IF EXISTS "Users can view customers in their company" ON customers;
DROP POLICY IF EXISTS "Users can insert customers in their company" ON customers;
DROP POLICY IF EXISTS "Users can update customers in their company" ON customers;
DROP POLICY IF EXISTS "Users can delete customers in their company" ON customers;

CREATE POLICY "Users can manage customers in their company"
  ON customers FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Service categories policy
DROP POLICY IF EXISTS "Users can manage service categories in their company" ON service_categories;

CREATE POLICY "Users can manage service categories in their company"
  ON service_categories FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Products policy
DROP POLICY IF EXISTS "Users can manage products in their company" ON products;

CREATE POLICY "Users can manage products in their company"
  ON products FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Quotes policy
DROP POLICY IF EXISTS "Users can manage quotes in their company" ON quotes;

CREATE POLICY "Users can manage quotes in their company"
  ON quotes FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Quote items policy
DROP POLICY IF EXISTS "Users can manage quote items in their company" ON quote_items;

CREATE POLICY "Users can manage quote items in their company"
  ON quote_items FOR ALL
  TO authenticated
  USING (
    quote_id IN (
      SELECT id FROM quotes WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  )
  WITH CHECK (
    quote_id IN (
      SELECT id FROM quotes WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

-- Orders policy
DROP POLICY IF EXISTS "Users can manage orders in their company" ON orders;

CREATE POLICY "Users can manage orders in their company"
  ON orders FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Order items policy
DROP POLICY IF EXISTS "Users can manage order items in their company" ON order_items;

CREATE POLICY "Users can manage order items in their company"
  ON order_items FOR ALL
  TO authenticated
  USING (
    order_id IN (
      SELECT id FROM orders WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  )
  WITH CHECK (
    order_id IN (
      SELECT id FROM orders WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

-- Invoices policy
DROP POLICY IF EXISTS "Users can manage invoices in their company" ON invoices;

CREATE POLICY "Users can manage invoices in their company"
  ON invoices FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Invoice items policy
DROP POLICY IF EXISTS "Users can manage invoice items in their company" ON invoice_items;

CREATE POLICY "Users can manage invoice items in their company"
  ON invoice_items FOR ALL
  TO authenticated
  USING (
    invoice_id IN (
      SELECT id FROM invoices WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  )
  WITH CHECK (
    invoice_id IN (
      SELECT id FROM invoices WHERE company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid()))
    )
  );

-- Payments policy
DROP POLICY IF EXISTS "Users can manage payments in their company" ON payments;

CREATE POLICY "Users can manage payments in their company"
  ON payments FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Suppliers policy
DROP POLICY IF EXISTS "Users can manage suppliers in their company" ON suppliers;

CREATE POLICY "Users can manage suppliers in their company"
  ON suppliers FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Supplier invoices policy
DROP POLICY IF EXISTS "Users can manage supplier invoices in their company" ON supplier_invoices;

CREATE POLICY "Users can manage supplier invoices in their company"
  ON supplier_invoices FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Banks policy
DROP POLICY IF EXISTS "Users can manage banks in their company" ON banks;

CREATE POLICY "Users can manage banks in their company"
  ON banks FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));

-- Internal transfers policy
DROP POLICY IF EXISTS "Users can manage internal transfers in their company" ON internal_transfers;

CREATE POLICY "Users can manage internal transfers in their company"
  ON internal_transfers FOR ALL
  TO authenticated
  USING (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())))
  WITH CHECK (company_id = (SELECT company_id FROM profiles WHERE id = (select auth.uid())));