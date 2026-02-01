/*
  # Add Public Access to Virtual Business Cards

  1. Changes
    - Add public SELECT policy for virtual_business_cards
    - Allow anyone to view active business cards by ID
    - This enables public sharing of business cards via URL

  2. Security
    - Only active cards (is_active = true) can be viewed publicly
    - All other operations still require authentication
*/

-- Allow public access to view active business cards
CREATE POLICY "Anyone can view active business cards"
  ON virtual_business_cards
  FOR SELECT
  TO anon
  USING (is_active = true);
