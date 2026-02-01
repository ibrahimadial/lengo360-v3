import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';

export function useDarkMode() {
  const [isDarkModeFeatureEnabled, setIsDarkModeFeatureEnabled] = useState(false);
  const [userDarkMode, setUserDarkMode] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadSettings();

    // S'abonner aux changements de configuration plateforme
    const channel = supabase
      .channel('platform_settings_dark_mode')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'platform_settings'
        },
        (payload) => {
          if (payload.new && 'dark_mode_enabled' in payload.new) {
            const featureEnabled = (payload.new as any).dark_mode_enabled;
            setIsDarkModeFeatureEnabled(featureEnabled);

            if (featureEnabled) {
              // Si la fonctionnalité est activée, charger ou activer le dark mode
              const storedPreference = localStorage.getItem('user_dark_mode');
              const userPreference = storedPreference === null ? true : storedPreference === 'true';
              setUserDarkMode(userPreference);
              applyDarkMode(userPreference);

              if (storedPreference === null) {
                localStorage.setItem('user_dark_mode', 'true');
              }
            } else {
              // Si la fonctionnalité est désactivée, forcer le mode clair
              setUserDarkMode(false);
              localStorage.removeItem('user_dark_mode');
              applyDarkMode(false);
            }
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadSettings = async () => {
    try {
      // Charger la configuration plateforme
      const { data, error } = await supabase
        .from('platform_settings')
        .select('dark_mode_enabled')
        .maybeSingle();

      if (error) {
        setLoading(false);
        return;
      }

      const featureEnabled = data?.dark_mode_enabled || false;
      setIsDarkModeFeatureEnabled(featureEnabled);

      // Charger la préférence utilisateur
      if (featureEnabled) {
        const storedPreference = localStorage.getItem('user_dark_mode');
        // Si l'utilisateur n'a jamais défini de préférence, activer le dark mode par défaut
        const userPreference = storedPreference === null ? true : storedPreference === 'true';
        setUserDarkMode(userPreference);
        applyDarkMode(userPreference);

        // Sauvegarder la préférence si elle n'existe pas encore
        if (storedPreference === null) {
          localStorage.setItem('user_dark_mode', 'true');
        }
      } else {
        // Si la fonctionnalité est désactivée, forcer le mode clair
        setUserDarkMode(false);
        applyDarkMode(false);
      }

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const toggleDarkMode = () => {
    const newValue = !userDarkMode;
    setUserDarkMode(newValue);
    localStorage.setItem('user_dark_mode', String(newValue));
    applyDarkMode(newValue);
  };

  const applyDarkMode = (enabled: boolean) => {
    if (enabled) {
      document.documentElement.classList.add('dark');
    } else {
      document.documentElement.classList.remove('dark');
    }
  };

  return {
    isDarkModeFeatureEnabled,
    userDarkMode,
    toggleDarkMode,
    loading
  };
}
