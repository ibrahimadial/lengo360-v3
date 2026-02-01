/*
  # Enable Realtime for VIP Support System

  1. Changes
    - Enable realtime replication for vip_support_tickets table
    - Enable realtime replication for vip_ticket_messages table
  
  2. Purpose
    - Allow real-time notifications for new tickets and messages
    - Enable instant updates in both App and Portal without page refresh
*/

-- Enable realtime for VIP support tickets
ALTER PUBLICATION supabase_realtime ADD TABLE vip_support_tickets;

-- Enable realtime for VIP ticket messages
ALTER PUBLICATION supabase_realtime ADD TABLE vip_ticket_messages;
