/*
  # Create Portal Admin Notifications System

  1. New Tables
    - `portal_notifications`
      - `id` (uuid, primary key)
      - `admin_id` (uuid, references platform_admins)
      - `title` (text)
      - `message` (text)
      - `type` (text) - success, error, warning, info
      - `link` (text, optional) - URL to navigate to
      - `is_read` (boolean, default false)
      - `metadata` (jsonb, optional) - additional data
      - `created_at` (timestamptz)

  2. Security
    - Disable RLS for portal_notifications (portal admins don't use Supabase auth)
    - Access is controlled via portal admin session management
*/

-- Create portal_notifications table
CREATE TABLE IF NOT EXISTS portal_notifications (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid NOT NULL REFERENCES platform_admins(id) ON DELETE CASCADE,
  title text NOT NULL,
  message text NOT NULL,
  type text NOT NULL DEFAULT 'info' CHECK (type IN ('success', 'error', 'warning', 'info')),
  link text,
  is_read boolean DEFAULT false,
  metadata jsonb,
  created_at timestamptz DEFAULT now()
);

-- Create indexes for performance
CREATE INDEX IF NOT EXISTS idx_portal_notifications_admin_id ON portal_notifications(admin_id);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_is_read ON portal_notifications(is_read);
CREATE INDEX IF NOT EXISTS idx_portal_notifications_created_at ON portal_notifications(created_at DESC);

-- Disable RLS (portal admins don't use Supabase auth)
ALTER TABLE portal_notifications DISABLE ROW LEVEL SECURITY;

-- Enable realtime for portal_notifications
ALTER PUBLICATION supabase_realtime ADD TABLE portal_notifications;