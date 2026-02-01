import { useEffect, useState } from 'react';
import { supabase } from '../../lib/supabase';

export default function TrackingScripts() {
  const [scriptsLoaded, setScriptsLoaded] = useState(false);

  useEffect(() => {
    loadTrackingScripts();
  }, []);

  const loadTrackingScripts = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('google_analytics_id, facebook_pixel_id, twitter_pixel_id, linkedin_partner_id, custom_head_scripts, custom_body_scripts')
        .maybeSingle();

      if (error || !data) return;

      if (data.google_analytics_id) {
        loadGoogleAnalytics(data.google_analytics_id);
      }

      if (data.facebook_pixel_id) {
        loadFacebookPixel(data.facebook_pixel_id);
      }

      if (data.twitter_pixel_id) {
        loadTwitterPixel(data.twitter_pixel_id);
      }

      if (data.linkedin_partner_id) {
        loadLinkedInInsightTag(data.linkedin_partner_id);
      }

      if (data.custom_head_scripts) {
        injectCustomScripts(data.custom_head_scripts, 'head');
      }

      if (data.custom_body_scripts) {
        injectCustomScripts(data.custom_body_scripts, 'body');
      }

      setScriptsLoaded(true);
    } catch (error) {
    }
  };

  const loadGoogleAnalytics = (measurementId: string) => {
    if (document.querySelector(`script[src*="googletagmanager.com/gtag/js?id=${measurementId}"]`)) {
      return;
    }

    const script = document.createElement('script');
    script.async = true;
    script.src = `https://www.googletagmanager.com/gtag/js?id=${measurementId}`;
    document.head.appendChild(script);

    const inlineScript = document.createElement('script');
    inlineScript.innerHTML = `
      window.dataLayer = window.dataLayer || [];
      function gtag(){dataLayer.push(arguments);}
      gtag('js', new Date());
      gtag('config', '${measurementId}');
    `;
    document.head.appendChild(inlineScript);
  };

  const loadFacebookPixel = (pixelId: string) => {
    if (window.fbq) {
      return;
    }

    const script = document.createElement('script');
    script.innerHTML = `
      !function(f,b,e,v,n,t,s)
      {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
      n.callMethod.apply(n,arguments):n.queue.push(arguments)};
      if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
      n.queue=[];t=b.createElement(e);t.async=!0;
      t.src=v;s=b.getElementsByTagName(e)[0];
      s.parentNode.insertBefore(t,s)}(window, document,'script',
      'https://connect.facebook.net/en_US/fbevents.js');
      fbq('init', '${pixelId}');
      fbq('track', 'PageView');
    `;
    document.head.appendChild(script);

    const noscript = document.createElement('noscript');
    noscript.innerHTML = `<img height="1" width="1" style="display:none" src="https://www.facebook.com/tr?id=${pixelId}&ev=PageView&noscript=1"/>`;
    document.body.appendChild(noscript);
  };

  const loadTwitterPixel = (pixelId: string) => {
    if (window.twq) {
      return;
    }

    const script = document.createElement('script');
    script.innerHTML = `
      !function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
      },s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
      a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
      twq('config','${pixelId}');
    `;
    document.head.appendChild(script);
  };

  const loadLinkedInInsightTag = (partnerId: string) => {
    if (window._linkedin_data_partner_ids) {
      return;
    }

    const script1 = document.createElement('script');
    script1.type = 'text/javascript';
    script1.innerHTML = `
      _linkedin_partner_id = "${partnerId}";
      window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
      window._linkedin_data_partner_ids.push(_linkedin_partner_id);
    `;
    document.head.appendChild(script1);

    const script2 = document.createElement('script');
    script2.type = 'text/javascript';
    script2.innerHTML = `
      (function(l) {
        if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
        window.lintrk.q=[]}
        var s = document.getElementsByTagName("script")[0];
        var b = document.createElement("script");
        b.type = "text/javascript";b.async = true;
        b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
        s.parentNode.insertBefore(b, s);
      })(window.lintrk);
    `;
    document.head.appendChild(script2);

    const noscript = document.createElement('noscript');
    noscript.innerHTML = `<img height="1" width="1" style="display:none;" alt="" src="https://px.ads.linkedin.com/collect/?pid=${partnerId}&fmt=gif" />`;
    document.body.appendChild(noscript);
  };

  const injectCustomScripts = (scripts: string, location: 'head' | 'body') => {
    const container = document.createElement('div');
    container.innerHTML = scripts;

    const scriptElements = container.querySelectorAll('script');
    const nonScriptElements = Array.from(container.children).filter(el => el.tagName !== 'SCRIPT');

    const targetElement = location === 'head' ? document.head : document.body;

    nonScriptElements.forEach(element => {
      targetElement.appendChild(element.cloneNode(true));
    });

    scriptElements.forEach(oldScript => {
      const newScript = document.createElement('script');

      Array.from(oldScript.attributes).forEach(attr => {
        newScript.setAttribute(attr.name, attr.value);
      });

      if (oldScript.innerHTML) {
        newScript.innerHTML = oldScript.innerHTML;
      }

      targetElement.appendChild(newScript);
    });
  };

  return null;
}

declare global {
  interface Window {
    dataLayer: any[];
    gtag: (...args: any[]) => void;
    fbq: (...args: any[]) => void;
    _fbq: any;
    twq: any;
    _linkedin_partner_id: string;
    _linkedin_data_partner_ids: string[];
    lintrk: any;
  }
}
