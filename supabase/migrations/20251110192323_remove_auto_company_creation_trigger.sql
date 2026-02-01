/*
  # Remove automatic company creation trigger

  1. Changes
    - Drop the auto-creation trigger that creates companies with generic names
    - Keep the trigger that logs company creation
    - Registration form will handle company creation properly

  2. Reason
    - The trigger was creating companies with names like "User's Company"
    - Registration form properly asks for company name
    - No need for automatic fallback
*/

-- Drop the trigger that auto-creates companies for profiles without one
DROP TRIGGER IF EXISTS auto_create_company_trigger ON profiles;

-- Drop the function as well
DROP FUNCTION IF EXISTS auto_create_company_for_new_profile();

-- Keep the fix function for manual use only (not as trigger)
-- This can be called manually if needed to fix any orphaned users
