/*
  # Fix Workplace Reactions and Comments Schema

  1. Changes
    - Add foreign key from workplace_comments.author_id to profiles.id
    - Add parent_comment_id column to workplace_comments for nested replies
    - Ensure workplace_reactions has proper structure (reaction_type already exists)

  2. Security
    - Maintain referential integrity
*/

-- Add parent_comment_id column to workplace_comments if it doesn't exist
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_name = 'workplace_comments' AND column_name = 'parent_comment_id'
  ) THEN
    ALTER TABLE workplace_comments 
    ADD COLUMN parent_comment_id uuid REFERENCES workplace_comments(id) ON DELETE CASCADE;
  END IF;
END $$;

-- Add foreign key from workplace_comments.author_id to profiles.id
DO $$ 
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.table_constraints 
    WHERE constraint_name = 'workplace_comments_author_id_fkey'
  ) THEN
    ALTER TABLE workplace_comments 
    ADD CONSTRAINT workplace_comments_author_id_fkey 
    FOREIGN KEY (author_id) REFERENCES profiles(id) ON DELETE CASCADE;
  END IF;
END $$;