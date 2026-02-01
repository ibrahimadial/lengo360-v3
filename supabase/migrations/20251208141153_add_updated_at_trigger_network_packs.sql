/*
  # Ajout du trigger updated_at pour network_packs

  1. Modifications
    - Crée une fonction trigger pour mettre à jour automatiquement updated_at
    - Applique le trigger à la table network_packs
    - Applique le trigger à la table company_network_packs
  
  2. Notes
    - Assure que updated_at est toujours à jour lors des modifications
*/

-- Créer la fonction trigger si elle n'existe pas déjà
CREATE OR REPLACE FUNCTION update_updated_at_column()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Supprimer les triggers existants s'ils existent
DROP TRIGGER IF EXISTS update_network_packs_updated_at ON network_packs;
DROP TRIGGER IF EXISTS update_company_network_packs_updated_at ON company_network_packs;

-- Créer le trigger pour network_packs
CREATE TRIGGER update_network_packs_updated_at
  BEFORE UPDATE ON network_packs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();

-- Créer le trigger pour company_network_packs
CREATE TRIGGER update_company_network_packs_updated_at
  BEFORE UPDATE ON company_network_packs
  FOR EACH ROW
  EXECUTE FUNCTION update_updated_at_column();