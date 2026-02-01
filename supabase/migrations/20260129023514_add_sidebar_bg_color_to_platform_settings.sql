/*
  # Ajouter couleur de fond personnalisée pour le sidebar

  1. Modifications
    - Ajout de la colonne `sidebar_bg_color` à la table `platform_settings`
      - Type: text
      - Valeur par défaut: '#FFFFFF' (blanc)
      - Permet de personnaliser la couleur de fond du sidebar pour toutes les applications abonnées

  2. Notes
    - La couleur sera appliquée au fond du menu latéral de l'application
    - Format: code couleur hexadécimal (ex: #FFFFFF, #1F2937)
    - Gérée depuis le portail admin dans Paramètres > Plateforme > Général > Couleur
*/

-- Ajouter la colonne sidebar_bg_color à platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS sidebar_bg_color text DEFAULT '#FFFFFF';

-- Commenter la colonne
COMMENT ON COLUMN platform_settings.sidebar_bg_color IS 'Couleur de fond du sidebar de l''application (format hexadécimal)';