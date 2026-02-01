/*
  # Add description field to companies

  1. Changes
    - Add `description` column to `companies` table
      - Type: text
      - Nullable: true
      - Purpose: Allow companies to provide a brief description of their business
*/

ALTER TABLE companies 
ADD COLUMN IF NOT EXISTS description text;
