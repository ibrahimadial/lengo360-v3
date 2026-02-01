/*
  # Add Notion Integration

  1. Changes
    - Adds Notion to platform_integrations table
    - Configured as unavailable by default
    - Beta status enabled

  2. Features
    - Synchronisation de notes
    - Base de connaissances
    - Collaboration d'équipe
*/

-- Insert Notion integration
INSERT INTO platform_integrations (integration_type, name, description, icon_name, color, is_available, is_beta, features, sort_order)
VALUES (
  'notion',
  'Notion',
  'Synchronisez vos notes et bases de connaissances avec Notion',
  'BookOpen',
  'bg-gray-800',
  false,
  true,
  '["Synchronisation de notes", "Base de connaissances", "Collaboration d''équipe", "Templates personnalisés"]'::jsonb,
  7
)
ON CONFLICT (integration_type) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon_name = EXCLUDED.icon_name,
  color = EXCLUDED.color,
  features = EXCLUDED.features,
  sort_order = EXCLUDED.sort_order;
