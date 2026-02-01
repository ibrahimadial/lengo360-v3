/*
  # Ajouter WhatsApp aux cartes de visite virtuelles

  1. Modifications
    - Ajouter `whatsapp_number` à la table `profiles` pour stocker le numéro WhatsApp
    - Ajouter `include_whatsapp` à la table `virtual_business_cards` pour contrôler l'affichage
  
  2. Sécurité
    - Les colonnes utilisent les politiques RLS existantes
*/

-- Ajouter le numéro WhatsApp aux profils
ALTER TABLE profiles 
ADD COLUMN IF NOT EXISTS whatsapp_number TEXT;

-- Ajouter le toggle pour inclure WhatsApp dans les cartes
ALTER TABLE virtual_business_cards 
ADD COLUMN IF NOT EXISTS include_whatsapp BOOLEAN DEFAULT true;
