/*
  # Enable Realtime for Notifications

  1. Changes
    - Enable realtime replication for notifications table
    - This allows clients to subscribe to real-time changes via Supabase Realtime
    - No Pusher or external service needed

  2. Security
    - Uses existing RLS policies
    - Only users can see their own notifications in real-time
*/

-- Enable realtime for notifications table
ALTER PUBLICATION supabase_realtime ADD TABLE notifications;
