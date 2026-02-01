/*
  # Add 'pending' Status to Company Subscriptions
  
  1. Changes
    - Alter the CHECK constraint on company_subscriptions.status to include 'pending'
    - This allows subscriptions to be created in 'pending' state while waiting for payment confirmation
    
  2. New Status Values
    - active: Subscription is active and paid
    - pending: Subscription created but payment not yet confirmed
    - cancelled: Subscription was cancelled by user
    - expired: Subscription period has ended
    - trial: Subscription in trial period
    - failed: Payment failed
*/

-- Drop the existing check constraint
ALTER TABLE company_subscriptions 
DROP CONSTRAINT IF EXISTS company_subscriptions_status_check;

-- Add new check constraint with 'pending' and 'failed' statuses
ALTER TABLE company_subscriptions 
ADD CONSTRAINT company_subscriptions_status_check 
CHECK (status IN ('active', 'pending', 'cancelled', 'expired', 'trial', 'failed'));
