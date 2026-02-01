/*
  # Add public access to invoices and invoice items
  
  1. Purpose
    - Allow anonymous users to view invoices and their items for public payment pages
    - This enables customers to view and pay invoices without authentication
  
  2. Security
    - Anonymous users can only SELECT (read) invoices and invoice items
    - No INSERT, UPDATE, or DELETE permissions for anonymous users
*/

-- Allow anonymous users to view invoices
CREATE POLICY "Anonymous users can view invoices"
  ON invoices FOR SELECT
  TO anon
  USING (true);

-- Allow anonymous users to view invoice items
CREATE POLICY "Anonymous users can view invoice items"
  ON invoice_items FOR SELECT
  TO anon
  USING (true);
