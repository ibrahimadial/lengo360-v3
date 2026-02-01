import { useState, useEffect, useRef } from 'react';
import { Facebook, Twitter, Linkedin, Instagram, Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';

declare global {
  interface Window {
    turnstile?: {
      render: (container: HTMLElement, options: {
        sitekey: string;
        callback?: (token: string) => void;
        theme?: string;
      }) => string;
      reset: (widgetId: string) => void;
      remove: (widgetId: string) => void;
    };
  }
}

export default function Footer() {
  const [footerLogo, setFooterLogo] = useState<string>('');
  const [platformLogo, setPlatformLogo] = useState<string>('');
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [email, setEmail] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [turnstileToken, setTurnstileToken] = useState<string>('');
  const [turnstileEnabled, setTurnstileEnabled] = useState(false);
  const [turnstileSiteKey, setTurnstileSiteKey] = useState<string>('');
  const [turnstileLoaded, setTurnstileLoaded] = useState(false);
  const [turnstileError, setTurnstileError] = useState(false);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string>('');
  const loadTimeoutRef = useRef<NodeJS.Timeout | null>(null);

  useEffect(() => {
    loadPlatformSettings();
  }, []);

  const loadPlatformSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('footer_logo_url, platform_logo_url, turnstile_enabled, turnstile_site_key')
        .maybeSingle();

      if (error) throw error;

      if (data) {
        if (data.turnstile_enabled && data.turnstile_site_key) {
          setTurnstileEnabled(true);
          setTurnstileSiteKey(data.turnstile_site_key);
        }

        const logoUrl = data?.footer_logo_url || data?.platform_logo_url;

        if (logoUrl) {
          const img = new Image();
          img.onload = () => {
            if (data?.footer_logo_url) {
              setFooterLogo(data.footer_logo_url);
            }
            if (data?.platform_logo_url) {
              setPlatformLogo(data.platform_logo_url);
            }
            setLogoLoaded(true);
          };
          img.onerror = () => {
            setLogoLoaded(true);
          };
          img.src = logoUrl;
        } else {
          setLogoLoaded(true);
        }
      } else {
        setLogoLoaded(true);
      }
    } catch (error) {
      setLogoLoaded(true);
    }
  };

  useEffect(() => {
    if (turnstileEnabled && turnstileSiteKey && !document.querySelector('script[src*="turnstile"]')) {
      const script = document.createElement('script');
      script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
      script.async = true;
      script.defer = true;
      script.onload = () => {
        setTurnstileLoaded(true);
        if (loadTimeoutRef.current) {
          clearTimeout(loadTimeoutRef.current);
        }
      };
      script.onerror = () => {
        setTurnstileError(true);
        setTurnstileLoaded(true);
      };
      document.head.appendChild(script);

      loadTimeoutRef.current = setTimeout(() => {
        if (!window.turnstile) {
          setTurnstileError(true);
          setTurnstileLoaded(true);
        }
      }, 10000);
    } else if (!turnstileEnabled) {
      setTurnstileLoaded(true);
    }

    return () => {
      if (loadTimeoutRef.current) {
        clearTimeout(loadTimeoutRef.current);
      }
    };
  }, [turnstileEnabled, turnstileSiteKey]);

  useEffect(() => {
    if (turnstileEnabled && turnstileSiteKey && turnstileLoaded && turnstileRef.current && window.turnstile && !widgetIdRef.current && !turnstileError) {
      try {
        widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
          sitekey: turnstileSiteKey,
          callback: (token: string) => {
            setTurnstileToken(token);
          },
          theme: 'dark'
        });
      } catch (error) {
        setTurnstileError(true);
      }
    }

    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (e) {
        }
        widgetIdRef.current = '';
      }
    };
  }, [turnstileEnabled, turnstileSiteKey, turnstileLoaded]);

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!email || !email.trim()) {
      setMessage({ type: 'error', text: 'Veuillez entrer une adresse email' });
      return;
    }

    if (turnstileEnabled && !turnstileToken && !turnstileError) {
      setMessage({ type: 'error', text: 'Veuillez compléter la vérification anti-robot' });
      return;
    }

    setIsSubmitting(true);
    setMessage(null);

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const response = await fetch(`${supabaseUrl}/functions/v1/subscribe-newsletter`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          source: 'footer',
          turnstileToken: turnstileToken || undefined
        }),
      });

      const data = await response.json();

      if (data.success) {
        setMessage({ type: 'success', text: data.message });
        setEmail('');
        setTurnstileToken('');
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
        }
      } else {
        setMessage({ type: 'error', text: data.error || 'Erreur lors de l\'inscription' });
        if (widgetIdRef.current && window.turnstile) {
          window.turnstile.reset(widgetIdRef.current);
        }
      }
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur de connexion au serveur' });
      if (widgetIdRef.current && window.turnstile) {
        window.turnstile.reset(widgetIdRef.current);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <footer className="bg-dark text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid md:grid-cols-4 gap-8 mb-8">
          <div>
            <div className="flex items-center space-x-2 mb-4">
              {!logoLoaded ? (
                // Skeleton pendant le chargement
                <div className="flex items-center space-x-2">
                  <div className="w-10 h-10 bg-gray-700 rounded-lg animate-pulse"></div>
                  <div className="h-6 w-32 bg-gray-700 rounded animate-pulse"></div>
                </div>
              ) : (footerLogo || platformLogo) ? (
                <img
                  src={footerLogo || platformLogo}
                  alt="Platform Logo"
                  className="h-10 object-contain"
                />
              ) : (
                <>
                  <div className="w-10 h-10 bg-primary rounded-lg flex items-center justify-center">
                    <span className="text-white font-bold text-xl">L</span>
                  </div>
                  <span className="text-xl font-bold">Lengo 360</span>
                </>
              )}
            </div>
            <p className="text-gray-400 mb-4">La plateforme complète de gestion d'entreprise pour l'Afrique.</p>
            <div className="flex gap-3">
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-primary transition"><Facebook size={20} /></a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-primary transition"><Twitter size={20} /></a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-primary transition"><Linkedin size={20} /></a>
              <a href="#" className="w-10 h-10 bg-gray-800 rounded-lg flex items-center justify-center hover:bg-primary transition"><Instagram size={20} /></a>
            </div>
          </div>
          <div><h3 className="font-semibold text-lg mb-4">Produit</h3><ul className="space-y-2"><li><a href="/services" className="text-gray-400 hover:text-primary transition">Services</a></li><li><a href="/tarifs" className="text-gray-400 hover:text-primary transition">Tarifs</a></li></ul></div>
          <div><h3 className="font-semibold text-lg mb-4">Entreprise</h3><ul className="space-y-2"><li><a href="/about" className="text-gray-400 hover:text-primary transition">À propos</a></li><li><a href="/contact" className="text-gray-400 hover:text-primary transition">Contact</a></li><li><a href="/blog" className="text-gray-400 hover:text-primary transition">Blog</a></li></ul></div>
          <div>
            <h3 className="font-semibold text-lg mb-4">Newsletter</h3>
            <p className="text-gray-400 text-sm mb-4">Restez informé de nos dernières actualités</p>
            <form onSubmit={handleNewsletterSubmit} className="flex flex-col gap-2">
              <input
                type="email"
                placeholder="Votre email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={isSubmitting}
                className="px-4 py-2 bg-gray-800 border border-gray-700 rounded-lg text-white placeholder-gray-500 focus:outline-none focus:border-primary transition disabled:opacity-50"
              />
              {turnstileEnabled && !turnstileError && (
                <div ref={turnstileRef} className="flex justify-center"></div>
              )}
              {turnstileError && (
                <p className="text-sm text-red-400">
                  Erreur de chargement de la vérification anti-robot. Veuillez réessayer plus tard.
                </p>
              )}
              <button
                type="submit"
                disabled={isSubmitting || (turnstileEnabled && !turnstileToken && !turnstileError)}
                className="px-4 py-2 bg-primary hover:bg-orange-600 rounded-lg font-semibold transition flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <Mail size={18} />
                {isSubmitting ? 'Inscription...' : "S'abonner"}
              </button>
              {message && (
                <p className={`text-sm ${message.type === 'success' ? 'text-green-400' : 'text-red-400'}`}>
                  {message.text}
                </p>
              )}
            </form>
          </div>
        </div>
        <div className="border-t border-gray-800 pt-8 flex flex-col sm:flex-row justify-between items-center gap-4">
          <p className="text-gray-400 text-sm">© 2025 Lengo 360. Tous droits réservés.</p>
          <div className="flex flex-col sm:flex-row gap-4 sm:gap-6 text-sm items-center">
            <div className="flex gap-6">
              <a href="/legal-notice" className="text-gray-400 hover:text-primary transition">Mentions légales</a>
              <a href="/privacy-policy" className="text-gray-400 hover:text-primary transition">Politique de confidentialité</a>
            </div>
            <p className="text-gray-400 text-xs">By EASY LINK GUINEA</p>
          </div>
        </div>
      </div>
    </footer>
  );
}
