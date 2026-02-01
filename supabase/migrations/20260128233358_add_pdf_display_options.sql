/*
  # Add PDF Display Options to Company Settings

  1. New Columns
    - `show_nif_on_pdf` (boolean): Show NIF on PDF invoices
    - `show_vat_on_pdf` (boolean): Show VAT number on PDF invoices
    - `show_website_on_pdf` (boolean): Show website on PDF invoices
    - All default to true for backwards compatibility

  2. Purpose
    - Allow companies to control what information appears on their PDF documents
    - Provides flexibility for companies that don't want all information displayed
*/

-- Add PDF display options to company_settings table
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS show_nif_on_pdf boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS show_vat_on_pdf boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS show_website_on_pdf boolean DEFAULT true;

-- Set existing companies to show all fields by default
UPDATE company_settings
SET
  show_nif_on_pdf = true,
  show_vat_on_pdf = true,
  show_website_on_pdf = true
WHERE show_nif_on_pdf IS NULL
   OR show_vat_on_pdf IS NULL
   OR show_website_on_pdf IS NULL;
