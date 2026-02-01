/*
  # Enable Realtime for Platform Admin Dashboard

  1. Changes
    - Enable realtime replication for platform admin tables
    - Allows dashboard to receive real-time updates for:
      - New companies registration
      - Subscription changes
      - Payment completions
      - Support ticket updates
      - User profile changes

  2. Security
    - Uses existing RLS policies
    - Only authorized platform admins can access this data
*/

-- Enable realtime for platform admin related tables
DO $$
BEGIN
  -- Add companies table
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE companies;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;

  -- Add company_subscriptions table
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE company_subscriptions;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;

  -- Add subscription_payments table
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE subscription_payments;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;

  -- Add support_tickets table
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE support_tickets;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;

  -- Add profiles table
  BEGIN
    ALTER PUBLICATION supabase_realtime ADD TABLE profiles;
  EXCEPTION
    WHEN duplicate_object THEN NULL;
  END;
END $$;