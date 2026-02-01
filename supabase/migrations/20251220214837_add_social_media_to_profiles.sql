/*
  # Add Social Media Links to Profiles

  1. Changes
    - Add facebook_url column to profiles table
    - Add linkedin_url column to profiles table
    
  2. Security
    - No RLS changes needed (inherits existing policies)
*/

-- Add social media columns to profiles
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS facebook_url TEXT,
ADD COLUMN IF NOT EXISTS linkedin_url TEXT;