/*
  # Ajout des intégrations Tidio et Axeptio aux paramètres de la plateforme

  1. Modifications
    - Ajout de la colonne `tidio_public_key` pour le chat Tidio (affiché à gauche)
    - Ajout de la colonne `axeptio_client_id` pour la gestion des cookies Axeptio (affiché à droite)
    - Ces widgets apparaîtront automatiquement sur le site vitrine

  2. Sécurité
    - Les colonnes sont nullable pour permettre l'activation/désactivation des widgets
    - RLS déjà en place sur la table platform_settings
*/

-- Ajout des colonnes pour Tidio et Axeptio
ALTER TABLE platform_settings
ADD COLUMN IF NOT EXISTS tidio_public_key text,
ADD COLUMN IF NOT EXISTS axeptio_client_id text;

-- Commentaires sur les colonnes
COMMENT ON COLUMN platform_settings.tidio_public_key IS 'Clé publique Tidio pour le widget de chat (affiché à gauche sur le site vitrine)';
COMMENT ON COLUMN platform_settings.axeptio_client_id IS 'ID client Axeptio pour la gestion des cookies (affiché à droite sur le site vitrine)';
