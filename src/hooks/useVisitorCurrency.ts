import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

interface CountryInfo {
  code: string;
  name: string;
  currency: string;
}

export function useVisitorCurrency() {
  const [currency, setCurrency] = useState<string>('');
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    detectVisitorCurrency();

    const handleCurrencyChange = (event: CustomEvent) => {
      const { currency: newCurrency, countryCode: newCountryCode } = event.detail;
      setCurrency(newCurrency);
      if (newCountryCode) {
        setCountryCode(newCountryCode);
      }
    };

    window.addEventListener('currencyChanged', handleCurrencyChange as EventListener);

    return () => {
      window.removeEventListener('currencyChanged', handleCurrencyChange as EventListener);
    };
  }, []);

  const detectVisitorCurrency = async () => {
    try {
      const savedCurrency = localStorage.getItem('visitor_currency');
      const savedCountry = localStorage.getItem('visitor_country');
      const savedTimestamp = localStorage.getItem('visitor_currency_timestamp');

      const now = Date.now();
      const ONE_DAY = 24 * 60 * 60 * 1000;

      if (savedCurrency && savedCountry && savedTimestamp) {
        const timestamp = parseInt(savedTimestamp);
        if (now - timestamp < ONE_DAY) {
          setCurrency(savedCurrency);
          setCountryCode(savedCountry);
          setLoading(false);
          return;
        }
      }

      let detectedCountry = await detectCountryFromIP();

      if (!detectedCountry) {
        detectedCountry = detectCountryFromBrowser();
      }

      if (detectedCountry) {
        const currencyForCountry = await getCurrencyForCountry(detectedCountry);

        if (currencyForCountry) {
          setCurrency(currencyForCountry);
          setCountryCode(detectedCountry);

          localStorage.setItem('visitor_currency', currencyForCountry);
          localStorage.setItem('visitor_country', detectedCountry);
          localStorage.setItem('visitor_currency_timestamp', now.toString());
        } else {
          setCurrency('GNF');
        }
      } else {
        setCurrency('GNF');
      }
    } catch (error) {
      setCurrency('GNF');
    } finally {
      setLoading(false);
    }
  };

  const detectCountryFromIP = async (): Promise<string | null> => {
    const IP_CACHE_KEY = 'visitor_ip_detection_cache';
    const IP_CACHE_TIMESTAMP_KEY = 'visitor_ip_detection_timestamp';
    const SEVEN_DAYS = 7 * 24 * 60 * 60 * 1000;

    try {
      const cachedCountry = localStorage.getItem(IP_CACHE_KEY);
      const cachedTimestamp = localStorage.getItem(IP_CACHE_TIMESTAMP_KEY);

      if (cachedCountry && cachedTimestamp) {
        const timestamp = parseInt(cachedTimestamp);
        const now = Date.now();
        if (now - timestamp < SEVEN_DAYS) {
          return cachedCountry;
        }
      }

      const { data: settings } = await supabase
        .from('platform_settings')
        .select('ipapi_enabled, ipapi_api_key')
        .single();

      let countryCode: string | null = null;

      if (settings?.ipapi_enabled && settings.ipapi_api_key) {
        const response = await fetch(`https://ipapi.co/json/?key=${settings.ipapi_api_key}`, {
          signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
          const data = await response.json();
          countryCode = data.country_code || data.country;
        }
      } else {
        const response = await fetch('https://ipapi.co/json/', {
          signal: AbortSignal.timeout(5000)
        });

        if (response.ok) {
          const data = await response.json();
          countryCode = data.country_code || data.country;
        }
      }

      if (countryCode) {
        localStorage.setItem(IP_CACHE_KEY, countryCode);
        localStorage.setItem(IP_CACHE_TIMESTAMP_KEY, Date.now().toString());
        return countryCode;
      }
    } catch (error) {
      // Silent fail, try alternative
    }

    try {
      const response = await fetch('https://api.country.is/', {
        signal: AbortSignal.timeout(5000)
      });

      if (response.ok) {
        const data = await response.json();
        const countryCode = data.country;

        if (countryCode) {
          localStorage.setItem(IP_CACHE_KEY, countryCode);
          localStorage.setItem(IP_CACHE_TIMESTAMP_KEY, Date.now().toString());
        }

        return countryCode;
      }
    } catch (error) {
      // Silent fail
    }

    return null;
  };

  const detectCountryFromBrowser = (): string | null => {
    const language = navigator.language || (navigator as any).userLanguage;

    if (!language) return null;

    const countryMap: Record<string, string> = {
      'ar-MA': 'MA',
      'fr-MA': 'MA',
      'fr-GN': 'GN',
      'fr-SN': 'SN',
      'fr-ML': 'ML',
      'fr-CI': 'CI',
      'fr-BF': 'BF',
      'fr-NE': 'NE',
      'fr-BJ': 'BJ',
      'fr-TG': 'TG',
      'en-GH': 'GH',
      'en-NG': 'NG',
    };

    return countryMap[language] || null;
  };

  const getCurrencyForCountry = async (countryCode: string): Promise<string | null> => {
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('currency')
        .eq('code', countryCode)
        .eq('is_active', true)
        .maybeSingle();

      if (error) throw error;

      if (data?.currency) {
        return data.currency;
      }

      const currencyMap: Record<string, string> = {
        'MA': 'MAD',
        'GN': 'GNF',
        'SN': 'XOF',
        'ML': 'XOF',
        'CI': 'XOF',
        'BF': 'XOF',
        'NE': 'XOF',
        'BJ': 'XOF',
        'TG': 'XOF',
        'GH': 'GHS',
        'NG': 'NGN',
      };

      return currencyMap[countryCode] || 'GNF';
    } catch (error) {
      return null;
    }
  };

  const updateCurrency = (newCurrency: string, newCountryCode?: string) => {
    setCurrency(newCurrency);
    if (newCountryCode) {
      setCountryCode(newCountryCode);
    }

    localStorage.setItem('visitor_currency', newCurrency);
    if (newCountryCode) {
      localStorage.setItem('visitor_country', newCountryCode);
    }
    localStorage.setItem('visitor_currency_timestamp', Date.now().toString());

    const event = new CustomEvent('currencyChanged', {
      detail: { currency: newCurrency, countryCode: newCountryCode }
    });
    window.dispatchEvent(event);
  };

  return { currency, countryCode, loading, updateCurrency };
}
