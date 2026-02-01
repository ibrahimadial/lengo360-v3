/*
  # Fix Support Tickets - Make title Nullable and Add Auto-Sync

  1. Changes
    - Make title column nullable (it's redundant with subject)
    - Add trigger to auto-sync subject to title for compatibility
    - Update existing records to have title = subject

  2. Reasoning
    - The frontend uses "subject" field
    - The database has "title" as NOT NULL
    - To maintain compatibility, we sync subject → title automatically
*/

-- Step 1: Make title nullable
ALTER TABLE support_tickets 
  ALTER COLUMN title DROP NOT NULL;

-- Step 2: Update existing records where title is different from subject
UPDATE support_tickets 
SET title = COALESCE(subject, title)
WHERE subject IS NOT NULL;

-- Step 3: Create function to auto-sync subject to title
CREATE OR REPLACE FUNCTION sync_ticket_subject_to_title()
RETURNS TRIGGER AS $$
BEGIN
  -- If subject is provided, copy it to title
  IF NEW.subject IS NOT NULL THEN
    NEW.title := NEW.subject;
  END IF;
  
  -- If title is still null, use subject or description
  IF NEW.title IS NULL THEN
    NEW.title := COALESCE(NEW.subject, NEW.description, 'Nouveau ticket');
  END IF;
  
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Step 4: Create trigger for INSERT
DROP TRIGGER IF EXISTS sync_ticket_subject_to_title_insert ON support_tickets;
CREATE TRIGGER sync_ticket_subject_to_title_insert
  BEFORE INSERT ON support_tickets
  FOR EACH ROW
  EXECUTE FUNCTION sync_ticket_subject_to_title();

-- Step 5: Create trigger for UPDATE
DROP TRIGGER IF EXISTS sync_ticket_subject_to_title_update ON support_tickets;
CREATE TRIGGER sync_ticket_subject_to_title_update
  BEFORE UPDATE ON support_tickets
  FOR EACH ROW
  WHEN (NEW.subject IS DISTINCT FROM OLD.subject)
  EXECUTE FUNCTION sync_ticket_subject_to_title();

-- Step 6: Also make description have a default if null
UPDATE support_tickets 
SET description = COALESCE(description, title, subject, 'Aucune description')
WHERE description IS NULL;
