/*
  # Add function to increment document downloads

  1. New Functions
    - `increment_document_downloads` - Safely increments download count for a document
*/

CREATE OR REPLACE FUNCTION increment_document_downloads(doc_id uuid)
RETURNS void
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  UPDATE document_templates
  SET download_count = COALESCE(download_count, 0) + 1
  WHERE id = doc_id;
END;
$$;