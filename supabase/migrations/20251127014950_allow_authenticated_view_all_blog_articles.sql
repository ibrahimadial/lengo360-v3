/*
  # Allow Authenticated Users to View All Blog Articles

  ## Purpose
  Allow portal admins and authenticated users to view all blog articles (drafts, published, archived)

  ## Changes
  1. Add policy for authenticated users to view all articles
  2. Keep public policy for published articles only

  ## Security
  - Public (anon) can only see published articles
  - Authenticated users can see all articles
*/

-- Add policy for authenticated users to view all articles
DROP POLICY IF EXISTS "authenticated_view_all_articles" ON blog_articles;

CREATE POLICY "authenticated_view_all_articles"
  ON blog_articles FOR SELECT
  TO authenticated
  USING (true);
