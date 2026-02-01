/*
  # Add Write Policies for Blog Articles

  ## Purpose
  Allow authenticated users to create, update, and delete blog articles

  ## Changes
  1. Add INSERT policy for authenticated users
  2. Add UPDATE policy for authenticated users  
  3. Add DELETE policy for authenticated users

  ## Security
  - Only authenticated users can modify articles
  - Anon users can only read published articles
*/

-- Allow authenticated users to insert articles
CREATE POLICY "authenticated_insert_articles"
  ON blog_articles FOR INSERT
  TO authenticated
  WITH CHECK (true);

-- Allow authenticated users to update articles
CREATE POLICY "authenticated_update_articles"
  ON blog_articles FOR UPDATE
  TO authenticated
  USING (true)
  WITH CHECK (true);

-- Allow authenticated users to delete articles
CREATE POLICY "authenticated_delete_articles"
  ON blog_articles FOR DELETE
  TO authenticated
  USING (true);
