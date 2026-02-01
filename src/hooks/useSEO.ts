import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

interface SEOData {
  meta_title: string;
  meta_description: string;
  meta_keywords: string[];
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  og_type: string;
  twitter_card: string;
  twitter_title: string | null;
  twitter_description: string | null;
  twitter_image: string | null;
  structured_data: any;
  robots_meta: string;
}

export function useSEO(pagePath: string) {
  const [seoData, setSeoData] = useState<SEOData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSEOData();
  }, [pagePath]);

  const loadSEOData = async () => {
    try {
      const { data, error } = await supabase
        .from('seo_pages')
        .select('*')
        .eq('page_path', pagePath)
        .eq('is_active', true)
        .maybeSingle();

      if (!error && data) {
        setSeoData(data);

        // Mettre à jour les meta tags
        updateMetaTags(data);
      } else {
        // Données SEO par défaut si pas trouvées
        const defaultSEO: SEOData = {
          meta_title: 'Lengo360 - Plateforme de Gestion d\'Entreprise',
          meta_description: 'Solution complète pour gérer votre entreprise: comptabilité, facturation, CRM, RH, stocks.',
          meta_keywords: ['ERP', 'gestion entreprise', 'comptabilité', 'facturation'],
          canonical_url: null,
          og_title: 'Lengo360',
          og_description: 'Plateforme de Gestion d\'Entreprise',
          og_image: 'https://lengo360.com/og-image.png',
          og_type: 'website',
          twitter_card: 'summary_large_image',
          twitter_title: 'Lengo360',
          twitter_description: 'Plateforme de Gestion d\'Entreprise',
          twitter_image: 'https://lengo360.com/og-image.png',
          structured_data: null,
          robots_meta: 'index, follow'
        };
        setSeoData(defaultSEO);
        updateMetaTags(defaultSEO);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const updateMetaTags = (data: SEOData) => {
    // Title
    document.title = data.meta_title;

    // Meta description
    updateMetaTag('name', 'description', data.meta_description);

    // Meta keywords
    if (data.meta_keywords && data.meta_keywords.length > 0) {
      updateMetaTag('name', 'keywords', data.meta_keywords.join(', '));
    }

    // Robots
    updateMetaTag('name', 'robots', data.robots_meta);

    // Canonical URL
    if (data.canonical_url) {
      updateLinkTag('canonical', data.canonical_url);
    }

    // Open Graph
    updateMetaTag('property', 'og:title', data.og_title || data.meta_title);
    updateMetaTag('property', 'og:description', data.og_description || data.meta_description);
    updateMetaTag('property', 'og:type', data.og_type);
    if (data.og_image) {
      updateMetaTag('property', 'og:image', data.og_image);
    }
    updateMetaTag('property', 'og:url', window.location.href);

    // Twitter Card
    updateMetaTag('name', 'twitter:card', data.twitter_card);
    updateMetaTag('name', 'twitter:title', data.twitter_title || data.meta_title);
    updateMetaTag('name', 'twitter:description', data.twitter_description || data.meta_description);
    if (data.twitter_image) {
      updateMetaTag('name', 'twitter:image', data.twitter_image);
    }

    // Structured Data
    if (data.structured_data) {
      updateStructuredData(data.structured_data);
    }
  };

  const updateMetaTag = (attribute: string, key: string, value: string) => {
    let element = document.querySelector(`meta[${attribute}="${key}"]`);
    if (!element) {
      element = document.createElement('meta');
      element.setAttribute(attribute, key);
      document.head.appendChild(element);
    }
    element.setAttribute('content', value);
  };

  const updateLinkTag = (rel: string, href: string) => {
    let element = document.querySelector(`link[rel="${rel}"]`);
    if (!element) {
      element = document.createElement('link');
      element.setAttribute('rel', rel);
      document.head.appendChild(element);
    }
    element.setAttribute('href', href);
  };

  const updateStructuredData = (data: any) => {
    let script = document.querySelector('script[type="application/ld+json"]');
    if (!script) {
      script = document.createElement('script');
      script.setAttribute('type', 'application/ld+json');
      document.head.appendChild(script);
    }
    script.textContent = JSON.stringify(data);
  };

  return { seoData, loading };
}
