/*
  # Add Remaining Portal Tables with Demo Data

  1. New Tables
    - `newsletter_subscribers` - Newsletter subscriptions
    - `integration_requests` - User requests for integrations
    - `support_tickets` - Support tickets
    - `platform_activity_logs` - Activity tracking

  2. Demo Data
    - Sample newsletter subscribers
    - Sample integration requests
    - Sample support tickets
    - Sample blog articles
    - Sample companies and subscriptions
*/

-- 1. Create newsletter_subscribers table
CREATE TABLE IF NOT EXISTS newsletter_subscribers (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  email text UNIQUE NOT NULL,
  status text DEFAULT 'subscribed' CHECK (status IN ('subscribed', 'unsubscribed', 'bounced')),
  source text DEFAULT 'website',
  ip_address text,
  user_agent text,
  confirmed_at timestamptz,
  unsubscribed_at timestamptz,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_email ON newsletter_subscribers(email);
CREATE INDEX IF NOT EXISTS idx_newsletter_subscribers_status ON newsletter_subscribers(status);
ALTER TABLE newsletter_subscribers DISABLE ROW LEVEL SECURITY;

-- 2. Create integration_requests table
CREATE TABLE IF NOT EXISTS integration_requests (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  integration_name text NOT NULL,
  description text NOT NULL,
  use_case text,
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'critical')),
  status text DEFAULT 'pending' CHECK (status IN ('pending', 'under_review', 'planned', 'in_development', 'completed', 'rejected')),
  admin_notes text,
  votes integer DEFAULT 0,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_integration_requests_company ON integration_requests(company_id);
CREATE INDEX IF NOT EXISTS idx_integration_requests_status ON integration_requests(status);
ALTER TABLE integration_requests DISABLE ROW LEVEL SECURITY;

-- 3. Create support_tickets table (regular support, not VIP)
CREATE TABLE IF NOT EXISTS support_tickets (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id uuid REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  user_id uuid REFERENCES profiles(id) ON DELETE CASCADE NOT NULL,
  subject text NOT NULL,
  message text NOT NULL,
  status text DEFAULT 'open' CHECK (status IN ('open', 'in_progress', 'resolved', 'closed')),
  priority text DEFAULT 'medium' CHECK (priority IN ('low', 'medium', 'high', 'urgent')),
  assigned_to uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  created_at timestamptz DEFAULT now(),
  updated_at timestamptz DEFAULT now(),
  resolved_at timestamptz
);

CREATE INDEX IF NOT EXISTS idx_support_tickets_company ON support_tickets(company_id);
CREATE INDEX IF NOT EXISTS idx_support_tickets_status ON support_tickets(status);
ALTER TABLE support_tickets DISABLE ROW LEVEL SECURITY;

-- 4. Create platform_activity_logs table
CREATE TABLE IF NOT EXISTS platform_activity_logs (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  admin_id uuid REFERENCES platform_admins(id) ON DELETE SET NULL,
  action text NOT NULL,
  entity_type text NOT NULL,
  entity_id uuid,
  details jsonb,
  ip_address text,
  user_agent text,
  created_at timestamptz DEFAULT now()
);

CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_admin ON platform_activity_logs(admin_id);
CREATE INDEX IF NOT EXISTS idx_platform_activity_logs_created_at ON platform_activity_logs(created_at DESC);
ALTER TABLE platform_activity_logs DISABLE ROW LEVEL SECURITY;

-- 5. Insert demo newsletter subscribers
INSERT INTO newsletter_subscribers (email, status, source, confirmed_at) VALUES
('marie.kouyate@gmail.com', 'subscribed', 'website', now()),
('ibrahima.diallo@yahoo.fr', 'subscribed', 'landing_page', now()),
('fatoumata.balde@gmail.com', 'subscribed', 'website', now()),
('alpha.barry@outlook.com', 'subscribed', 'landing_page', now()),
('kadiatou.sylla@gmail.com', 'subscribed', 'website', now())
ON CONFLICT (email) DO NOTHING;

-- 6. Insert demo blog articles
INSERT INTO blog_articles (
  title, slug, excerpt, content, category, tags, author_name, status, published_at, read_time
) VALUES
(
  'Les 10 Erreurs à Éviter en Gestion d''Entreprise',
  '10-erreurs-gestion-entreprise',
  'Découvrez les erreurs les plus courantes que font les entrepreneurs et comment les éviter pour assurer la pérennité de votre entreprise.',
  '<h2>Introduction</h2><p>La gestion d''une entreprise n''est jamais une tâche facile. Même les entrepreneurs les plus expérimentés peuvent commettre des erreurs qui peuvent coûter cher...</p>',
  'gestion',
  ARRAY['gestion', 'entreprise', 'conseils'],
  'Dr. Mamadou DIALLO',
  'published',
  now() - interval '2 days',
  '8 min'
),
(
  'Comment Optimiser Votre Comptabilité avec Lengo360',
  'optimiser-comptabilite-lengo360',
  'Apprenez à utiliser les fonctionnalités avancées de Lengo360 pour automatiser et simplifier votre comptabilité.',
  '<h2>La comptabilité simplifiée</h2><p>Avec Lengo360, gérez votre comptabilité en toute simplicité grâce à nos outils intelligents...</p>',
  'finance',
  ARRAY['comptabilité', 'finance', 'lengo360'],
  'Fatoumata BALDE',
  'published',
  now() - interval '5 days',
  '6 min'
),
(
  'L''Intelligence Artificielle au Service des PME Africaines',
  'ia-pme-africaines',
  'Comment l''IA transforme la gestion des entreprises en Afrique et les opportunités qu''elle offre.',
  '<h2>L''IA pour tous</h2><p>L''intelligence artificielle n''est plus réservée aux grandes entreprises. Découvrez comment Yiri IA peut vous aider...</p>',
  'innovation',
  ARRAY['ia', 'innovation', 'technologie'],
  'Ibrahima SYLLA',
  'published',
  now() - interval '1 week',
  '10 min'
)
ON CONFLICT (slug) DO NOTHING;

-- 7. Insert demo contact messages
INSERT INTO contact_messages (name, email, phone, subject, message, country, status) VALUES
('Alpha DIALLO', 'alpha.diallo@gmail.com', '+224 620 123 456', 'Demande d''information sur les tarifs', 'Bonjour, je souhaiterais obtenir plus d''informations sur vos différents forfaits et leurs tarifs.', 'guinea', 'new'),
('Aissatou BARRY', 'aissatou.barry@yahoo.fr', '+224 628 987 654', 'Problème de connexion', 'Je n''arrive pas à me connecter à mon compte depuis ce matin.', 'guinea', 'read'),
('Mohamed CAMARA', 'mohamed.camara@outlook.com', '+212 6 12 34 56 78', 'Intégration avec mon logiciel comptable', 'Est-il possible d''intégrer Lengo360 avec mon logiciel comptable existant?', 'morocco', 'new')
ON CONFLICT DO NOTHING;

-- 8. Update blog categories article count
UPDATE blog_categories SET article_count = (
  SELECT COUNT(*) FROM blog_articles 
  WHERE blog_articles.category = blog_categories.slug 
  AND blog_articles.status = 'published'
);
