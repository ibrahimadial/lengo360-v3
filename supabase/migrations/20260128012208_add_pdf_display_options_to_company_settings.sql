/*
  # Ajouter options d'affichage dans les PDFs

  1. Modifications
    - Ajoute des colonnes à `company_settings` pour contrôler l'affichage de :
      - NIF (Numéro d'Identification Fiscale)
      - Numéro de TVA
      - Site web
    - Ces options permettent de choisir si ces informations apparaissent dans la section "Émetteur" des PDFs
  
  2. Colonnes ajoutées
    - `show_nif_in_pdf` - Afficher le NIF dans les PDFs (booléen, défaut: true)
    - `show_vat_in_pdf` - Afficher le numéro de TVA dans les PDFs (booléen, défaut: true)
    - `show_website_in_pdf` - Afficher le site web dans les PDFs (booléen, défaut: true)
*/

-- Ajouter les colonnes d'options d'affichage dans les PDFs
ALTER TABLE company_settings
ADD COLUMN IF NOT EXISTS show_nif_in_pdf boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS show_vat_in_pdf boolean DEFAULT true,
ADD COLUMN IF NOT EXISTS show_website_in_pdf boolean DEFAULT true;

-- Créer un commentaire pour documenter ces champs
COMMENT ON COLUMN company_settings.show_nif_in_pdf IS 'Afficher le NIF dans la section Émetteur des PDFs générés';
COMMENT ON COLUMN company_settings.show_vat_in_pdf IS 'Afficher le numéro de TVA dans la section Émetteur des PDFs générés';
COMMENT ON COLUMN company_settings.show_website_in_pdf IS 'Afficher le site web dans la section Émetteur des PDFs générés';
