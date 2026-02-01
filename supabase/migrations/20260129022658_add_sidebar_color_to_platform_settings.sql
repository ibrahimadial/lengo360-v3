/*
  # Ajouter couleur personnalisée pour le sidebar de l'application

  1. Modifications
    - Ajout de la colonne `sidebar_color` à la table `platform_settings`
      - Type: text
      - Valeur par défaut: '#2362B0' (couleur primaire actuelle)
      - Permet de personnaliser la couleur du sidebar pour toutes les applications abonnées

  2. Notes
    - La couleur sera utilisée pour le menu latéral de l'application
    - Format: code couleur hexadécimal (ex: #2362B0)
    - Gérée depuis le portail admin dans Paramètres > Plateforme > Général > Couleur
*/

-- Ajouter la colonne sidebar_color à platform_settings
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS sidebar_color text DEFAULT '#2362B0';

-- Commenter la colonne
COMMENT ON COLUMN platform_settings.sidebar_color IS 'Couleur principale du sidebar de l''application (format hexadécimal)';