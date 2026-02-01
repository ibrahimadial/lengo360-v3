/*
  # Add missing columns to crm_contacts table

  1. Changes
    - Add address, city, country fields for location information
    - Add website, linkedin_url, twitter_url, facebook_url for online presence
    - Add title (job title), organization (company name)
    - Add importance level and lifecycle_stage for lead management
    - Add created_by field to track who created the contact

  2. Notes
    - All new columns are nullable to maintain compatibility with existing data
    - Default values set where appropriate
*/

-- Add location fields
ALTER TABLE crm_contacts
ADD COLUMN IF NOT EXISTS address text,
ADD COLUMN IF NOT EXISTS city text,
ADD COLUMN IF NOT EXISTS country text;

-- Add online presence fields
ALTER TABLE crm_contacts
ADD COLUMN IF NOT EXISTS website text,
ADD COLUMN IF NOT EXISTS linkedin_url text,
ADD COLUMN IF NOT EXISTS twitter_url text,
ADD COLUMN IF NOT EXISTS facebook_url text;

-- Add job/organization fields
ALTER TABLE crm_contacts
ADD COLUMN IF NOT EXISTS title text,
ADD COLUMN IF NOT EXISTS organization text;

-- Add lead management fields
ALTER TABLE crm_contacts
ADD COLUMN IF NOT EXISTS importance text DEFAULT 'normal',
ADD COLUMN IF NOT EXISTS lifecycle_stage text DEFAULT 'lead';

-- Add tracking field
ALTER TABLE crm_contacts
ADD COLUMN IF NOT EXISTS created_by uuid REFERENCES profiles(id);

-- Add check constraints for valid values
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'crm_contacts_importance_check'
  ) THEN
    ALTER TABLE crm_contacts
    ADD CONSTRAINT crm_contacts_importance_check 
    CHECK (importance IN ('low', 'normal', 'high', 'critical'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint 
    WHERE conname = 'crm_contacts_lifecycle_stage_check'
  ) THEN
    ALTER TABLE crm_contacts
    ADD CONSTRAINT crm_contacts_lifecycle_stage_check 
    CHECK (lifecycle_stage IN ('lead', 'prospect', 'customer', 'partner', 'inactive'));
  END IF;
END $$;
