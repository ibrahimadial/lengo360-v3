/*
  # Système SEO Professionnel pour Lengo360

  ## Tables créées
  
  1. **seo_pages**
     - Gestion des métadonnées SEO par page
     - Meta title, description, keywords
     - Open Graph et Twitter Cards
     - Structured Data (JSON-LD)
     - Canonical URLs
     
  2. **seo_redirects**
     - Gestion des redirections 301/302
     - URLs anciennes vers nouvelles
     - Préservation du SEO
     
  3. **seo_schemas**
     - Templates de Schema.org
     - Organization, Product, Service, FAQ, etc.
     
  4. **seo_analytics**
     - Tracking des performances SEO
     - Positions sur Google
     - CTR, impressions, clics
     
  5. **seo_sitemap_config**
     - Configuration du sitemap XML
     - Fréquence de mise à jour
     - Priorités

  ## Sécurité
  - RLS désactivé pour portal admins
  - Accès public en lecture pour certaines données
*/

-- Table pour les métadonnées SEO par page
CREATE TABLE IF NOT EXISTS seo_pages (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_path text UNIQUE NOT NULL,
  page_name text NOT NULL,
  
  -- Meta tags basiques
  meta_title text NOT NULL,
  meta_description text NOT NULL,
  meta_keywords text[],
  canonical_url text,
  
  -- Open Graph (Facebook, LinkedIn)
  og_title text,
  og_description text,
  og_image text,
  og_type text DEFAULT 'website',
  og_locale text DEFAULT 'fr_FR',
  
  -- Twitter Cards
  twitter_card text DEFAULT 'summary_large_image',
  twitter_title text,
  twitter_description text,
  twitter_image text,
  twitter_site text,
  twitter_creator text,
  
  -- Structured Data (JSON-LD)
  structured_data jsonb,
  
  -- Paramètres avancés
  robots_meta text DEFAULT 'index, follow',
  hreflang jsonb, -- {"fr": "/fr/page", "en": "/en/page"}
  
  -- Analytics
  priority decimal(2,1) DEFAULT 0.8 CHECK (priority >= 0 AND priority <= 1),
  change_frequency text DEFAULT 'weekly',
  last_modified timestamp with time zone DEFAULT now(),
  
  -- Suivi
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES platform_admins(id)
);

-- Table pour les redirections SEO
CREATE TABLE IF NOT EXISTS seo_redirects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_path text UNIQUE NOT NULL,
  destination_path text NOT NULL,
  redirect_type integer DEFAULT 301 CHECK (redirect_type IN (301, 302, 307, 308)),
  is_active boolean DEFAULT true,
  
  -- Métriques
  hit_count integer DEFAULT 0,
  last_hit timestamp with time zone,
  
  -- Suivi
  notes text,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES platform_admins(id)
);

-- Table pour les schémas structurés réutilisables
CREATE TABLE IF NOT EXISTS seo_schemas (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  schema_name text UNIQUE NOT NULL,
  schema_type text NOT NULL, -- Organization, Product, Service, FAQ, etc.
  schema_data jsonb NOT NULL,
  
  description text,
  is_global boolean DEFAULT false, -- Appliqué sur toutes les pages si true
  is_active boolean DEFAULT true,
  
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now(),
  created_by uuid REFERENCES platform_admins(id)
);

-- Table pour le tracking SEO
CREATE TABLE IF NOT EXISTS seo_analytics (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  page_path text NOT NULL,
  
  -- Métriques Google Search Console
  keyword text,
  position decimal(5,2),
  impressions integer DEFAULT 0,
  clicks integer DEFAULT 0,
  ctr decimal(5,2), -- Click-through rate
  
  -- Métriques additionnelles
  country text,
  device text, -- desktop, mobile, tablet
  
  -- Date
  date date NOT NULL,
  
  created_at timestamp with time zone DEFAULT now()
);

