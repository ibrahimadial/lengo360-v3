import { useEffect } from 'react';

export default function Widgets() {
  useEffect(() => {
    const path = window.location.pathname;
    const hostname = window.location.hostname;

    // Pages du site vitrine où afficher les widgets
    const landingPages = [
      '/',
      '/about',
      '/blog',
      '/contact',
      '/services',
      '/tarifs',
      '/legal-notice',
      '/mentions-legales',
      '/privacy-policy',
      '/politique-confidentialite'
    ];

    // Déterminer si on est sur une page du site vitrine
    const isLandingPage = landingPages.includes(path) || path.startsWith('/blog/');

    // Vérifier qu'on est sur le domaine principal (pas app. ni portal.)
    const isMainDomain = hostname === 'lengo360.com' ||
                         hostname === 'www.lengo360.com' ||
                         hostname === 'localhost' ||
                         hostname.startsWith('192.168.') ||
                         hostname.startsWith('127.0.0.');

    // Charger les widgets seulement sur les pages landing du domaine principal
    if (isLandingPage && isMainDomain) {
      // Charger Axeptio
      if (!document.getElementById('axeptio-script')) {
        // Configuration Axeptio
        (window as any).axeptioSettings = {
          clientId: "696f9909d36f2062d16451e2",
          cookiesVersion: "lengo360-fr"
        };

        const axeptioScript = document.createElement('script');
        axeptioScript.id = 'axeptio-script';
        axeptioScript.src = 'https://static.axept.io/sdk.js';
        axeptioScript.async = true;
        document.head.appendChild(axeptioScript);
      }

      // Charger Tidio
      if (!document.getElementById('tidio-script')) {
        const tidioScript = document.createElement('script');
        tidioScript.id = 'tidio-script';
        tidioScript.src = 'https://code.tidio.co/zpksgv9spazmw8vhrpexiuxrjkywglcu.js';
        tidioScript.async = true;
        document.body.appendChild(tidioScript);
      }
    } else {
      // Nettoyer les widgets s'ils existent et qu'on quitte les pages landing
      const axeptioScript = document.getElementById('axeptio-script');
      const tidioScript = document.getElementById('tidio-script');

      if (axeptioScript) {
        axeptioScript.remove();
      }

      if (tidioScript) {
        tidioScript.remove();
      }

      // Nettoyer les iframes Tidio
      const tidioIframes = document.querySelectorAll('iframe[id*="tidio"]');
      tidioIframes.forEach(iframe => iframe.remove());

      // Nettoyer le chat Tidio
      const tidioChat = document.getElementById('tidio-chat');
      if (tidioChat) {
        tidioChat.remove();
      }

      // Nettoyer Axeptio
      const axeptioWidget = document.getElementById('axeptio_overlay');
      if (axeptioWidget) {
        axeptioWidget.remove();
      }

      // Nettoyer les variables globales
      delete (window as any).tidioChatApi;
      delete (window as any).axeptioSettings;
    }
  }, []);

  return null;
}
