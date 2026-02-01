/*
  # Add Make Integration

  1. Changes
    - Adds Make (formerly Integromat) to platform_integrations table
    - Configured as unavailable by default
    - Beta status enabled

  2. Features
    - Automatisation de workflows
    - Connexion multi-applications
    - Scénarios personnalisés
*/

-- Insert Make integration
INSERT INTO platform_integrations (integration_type, name, description, icon_name, color, is_available, is_beta, features, sort_order)
VALUES (
  'make',
  'Make',
  'Automatisez vos workflows et connectez vos applications avec Make',
  'Workflow',
  'bg-purple-600',
  false,
  true,
  '["Automatisation de workflows", "Connexion multi-applications", "Scénarios personnalisés", "Déclencheurs et actions"]'::jsonb,
  8
)
ON CONFLICT (integration_type) DO UPDATE SET
  name = EXCLUDED.name,
  description = EXCLUDED.description,
  icon_name = EXCLUDED.icon_name,
  color = EXCLUDED.color,
  features = EXCLUDED.features,
  sort_order = EXCLUDED.sort_order;
