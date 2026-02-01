/*
  # Add is_admin_message column to vip_ticket_messages
  
  1. Changes
    - Add `is_admin_message` boolean column to `vip_ticket_messages`
    - Computed based on sender_type (true if sender_type = 'admin')
    - Includes default value for existing rows
  
  2. Notes
    - Uses a generated column to automatically compute the value
    - Ensures consistency between sender_type and is_admin_message
*/

-- Add is_admin_message column as a generated column
ALTER TABLE vip_ticket_messages 
ADD COLUMN IF NOT EXISTS is_admin_message boolean 
GENERATED ALWAYS AS (sender_type = 'admin') STORED;

-- Create index for faster filtering
CREATE INDEX IF NOT EXISTS idx_vip_ticket_messages_is_admin 
ON vip_ticket_messages(is_admin_message);
