/*
  # Marquer les départements existants comme départements par défaut

  1. Mise à jour
    - Marquer les départements créés initialement comme départements par défaut
    - Synchroniser avec les nouveaux départements prédéfinis

  2. Notes
    - Mise à jour uniquement des départements qui font partie de la liste prédéfinie
*/

-- Marquer les départements de la liste prédéfinie comme départements par défaut
UPDATE departments
SET is_default = true
WHERE name IN (
  'Direction Générale',
  'Ressources Humaines',
  'Comptabilité/Finance',
  'Commercial/Ventes',
  'Marketing',
  'Production',
  'Achats',
  'Logistique',
  'Informatique/IT',
  'Service Client',
  'Recherche & Développement',
  'Qualité',
  'Administration',
  'Juridique',
  'Communication',
  'Relations Publiques',
  'Sécurité',
  'Maintenance',
  'Audit Interne',
  'Contrôle de Gestion',
  'Formation',
  'HSE',
  'Export/Import',
  'Gestion de Projets',
  'Innovation',
  'Support Technique',
  'Relations Clients',
  'Développement Commercial',
  'E-commerce',
  'Data/Analytics',
  'Design/Créatif',
  'Conformité',
  'Trésorerie',
  'Fiscalité',
  'Réception/Accueil',
  'Méthodes',
  'Planning',
  'Bureau d''Études',
  'SAV',
  'Expédition',
  'Réception Marchandises',
  'Paie',
  'Facturation',
  'Contentieux'
) AND is_default = false;
