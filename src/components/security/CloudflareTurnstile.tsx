import React, { useEffect, useRef, useState } from 'react';
import { Shield, Loader2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface CloudflareTurnstileProps {
  onVerified: () => void;
}

declare global {
  interface Window {
    turnstile?: {
      render: (container: string | HTMLElement, options: {
        sitekey: string;
        callback: (token: string) => void;
        'error-callback'?: () => void;
        theme?: 'light' | 'dark' | 'auto';
        size?: 'normal' | 'compact';
      }) => string;
      remove: (widgetId: string) => void;
    };
    onloadTurnstileCallback?: () => void;
  }
}

export default function CloudflareTurnstile({ onVerified }: CloudflareTurnstileProps) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [siteKey, setSiteKey] = useState<string | null>(null);
  const [isVerifying, setIsVerifying] = useState(false);
  const turnstileRef = useRef<HTMLDivElement>(null);
  const widgetIdRef = useRef<string | null>(null);
  const retryCountRef = useRef<number>(0);
  const isInitializedRef = useRef<boolean>(false);

  useEffect(() => {
    loadTurnstileSettings();
  }, []);

  const loadTurnstileSettings = async () => {
    try {
      const hostname = window.location.hostname;
      const isDevEnvironment =
        hostname === 'localhost' ||
        hostname === '127.0.0.1' ||
        hostname.includes('webcontainer-api.io') ||
        hostname.includes('stackblitz.io') ||
        hostname.includes('codesandbox.io');

      if (isDevEnvironment) {
        sessionStorage.setItem('turnstile_verified', 'true');
        sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
        onVerified();
        return;
      }

      const { data, error } = await supabase
        .from('platform_settings')
        .select('turnstile_enabled, turnstile_site_key')
        .single();

      if (error) throw error;

      if (!data?.turnstile_enabled) {
        onVerified();
        return;
      }

      if (!data?.turnstile_site_key) {
        setError('Configuration Turnstile manquante');
        setIsLoading(false);
        return;
      }

      setSiteKey(data.turnstile_site_key);
      loadTurnstileScript(data.turnstile_site_key);
    } catch (err) {
      setError('Erreur de chargement');
      setIsLoading(false);
    }
  };

  const loadTurnstileScript = (key: string) => {

    if (document.querySelector('script[src*="challenges.cloudflare.com"]')) {
      initializeTurnstile(key);
      return;
    }

    const script = document.createElement('script');
    script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js';
    script.async = true;
    script.defer = true;
    script.onload = () => {
      initializeTurnstile(key);
    };
    script.onerror = (e) => {
      setError(`Impossible de charger Cloudflare Turnstile. Vérifiez que le domaine "${window.location.hostname}" est autorisé dans votre configuration Cloudflare.`);
      setIsLoading(false);
    };
    document.head.appendChild(script);
  };

  const initializeTurnstile = (key: string) => {
    if (isInitializedRef.current) {
      return;
    }

    if (!window.turnstile || !turnstileRef.current) {
      retryCountRef.current += 1;

      if (retryCountRef.current >= 50) {
        setError(`Le widget Cloudflare Turnstile ne peut pas se charger. Vérifiez que le domaine "${window.location.hostname}" est autorisé dans votre configuration Cloudflare.`);
        setIsLoading(false);
        return;
      }

      setTimeout(() => initializeTurnstile(key), 100);
      return;
    }

    isInitializedRef.current = true;
    setIsLoading(false);

    try {
      widgetIdRef.current = window.turnstile.render(turnstileRef.current, {
        sitekey: key,
        callback: handleVerification,
        'error-callback': handleError,
        theme: 'light',
        size: 'normal',
      });
    } catch (err) {
      const errorMessage = err instanceof Error ? err.message : 'Erreur inconnue';
      setError(`Erreur: ${errorMessage}. Le domaine "${window.location.hostname}" doit être autorisé dans votre configuration Cloudflare Turnstile.`);
      isInitializedRef.current = false;
    }
  };

  const handleVerification = async (token: string) => {
    setIsVerifying(true);
    setError(null);

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-turnstile`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ token }),
      });

      const data = await response.json();

      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Vérification échouée');
      }

      sessionStorage.setItem('turnstile_verified', 'true');
      sessionStorage.setItem('turnstile_timestamp', Date.now().toString());
      onVerified();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Vérification échouée');
      setIsVerifying(false);
    }
  };

  const handleError = () => {
    setError(`Erreur de vérification. Le domaine "${window.location.hostname}" doit être autorisé dans votre configuration Cloudflare Turnstile.`);
    setIsVerifying(false);
  };

  useEffect(() => {
    return () => {
      if (widgetIdRef.current && window.turnstile) {
        try {
          window.turnstile.remove(widgetIdRef.current);
        } catch (err) {
        }
      }
    };
  }, []);

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-slate-100 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl p-8 max-w-md w-full">
        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="w-8 h-8 text-blue-600" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Vérification de sécurité
          </h2>
          <p className="text-gray-600">
            Veuillez compléter la vérification pour continuer
          </p>
        </div>

        <div className="flex flex-col items-center">
          <div ref={turnstileRef} className="mb-4"></div>

          {isLoading && (
            <div className="flex items-center justify-center py-8">
              <Loader2 className="w-8 h-8 text-blue-600 animate-spin" />
            </div>
          )}

          {isVerifying && (
            <div className="flex items-center gap-2 text-blue-600 mt-4">
              <Loader2 className="w-5 h-5 animate-spin" />
              <span>Vérification en cours...</span>
            </div>
          )}

          {error && (
            <div className="mt-4 p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm w-full">
              <p className="font-semibold mb-2">{error}</p>
              <div className="text-xs mt-2 text-gray-600 space-y-1">
                <p className="font-medium">Pour résoudre ce problème :</p>
                <ol className="list-decimal ml-4 space-y-1">
                  <li>Allez sur le tableau de bord Cloudflare Turnstile</li>
                  <li>Sélectionnez votre site</li>
                  <li>Dans "Domaines", ajoutez : <code className="bg-gray-100 px-1 rounded">{window.location.hostname}</code></li>
                  <li>Ajoutez aussi : <code className="bg-gray-100 px-1 rounded">localhost</code></li>
                  <li>Sauvegardez et réessayez</li>
                </ol>
              </div>
            </div>
          )}
        </div>

        <div className="mt-6 text-center text-xs text-gray-500">
          <p>Protégé par Cloudflare Turnstile</p>
        </div>
      </div>
    </div>
  );
}
