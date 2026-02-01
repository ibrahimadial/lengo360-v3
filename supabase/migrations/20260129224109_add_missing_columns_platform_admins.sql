/*
  # Ajouter les colonnes manquantes à platform_admins

  1. Modifications
    - Ajoute phone pour les coordonnées téléphoniques
    - Ajoute photo_url pour la photo de profil
    - Ajoute availability pour le statut de disponibilité
    - Ajoute bio pour la biographie des gestionnaires VIP

  2. Notes
    - Ces colonnes sont particulièrement utiles pour les gestionnaires VIP (account_manager)
*/

-- Ajouter les colonnes manquantes
ALTER TABLE platform_admins
ADD COLUMN IF NOT EXISTS phone TEXT,
ADD COLUMN IF NOT EXISTS photo_url TEXT,
ADD COLUMN IF NOT EXISTS availability TEXT DEFAULT 'Disponible',
ADD COLUMN IF NOT EXISTS bio TEXT;
