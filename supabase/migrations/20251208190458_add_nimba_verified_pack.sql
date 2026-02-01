/*
  # Ajout du Pack Premium "Nimba Verified"

  1. Nouveau Pack Network
    - Pack Nimba Verified : Pack premium avec toutes les fonctionnalités avancées
    - Prix : 10 000 GNF/mois ou 99 000 GNF/an
    - Display order : 3 (après Pack Batè)
  
  2. Fonctionnalités incluses
    - Badge premium "Nimba Verified"
    - Visibilité prioritaire et boost automatique
    - Messagerie avancée avec IA intégrée
    - Opportunités illimitées avec mise en avant sponsorisée
    - Tableau de bord Business Intelligence
    - Filtre premium entreprises similaires
    - Événements privés Lengo Network
    - Support VIP avec gestionnaire de compte dédié
    - Accès anticipé aux nouvelles fonctionnalités
*/

-- Insérer le Pack Nimba Verified
INSERT INTO network_packs (
  name,
  slug,
  description,
  price_monthly,
  price_yearly,
  features,
  active,
  display_order,
  created_at,
  updated_at
) VALUES (
  'Pack Nimba Verified',
  'nimba-verified',
  'Pack premium avec badge distinctif, visibilité prioritaire, IA intégrée, Business Intelligence et support VIP.',
  10000.00,
  99000.00,
  jsonb_build_array(
    'Profil "Nimba Verified" - Badge premium distinctif',
    'Visibilité prioritaire + Boost automatique de vos contenus',
    'Mise en relation illimitée & messagerie avancée (IA intégrée)',
    'Traduction automatique des messages',
    'Résumé de conversations par IA',
    'Suggestions de réponses professionnelles',
    'Opportunités illimitées + mise en avant sponsorisée hebdomadaire',
    'Accès complet illimité aux coordonnées des entreprises',
    'Tableau de bord Business Intelligence',
    'Statistiques : Qui consulte votre profil',
    'Analyse : Quels secteurs vous recherchent',
    'Cartographie des opportunités par région',
    'Score d''influence réseau',
    'Filtre Premium : "Entreprises similaires & compatibles"',
    'Recommandations intelligentes basées sur votre activité',
    'Accès aux Événements Privés Lengo Network',
    'Webinars exclusifs, rencontres business, sessions de mentoring',
    'Support VIP avec gestionnaire de compte dédié',
    'Temps de réponse prioritaire garanti',
    'Accès anticipé aux futures intégrations (API, IA, modules avancés)'
  ),
  true,
  3,
  now(),
  now()
) ON CONFLICT (slug) DO NOTHING;

-- Log de l'action
INSERT INTO platform_activity_logs (
  action,
  entity_type,
  entity_id,
  details,
  created_at
) 
SELECT 
  'create_network_pack',
  'network_pack',
  id,
  json_build_object(
    'pack_name', 'Pack Nimba Verified',
    'price_monthly', 10000,
    'price_yearly', 99000
  ),
  now()
FROM network_packs
WHERE slug = 'nimba-verified'
AND NOT EXISTS (
  SELECT 1 FROM platform_activity_logs 
  WHERE action = 'create_network_pack' 
  AND entity_type = 'network_pack'
  AND details->>'pack_name' = 'Pack Nimba Verified'
);
