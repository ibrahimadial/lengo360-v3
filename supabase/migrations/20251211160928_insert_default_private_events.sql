/*
  # Insert Default Private Events
  
  1. Data Insertion
    - Add sample private events for Nimba Verified members
    - Include various event types (webinar, networking, mentoring, workshop)
    - Set future dates for events
*/

-- Insert default private events
INSERT INTO private_events (title, description, type, date, time, duration, location, max_participants, speaker, topics, is_active)
VALUES
  (
    'Webinar : Stratégies de Croissance en Afrique',
    'Découvrez les meilleures pratiques pour développer votre entreprise sur le marché africain avec des experts reconnus.',
    'webinar',
    '2025-12-15',
    '14:00',
    '2h',
    'En ligne',
    100,
    'Dr. Aminata Touré - Expert en Développement Économique',
    '["Expansion internationale", "Financement", "Partenariats stratégiques"]'::jsonb,
    true
  ),
  (
    'Networking Business Breakfast',
    'Rencontrez des entrepreneurs et dirigeants d''entreprises autour d''un petit-déjeuner exclusif. Échangez, partagez vos expériences et créez des opportunités.',
    'networking',
    '2025-12-20',
    '08:30',
    '2h30',
    'Sofitel Abidjan Hôtel Ivoire',
    50,
    NULL,
    '["Networking", "Partenariats", "Innovation"]'::jsonb,
    true
  ),
  (
    'Session de Mentoring : Leadership & Management',
    'Session privée de mentoring avec des leaders expérimentés pour développer vos compétences en leadership et gestion d''équipe.',
    'mentoring',
    '2025-12-18',
    '10:00',
    '1h30',
    'En ligne',
    20,
    'Jean-Marc Kouadio - CEO & Executive Coach',
    '["Leadership", "Management", "Développement personnel"]'::jsonb,
    true
  ),
  (
    'Atelier : Marketing Digital et E-commerce',
    'Atelier pratique pour maîtriser les outils du marketing digital et développer votre présence en ligne.',
    'workshop',
    '2025-12-22',
    '15:00',
    '3h',
    'Impact Hub Abidjan',
    30,
    'Sarah Diallo - Digital Marketing Expert',
    '["Marketing digital", "Réseaux sociaux", "E-commerce"]'::jsonb,
    true
  ),
  (
    'Webinar : Intelligence Artificielle pour les PME',
    'Comment les PME peuvent tirer profit de l''IA pour optimiser leurs opérations et rester compétitives.',
    'webinar',
    '2025-12-25',
    '11:00',
    '1h30',
    'En ligne',
    150,
    'Prof. Koffi Mensah - Expert en IA',
    '["Intelligence artificielle", "Transformation digitale", "Innovation"]'::jsonb,
    true
  ),
  (
    'Table Ronde : Financement et Levée de Fonds',
    'Échangez avec des investisseurs et experts du financement pour comprendre les meilleures stratégies de levée de fonds.',
    'networking',
    '2026-01-10',
    '14:30',
    '2h',
    'En ligne',
    75,
    'Panel d''investisseurs et entrepreneurs',
    '["Financement", "Levée de fonds", "Investisseurs", "Stratégie"]'::jsonb,
    true
  ),
  (
    'Atelier : Gestion Financière pour Entrepreneurs',
    'Apprenez les bases de la gestion financière et de la comptabilité pour mieux piloter votre entreprise.',
    'workshop',
    '2026-01-15',
    '09:00',
    '4h',
    'Centre d''Affaires Plateau',
    25,
    'Marie Kouassi - Expert-comptable certifiée',
    '["Gestion financière", "Comptabilité", "Budget", "Trésorerie"]'::jsonb,
    true
  ),
  (
    'Mentorat : Scaling Your Business',
    'Session exclusive de mentorat pour les entrepreneurs prêts à passer à l''échelle supérieure.',
    'mentoring',
    '2026-01-20',
    '16:00',
    '2h',
    'En ligne',
    15,
    'David N''Guessan - Serial Entrepreneur',
    '["Croissance", "Scale-up", "Organisation", "Stratégie"]'::jsonb,
    true
  )
ON CONFLICT DO NOTHING;
