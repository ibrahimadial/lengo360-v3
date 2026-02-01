/*
  # Add workplace roles to profiles table

  1. Changes
    - Drop the existing role check constraint
    - Add new constraint that includes workplace roles (dg, rh, manager, etc.)
    - This allows profiles to have workplace-specific roles for Insight Board access
  
  2. Security
    - Maintains existing RLS policies
    - No changes to data access patterns
*/

-- Drop existing role constraint
ALTER TABLE profiles DROP CONSTRAINT IF EXISTS profiles_role_check;

-- Add new constraint with workplace roles
ALTER TABLE profiles ADD CONSTRAINT profiles_role_check 
  CHECK (role = ANY (ARRAY[
    'super_admin'::text, 
    'admin'::text, 
    'user'::text,
    'dg'::text,
    'rh'::text,
    'manager'::text,
    'chef_equipe'::text,
    'comptable'::text,
    'commercial'::text,
    'technicien'::text,
    'assistant'::text,
    'stagiaire'::text,
    'autre'::text
  ]));