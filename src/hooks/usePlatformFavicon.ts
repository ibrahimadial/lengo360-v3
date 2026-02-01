import { useEffect } from 'react';
import { supabase } from '../lib/supabase';

export function usePlatformFavicon() {
  useEffect(() => {
    const loadAndApplyFavicon = async () => {
      try {
        const { data, error } = await supabase
          .from('platform_settings')
          .select('favicon_url')
          .maybeSingle();

        if (error) {
          return;
        }

        if (data?.favicon_url) {
          // Update all favicon links
          const faviconLinks = document.querySelectorAll('link[rel*="icon"]');
          faviconLinks.forEach(link => {
            (link as HTMLLinkElement).href = data.favicon_url;
          });

          // If no favicon link exists, create one
          if (faviconLinks.length === 0) {
            const link = document.createElement('link');
            link.rel = 'icon';
            link.type = 'image/svg+xml';
            link.href = data.favicon_url;
            document.head.appendChild(link);
          }
        }
      } catch (error) {
      }
    };

    loadAndApplyFavicon();

    // Subscribe to realtime changes
    const subscription = supabase
      .channel('platform_settings_favicon')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'platform_settings'
        },
        (payload) => {
          if (payload.new && 'favicon_url' in payload.new) {
            const faviconUrl = (payload.new as any).favicon_url;
            if (faviconUrl) {
              const faviconLinks = document.querySelectorAll('link[rel*="icon"]');
              faviconLinks.forEach(link => {
                (link as HTMLLinkElement).href = faviconUrl;
              });
            }
          }
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, []);
}
