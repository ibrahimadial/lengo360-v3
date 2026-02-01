/*
  # Fix Public Templates - Remove created_by constraint

  1. Changes
    - Update existing public templates to have NULL created_by
    - This allows public templates to be visible to all users without needing a valid creator

  2. Security
    - RLS policies remain unchanged and secure
    - Public templates (is_public=true) are visible to all authenticated users
*/

-- Update existing public templates to have NULL created_by
UPDATE document_templates
SET created_by = NULL
WHERE is_public = true;