import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function useTurnstileVerification() {
  const [needsVerification, setNeedsVerification] = useState<boolean | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    checkTurnstileStatus();
  }, []);

  const checkTurnstileStatus = async () => {
    try {
      const verified = sessionStorage.getItem('turnstile_verified');
      const timestamp = sessionStorage.getItem('turnstile_timestamp');

      if (verified === 'true' && timestamp) {
        const verifiedTime = parseInt(timestamp, 10);
        const hoursSinceVerification = (Date.now() - verifiedTime) / (1000 * 60 * 60);

        if (hoursSinceVerification < 24) {
          setNeedsVerification(false);
          setIsLoading(false);
          return;
        }

        sessionStorage.removeItem('turnstile_verified');
        sessionStorage.removeItem('turnstile_timestamp');
      }

      const { data, error } = await supabase
        .from('platform_settings')
        .select('turnstile_enabled')
        .maybeSingle();

      if (error) {
        setNeedsVerification(false);
      } else {
        setNeedsVerification(data?.turnstile_enabled || false);
      }
    } catch (err) {
      setNeedsVerification(false);
    } finally {
      setIsLoading(false);
    }
  };

  const handleVerified = () => {
    setNeedsVerification(false);
  };

  return { needsVerification, isLoading, handleVerified };
}
