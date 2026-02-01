/*
  # Ajouter les régions aux pays actifs

  1. Modifications
    - Ajouter une colonne `regions` (jsonb) pour stocker les régions de chaque pays
    - Mettre à jour les noms de pays en français
    - Ajouter les régions pour chaque pays

  2. Données
    - Guinée : 8 régions
    - Sénégal : 14 régions
    - Côte d'Ivoire : 14 régions
    - Maroc : 12 régions
*/

-- Ajouter la colonne regions si elle n'existe pas
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'active_countries' AND column_name = 'regions'
  ) THEN
    ALTER TABLE active_countries ADD COLUMN regions jsonb DEFAULT '[]'::jsonb;
  END IF;
END $$;

-- Mettre à jour les noms de pays en français et ajouter les régions
UPDATE active_countries SET
  name = 'Guinée',
  regions = jsonb_build_array(
    'Boké',
    'Conakry',
    'Faranah',
    'Kankan',
    'Kindia',
    'Labé',
    'Mamou',
    'N''Zérékoré'
  )
WHERE code = 'GN';

UPDATE active_countries SET
  name = 'Sénégal',
  regions = jsonb_build_array(
    'Dakar',
    'Diourbel',
    'Fatick',
    'Kaffrine',
    'Kaolack',
    'Kédougou',
    'Kolda',
    'Louga',
    'Matam',
    'Saint-Louis',
    'Sédhiou',
    'Tambacounda',
    'Thiès',
    'Ziguinchor'
  )
WHERE code = 'SN';

UPDATE active_countries SET
  name = 'Côte d''Ivoire',
  regions = jsonb_build_array(
    'Abidjan',
    'Bas-Sassandra',
    'Comoé',
    'Denguélé',
    'Gôh-Djiboua',
    'Lacs',
    'Lagunes',
    'Montagnes',
    'Sassandra-Marahoué',
    'Savanes',
    'Vallée du Bandama',
    'Woroba',
    'Yamoussoukro',
    'Zanzan'
  )
WHERE code = 'CI';

UPDATE active_countries SET
  name = 'Maroc',
  regions = jsonb_build_array(
    'Tanger-Tétouan-Al Hoceïma',
    'Oriental',
    'Fès-Meknès',
    'Rabat-Salé-Kénitra',
    'Béni Mellal-Khénifra',
    'Casablanca-Settat',
    'Marrakech-Safi',
    'Drâa-Tafilalet',
    'Souss-Massa',
    'Guelmim-Oued Noun',
    'Laâyoune-Sakia El Hamra',
    'Dakhla-Oued Ed-Dahab'
  )
WHERE code = 'MA';