/*
  # Add increment functions for tips_advice counters

  1. New Functions
    - `increment_tips_views` - Increment views_count for a tip
    - `increment_tips_helpful` - Increment helpful_count for a tip

  2. Purpose
    - Allow users to increment views and helpful counters for tips and advice
    - These functions are used when users view or mark tips as helpful
*/

-- Function to increment views count
CREATE OR REPLACE FUNCTION increment_tips_views(tip_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE tips_advice
  SET views_count = views_count + 1
  WHERE id = tip_id;
END;
$$;

-- Function to increment helpful count
CREATE OR REPLACE FUNCTION increment_tips_helpful(tip_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
AS $$
BEGIN
  UPDATE tips_advice
  SET helpful_count = helpful_count + 1
  WHERE id = tip_id;
END;
$$;

-- Grant execute permissions
GRANT EXECUTE ON FUNCTION increment_tips_views(uuid) TO authenticated;
GRANT EXECUTE ON FUNCTION increment_tips_helpful(uuid) TO authenticated;