-- Configuration du sitemap
CREATE TABLE IF NOT EXISTS seo_sitemap_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  domain text NOT NULL,
  
  -- Configuration globale
  default_change_frequency text DEFAULT 'weekly',
  default_priority decimal(2,1) DEFAULT 0.8,
  
  -- Pages à inclure/exclure
  include_patterns text[],
  exclude_patterns text[],
  
  -- Langues supportées
  languages jsonb, -- {"fr": "https://lengo360.com/fr", "en": "https://lengo360.com/en"}
  
  -- Mise à jour
  last_generated timestamp with time zone,
  auto_generate boolean DEFAULT true,
  generation_frequency text DEFAULT 'daily',
  
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Configuration robots.txt
CREATE TABLE IF NOT EXISTS seo_robots_config (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  
  -- Règles pour différents user agents
  user_agent text DEFAULT '*',
  allow_paths text[],
  disallow_paths text[],
  
  -- Sitemap
  sitemap_url text,
  
  -- Crawl delay
  crawl_delay integer,
  
  is_active boolean DEFAULT true,
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Backlinks tracking
CREATE TABLE IF NOT EXISTS seo_backlinks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  source_url text NOT NULL,
  target_url text NOT NULL,
  
  -- Métriques
  domain_authority integer,
  page_authority integer,
  anchor_text text,
  
  -- Status
  is_active boolean DEFAULT true,
  is_nofollow boolean DEFAULT false,
  last_checked timestamp with time zone DEFAULT now(),
  
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Mots-clés ciblés
CREATE TABLE IF NOT EXISTS seo_keywords (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  keyword text NOT NULL,
  target_page text,
  
  -- Métriques
  search_volume integer,
  competition text, -- low, medium, high
  current_position integer,
  target_position integer,
  
  -- Suivi
  priority text DEFAULT 'medium',
  notes text,
  
  created_at timestamp with time zone DEFAULT now(),
  updated_at timestamp with time zone DEFAULT now()
);

-- Index pour performance
CREATE INDEX IF NOT EXISTS idx_seo_pages_path ON seo_pages(page_path);
CREATE INDEX IF NOT EXISTS idx_seo_pages_active ON seo_pages(is_active);
CREATE INDEX IF NOT EXISTS idx_seo_redirects_source ON seo_redirects(source_path);
CREATE INDEX IF NOT EXISTS idx_seo_redirects_active ON seo_redirects(is_active);
CREATE INDEX IF NOT EXISTS idx_seo_analytics_page ON seo_analytics(page_path, date);
CREATE INDEX IF NOT EXISTS idx_seo_analytics_keyword ON seo_analytics(keyword);
CREATE INDEX IF NOT EXISTS idx_seo_backlinks_target ON seo_backlinks(target_url);
CREATE INDEX IF NOT EXISTS idx_seo_keywords_keyword ON seo_keywords(keyword);

-- Triggers pour updated_at
CREATE OR REPLACE FUNCTION update_seo_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER update_seo_pages_updated_at
  BEFORE UPDATE ON seo_pages
  FOR EACH ROW
  EXECUTE FUNCTION update_seo_updated_at();

CREATE TRIGGER update_seo_redirects_updated_at
  BEFORE UPDATE ON seo_redirects
  FOR EACH ROW
  EXECUTE FUNCTION update_seo_updated_at();

CREATE TRIGGER update_seo_schemas_updated_at
  BEFORE UPDATE ON seo_schemas
  FOR EACH ROW
  EXECUTE FUNCTION update_seo_updated_at();

-- Désactiver RLS pour les admins du portail
ALTER TABLE seo_pages ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_redirects ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_schemas ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_analytics ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_sitemap_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_robots_config ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_backlinks ENABLE ROW LEVEL SECURITY;
ALTER TABLE seo_keywords ENABLE ROW LEVEL SECURITY;

-- Policies: lecture publique pour seo_pages et seo_schemas (nécessaire pour le frontend)
CREATE POLICY "Public can read active SEO pages"
  ON seo_pages FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can read active SEO schemas"
  ON seo_schemas FOR SELECT
  USING (is_active = true);

CREATE POLICY "Public can read active redirects"
  ON seo_redirects FOR SELECT
  USING (is_active = true);

-- Insertion de données par défaut pour Lengo360
INSERT INTO seo_pages (page_path, page_name, meta_title, meta_description, meta_keywords, og_title, og_description, og_image, structured_data, priority) VALUES
('/', 'Accueil', 
 'Lengo360 - Plateforme de Gestion d''Entreprise Tout-en-Un | ERP Complet',
 'Lengo360 est la solution ERP complète pour gérer votre entreprise: comptabilité, facturation, CRM, RH, stocks, projets. Simple, puissant et adapté aux PME africaines.',
 ARRAY['ERP', 'gestion entreprise', 'comptabilité', 'facturation', 'CRM', 'RH', 'Afrique', 'PME', 'logiciel gestion'],
 'Lengo360 - La Solution ERP Complète pour Votre Entreprise',
 'Gérez toute votre entreprise avec une seule plateforme: comptabilité SYSCOHADA, facturation, CRM, RH, stocks et plus.',
 'https://lengo360.com/og-image.png',
 '{"@context": "https://schema.org", "@type": "SoftwareApplication", "name": "Lengo360", "applicationCategory": "BusinessApplication", "operatingSystem": "Web", "offers": {"@type": "Offer", "price": "0", "priceCurrency": "GNF"}}',
 1.0),

('/tarifs', 'Tarifs', 
 'Tarifs Lengo360 - Plans et Abonnements | Essai Gratuit 30 Jours',
 'Découvrez nos plans d''abonnement Lengo360: Starter, Business, Enterprise. Essai gratuit 30 jours sans carte bancaire. Tarifs transparents adaptés à votre entreprise.',
 ARRAY['tarifs Lengo360', 'prix ERP', 'abonnement', 'essai gratuit', 'plans'],
 'Plans et Tarifs Lengo360 - Trouvez l''Offre Adaptée à Votre Entreprise',
 'Plans flexibles avec essai gratuit de 30 jours. Starter, Business, Enterprise.',
 'https://lengo360.com/og-image.png',
 '{"@context": "https://schema.org", "@type": "PriceSpecification", "name": "Lengo360 Pricing"}',
 0.9),

('/services', 'Services', 
 'Services Lengo360 - Modules de Gestion d''Entreprise',
 'Découvrez tous les modules Lengo360: Comptabilité, Facturation, CRM, RH, Gestion de Stocks, Projets, E-commerce. Solution complète pour votre entreprise.',
 ARRAY['services ERP', 'modules gestion', 'fonctionnalités'],
 'Tous les Modules de Gestion Lengo360',
 'Comptabilité, CRM, RH, Stocks, Projets et plus.',
 'https://lengo360.com/og-image.png',
 '{"@context": "https://schema.org", "@type": "Service"}',
 0.9),

('/contact', 'Contact', 
 'Contactez Lengo360 - Support et Assistance | Guinée, Sénégal, Côte d''Ivoire',
 'Contactez notre équipe Lengo360. Support disponible en Guinée, Sénégal, Côte d''Ivoire. Réponse rapide et assistance personnalisée.',
 ARRAY['contact Lengo360', 'support', 'assistance', 'aide'],
 'Contactez l''Équipe Lengo360',
 'Notre équipe est à votre écoute pour répondre à toutes vos questions.',
 'https://lengo360.com/og-image.png',
 '{"@context": "https://schema.org", "@type": "ContactPage"}',
 0.7),

('/blog', 'Blog', 
 'Blog Lengo360 - Conseils et Astuces Gestion d''Entreprise',
 'Articles, guides et conseils pour mieux gérer votre entreprise en Afrique. Comptabilité, fiscalité, management, digitalisation.',
 ARRAY['blog entreprise', 'conseils gestion', 'articles'],
 'Blog Lengo360 - Ressources pour Entrepreneurs',
 'Guides, conseils et astuces pour gérer votre entreprise efficacement.',
 'https://lengo360.com/og-image.png',
 '{"@context": "https://schema.org", "@type": "Blog"}',
 0.8);

-- Schéma Organization global
INSERT INTO seo_schemas (schema_name, schema_type, schema_data, is_global, description) VALUES
('lengo360-organization', 'Organization', '{
  "@context": "https://schema.org",
  "@type": "Organization",
  "name": "Lengo360",
  "url": "https://lengo360.com",
  "logo": "https://lengo360.com/logo_yiri.svg",
  "description": "Plateforme ERP complète pour la gestion d''entreprise en Afrique",
  "foundingDate": "2024",
  "contactPoint": {
    "@type": "ContactPoint",
    "contactType": "Customer Service",
    "email": "contact@lengo360.com"
  },
  "sameAs": [
    "https://www.facebook.com/lengo360",
    "https://www.linkedin.com/company/lengo360",
    "https://twitter.com/lengo360"
  ],
  "areaServed": {
    "@type": "Country",
    "name": ["Guinea", "Senegal", "Ivory Coast", "Mali", "Burkina Faso"]
  }
}', true, 'Informations globales sur l''organisation Lengo360');

-- Configuration du sitemap
INSERT INTO seo_sitemap_config (domain, include_patterns, exclude_patterns, languages) VALUES
('https://lengo360.com', 
 ARRAY['/', '/tarifs', '/services', '/contact', '/blog', '/about', '/legal', '/privacy'],
 ARRAY['/workspace/*', '/dashboard/*', '/portal/*', '/login', '/register'],
 '{"fr": "https://lengo360.com"}'::jsonb);

-- Configuration robots.txt
INSERT INTO seo_robots_config (user_agent, allow_paths, disallow_paths, sitemap_url) VALUES
('*', 
 ARRAY['/', '/tarifs', '/services', '/contact', '/blog'],
 ARRAY['/workspace/', '/dashboard/', '/portal/', '/api/', '/functions/'],
 'https://lengo360.com/sitemap.xml');

-- Mots-clés principaux à cibler
INSERT INTO seo_keywords (keyword, target_page, search_volume, competition, target_position, priority) VALUES
('logiciel gestion entreprise afrique', '/', 5000, 'medium', 1, 'high'),
('ERP PME Guinée', '/', 1000, 'low', 1, 'high'),
('comptabilité SYSCOHADA', '/services', 2000, 'medium', 1, 'high'),
('logiciel facturation Guinée', '/services', 1500, 'low', 1, 'high'),
('CRM Afrique', '/services', 3000, 'medium', 3, 'medium'),
('gestion stock entreprise', '/services', 2500, 'medium', 3, 'medium'),
('logiciel RH Afrique', '/services', 2000, 'medium', 5, 'medium');
