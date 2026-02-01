import { useState, useEffect } from 'react';
import {
  Settings, Save, Eye, EyeOff, DollarSign, Mail, Bell,
  Shield, Server, Globe, Database, Key, AlertCircle, CheckCircle, Smartphone, Bot, Upload, Image, Info, Phone, Megaphone, Palette
} from 'lucide-react';
import { supabase } from '../../lib/supabase';
import AISettingsManager from './AISettingsManager';
import CurrencyAPISettingsManager from './CurrencyAPISettingsManager';
import PortalSecuritySettings from './PortalSecuritySettings';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface Props {
  adminRole: string;
}

interface PlatformSettings {
  id?: string;
  platform_name: string;
  platform_url: string;
  support_email: string;
  maintenance_mode: boolean;
  maintenance_message?: string;
  allow_new_registrations: boolean;
  allow_phone_login: boolean;
  max_companies: number;
  session_timeout_minutes: number;
  password_min_length: number;
  require_email_verification: boolean;
  dark_mode_enabled: boolean;
  platform_logo_url?: string;
  footer_logo_url?: string;
  favicon_url?: string;
  contact_email?: string;
  guinea_phone?: string;
  morocco_phone?: string;
  guinea_address?: string;
  morocco_address?: string;
  guinea_region?: string;
  morocco_region?: string;
  guinea_email?: string;
  morocco_email?: string;
  invoice_footer_text?: string;
  tidio_public_key?: string;
  axeptio_client_id?: string;
  cloudflare_turnstile_site_key?: string;
  cloudflare_turnstile_secret_key?: string;
  sidebar_color?: string;
  sidebar_bg_color?: string;
  updated_at?: string;
}

interface LengoPaySettings {
  id?: string;
  enabled: boolean;
  license_key: string;
  site_id: string;
  base_url: string;
  callback_url: string;
  supported_accounts: string;
}

interface EmailSettings {
  id?: string;
  company_id?: string;
  smtp_host: string;
  smtp_port: number;
  smtp_username: string;
  smtp_password: string;
  smtp_from_email: string;
  smtp_from_name: string;
  imap_host: string;
  imap_port: number;
  imap_username: string;
  imap_password: string;
  imap_encryption: string;
  provider?: string;
  aws_access_key_id?: string;
  aws_secret_access_key?: string;
  aws_region?: string;
  elastic_email_api_key?: string;
}

interface NotificationSettings {
  id?: string;
  email_notifications: boolean;
  sms_notifications: boolean;
  push_notifications: boolean;
  notify_new_company: boolean;
  notify_subscription_change: boolean;
  notify_payment_received: boolean;
  notify_support_ticket: boolean;
}

interface SMSSettings {
  id?: string;
  enabled: boolean;
  api_url: string;
  api_key: string;
  sender_name: string;
  updated_at?: string;
}

interface NewsletterSettings {
  newsletter_provider: 'elastic_email' | 'mailchimp' | 'none';
  mailchimp_api_key: string;
  mailchimp_server_prefix: string;
  mailchimp_list_id: string;
  turnstile_enabled: boolean;
  turnstile_site_key: string;
  turnstile_secret_key: string;
}

interface IpapiSettings {
  ipapi_enabled: boolean;
  ipapi_api_key: string;
  ipapi_plan: 'free' | 'basic' | 'standard_60k' | 'standard' | 'business' | 'business_plus';
}

export default function PlatformSettingsManager({ adminRole }: Props) {
  const { currency } = useCompanyCurrency();
  const [activeTab, setActiveTab] = useState<'general' | 'lengo-pay' | 'communication' | 'ai-config' | 'newsletter' | 'ipapi' | 'currency-api'>('general');
  const [generalSubTab, setGeneralSubTab] = useState<'settings' | 'logo' | 'security' | 'colors'>('settings');
  const [communicationSubTab, setCommunicationSubTab] = useState<'email' | 'notifications' | 'security' | 'sms' | 'widgets'>('email');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [showPasswords, setShowPasswords] = useState<{ [key: string]: boolean }>({});
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFooterLogo, setUploadingFooterLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);

  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    platform_name: 'LENGO360',
    platform_url: 'https://lengo360.com',
    support_email: 'support@lengo360.com',
    maintenance_mode: false,
    allow_new_registrations: true,
    allow_phone_login: true,
    max_companies: 1000,
    session_timeout_minutes: 60,
    password_min_length: 8,
    require_email_verification: false,
    dark_mode_enabled: false
  });

  const [lengoPaySettings, setLengoPaySettings] = useState<LengoPaySettings>({
    enabled: false,
    license_key: '',
    site_id: '',
    base_url: 'https://portal.lengopay.com',
    callback_url: '',
    supported_accounts: 'lp-om-gn,lp-momo-gn,lp-card-gn'
  });

  const [emailSettings, setEmailSettings] = useState<EmailSettings>({
    company_id: '00000000-0000-0000-0000-000000000000',
    smtp_host: '',
    smtp_port: 587,
    smtp_username: '',
    smtp_password: '',
    smtp_from_email: '',
    smtp_from_name: 'LENGO360',
    imap_host: '',
    imap_port: 993,
    imap_username: '',
    imap_password: '',
    imap_encryption: 'ssl',
    provider: 'amazon_ses',
    aws_access_key_id: '',
    aws_secret_access_key: '',
    aws_region: 'us-east-1',
    elastic_email_api_key: ''
  });

  const [notificationSettings, setNotificationSettings] = useState<NotificationSettings>({
    email_notifications: true,
    sms_notifications: false,
    push_notifications: false,
    notify_new_company: true,
    notify_subscription_change: true,
    notify_payment_received: true,
    notify_support_ticket: true
  });

  const [smsSettings, setSmsSettings] = useState<SMSSettings>({
    enabled: false,
    api_url: 'https://api.lengosms.com',
    api_key: '',
    sender_name: 'LENGO360'
  });

  const [newsletterSettings, setNewsletterSettings] = useState<NewsletterSettings>({
    newsletter_provider: 'elastic_email',
    mailchimp_api_key: '',
    mailchimp_server_prefix: '',
    mailchimp_list_id: '',
    turnstile_enabled: false,
    turnstile_site_key: '',
    turnstile_secret_key: ''
  });

  const [ipapiSettings, setIpapiSettings] = useState<IpapiSettings>({
    ipapi_enabled: false,
    ipapi_api_key: '',
    ipapi_plan: 'free'
  });

  const [testEmail, setTestEmail] = useState('');
  const [sendingTest, setSendingTest] = useState(false);

  useEffect(() => {
    loadAllSettings();
  }, []);

  const loadAllSettings = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadPlatformSettings(),
        loadLengoPaySettings(),
        loadEmailSettings(),
        loadSMSSettings(),
        loadNewsletterSettings(),
        loadIpapiSettings()
      ]);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadPlatformSettings = async () => {
    const { data, error } = await supabase
      .from('platform_settings')
      .select('*')
      .maybeSingle();

    if (error) {
      return;
    }

    if (data) {
      setPlatformSettings(data);
    } else {
    }
  };

  const loadLengoPaySettings = async () => {
    const { data, error } = await supabase
      .from('lengo_pay_settings')
      .select('*')
      .maybeSingle();

    if (error) {
      return;
    }

    if (data) {
      setLengoPaySettings({
        id: data.id,
        enabled: data.enabled || false,
        license_key: data.license_key || '',
        site_id: data.site_id || '',
        base_url: data.base_url || 'https://portal.lengopay.com',
        callback_url: data.callback_url || '',
        supported_accounts: data.supported_accounts || 'lp-om-gn,lp-momo-gn,lp-card-gn'
      });
    }
  };

  const loadEmailSettings = async () => {
    const { data } = await supabase
      .from('platform_settings')
      .select('*')
      .maybeSingle();

    if (data) {
      setEmailSettings({
        id: data.id,
        company_id: '00000000-0000-0000-0000-000000000000',
        smtp_host: '',
        smtp_port: 587,
        smtp_username: '',
        smtp_password: '',
        smtp_from_email: data.sender_email || '',
        smtp_from_name: data.sender_name || 'LENGO360',
        imap_host: '',
        imap_port: 993,
        imap_username: '',
        imap_password: '',
        imap_encryption: 'ssl',
        provider: data.email_provider || 'none',
        aws_access_key_id: data.aws_access_key_id || '',
        aws_secret_access_key: data.aws_secret_access_key || '',
        aws_region: data.aws_region || 'us-east-1',
        elastic_email_api_key: data.elastic_email_api_key || ''
      });
    }
  };

  const loadNotificationSettings = async () => {
    const { data } = await supabase
      .from('notification_settings')
      .select('*')
      .single();

    if (data) {
      setNotificationSettings(data);
    }
  };

  const loadSMSSettings = async () => {
    const { data } = await supabase
      .from('sms_settings')
      .select('*')
      .maybeSingle();

    if (data) {
      setSmsSettings(data);
    }
  };

  const loadNewsletterSettings = async () => {
    const { data } = await supabase
      .from('platform_settings')
      .select('newsletter_provider, mailchimp_api_key, mailchimp_server_prefix, mailchimp_list_id, turnstile_enabled, turnstile_site_key, turnstile_secret_key')
      .maybeSingle();

    if (data) {
      setNewsletterSettings({
        newsletter_provider: data.newsletter_provider || 'elastic_email',
        mailchimp_api_key: data.mailchimp_api_key || '',
        mailchimp_server_prefix: data.mailchimp_server_prefix || '',
        mailchimp_list_id: data.mailchimp_list_id || '',
        turnstile_enabled: data.turnstile_enabled || false,
        turnstile_site_key: data.turnstile_site_key || '',
        turnstile_secret_key: data.turnstile_secret_key || ''
      });
    }
  };

  const loadIpapiSettings = async () => {
    const { data } = await supabase
      .from('platform_settings')
      .select('ipapi_enabled, ipapi_api_key, ipapi_plan')
      .maybeSingle();

    if (data) {
      setIpapiSettings({
        ipapi_enabled: data.ipapi_enabled || false,
        ipapi_api_key: data.ipapi_api_key || '',
        ipapi_plan: data.ipapi_plan || 'free'
      });
    }
  };

  const savePlatformSettings = async () => {
    setSaving(true);
    try {
      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const updateData = {
        platform_name: platformSettings.platform_name,
        platform_url: platformSettings.platform_url,
        support_email: platformSettings.support_email,
        maintenance_mode: platformSettings.maintenance_mode,
        maintenance_message: platformSettings.maintenance_message,
        allow_new_registrations: platformSettings.allow_new_registrations,
        allow_phone_login: platformSettings.allow_phone_login,
        max_companies: platformSettings.max_companies,
        session_timeout_minutes: platformSettings.session_timeout_minutes,
        password_min_length: platformSettings.password_min_length,
        require_email_verification: platformSettings.require_email_verification,
        dark_mode_enabled: platformSettings.dark_mode_enabled,
        platform_logo_url: platformSettings.platform_logo_url,
        footer_logo_url: platformSettings.footer_logo_url,
        favicon_url: platformSettings.favicon_url,
        contact_email: platformSettings.contact_email,
        guinea_phone: platformSettings.guinea_phone,
        morocco_phone: platformSettings.morocco_phone,
        guinea_address: platformSettings.guinea_address,
        morocco_address: platformSettings.morocco_address,
        guinea_region: platformSettings.guinea_region,
        morocco_region: platformSettings.morocco_region,
        guinea_email: platformSettings.guinea_email,
        morocco_email: platformSettings.morocco_email,
        invoice_footer_text: platformSettings.invoice_footer_text,
        tidio_public_key: platformSettings.tidio_public_key,
        axeptio_client_id: platformSettings.axeptio_client_id,
        cloudflare_turnstile_site_key: platformSettings.cloudflare_turnstile_site_key,
        cloudflare_turnstile_secret_key: platformSettings.cloudflare_turnstile_secret_key,
        sidebar_color: platformSettings.sidebar_color,
        sidebar_bg_color: platformSettings.sidebar_bg_color,
        updated_at: new Date().toISOString()
      };

      const { data, error } = await supabase
        .from('platform_settings')
        .update(updateData)
        .eq('id', platformSettings.id)
        .select();

      if (error) {
        throw error;
      }


      await loadPlatformSettings();

      setMessage({ type: 'success', text: 'Paramètres de la plateforme enregistrés avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de l'enregistrement: ${error.message || 'Erreur inconnue'}` });
    } finally {
      setSaving(false);
    }
  };

  const saveLengoPaySettings = async () => {
    setSaving(true);
    try {
      let result;

      if (lengoPaySettings.id) {
        result = await supabase
          .from('lengo_pay_settings')
          .update({
            enabled: lengoPaySettings.enabled,
            license_key: lengoPaySettings.license_key,
            site_id: lengoPaySettings.site_id,
            base_url: lengoPaySettings.base_url,
            callback_url: lengoPaySettings.callback_url,
            supported_accounts: lengoPaySettings.supported_accounts,
            updated_at: new Date().toISOString()
          })
          .eq('id', lengoPaySettings.id)
          .select();
      } else {
        result = await supabase
          .from('lengo_pay_settings')
          .insert({
            enabled: lengoPaySettings.enabled,
            license_key: lengoPaySettings.license_key,
            site_id: lengoPaySettings.site_id,
            base_url: lengoPaySettings.base_url,
            callback_url: lengoPaySettings.callback_url,
            supported_accounts: lengoPaySettings.supported_accounts,
            updated_at: new Date().toISOString()
          })
          .select();
      }

      if (result.error) {
        throw result.error;
      }

      await loadLengoPaySettings();

      setMessage({ type: 'success', text: 'Configuration Lengo Pay enregistrée avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({
        type: 'error',
        text: `Erreur lors de l'enregistrement: ${error.message || 'Erreur inconnue'}`
      });
    } finally {
      setSaving(false);
    }
  };

  const saveEmailSettings = async () => {
    setSaving(true);
    try {
      if (!emailSettings.id) {
        throw new Error('ID des paramètres non trouvé. Veuillez recharger la page.');
      }

      const { error } = await supabase
        .from('platform_settings')
        .update({
          email_provider: emailSettings.provider,
          aws_access_key_id: emailSettings.aws_access_key_id,
          aws_secret_access_key: emailSettings.aws_secret_access_key,
          aws_region: emailSettings.aws_region,
          elastic_email_api_key: emailSettings.elastic_email_api_key,
          sender_email: emailSettings.smtp_from_email,
          sender_name: emailSettings.smtp_from_name,
          updated_at: new Date().toISOString()
        })
        .eq('id', emailSettings.id);

      if (error) {
        throw error;
      }

      await loadEmailSettings();

      setMessage({ type: 'success', text: 'Configuration email enregistrée avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de l'enregistrement: ${error.message || 'Erreur inconnue'}` });
    } finally {
      setSaving(false);
    }
  };

  const saveNotificationSettings = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('notification_settings')
        .upsert(notificationSettings);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Paramètres de notification enregistrés avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'enregistrement' });
    } finally {
      setSaving(false);
    }
  };

  const saveSMSSettings = async () => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('sms_settings')
        .upsert({
          ...smsSettings,
          updated_at: new Date().toISOString()
        });

      if (error) throw error;

      setMessage({ type: 'success', text: 'Configuration SMS enregistrée avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'enregistrement' });
    } finally {
      setSaving(false);
    }
  };

  const saveNewsletterSettings = async () => {
    setSaving(true);
    try {
      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error } = await supabase
        .from('platform_settings')
        .update({
          newsletter_provider: newsletterSettings.newsletter_provider,
          mailchimp_api_key: newsletterSettings.mailchimp_api_key,
          mailchimp_server_prefix: newsletterSettings.mailchimp_server_prefix,
          mailchimp_list_id: newsletterSettings.mailchimp_list_id,
          turnstile_enabled: newsletterSettings.turnstile_enabled,
          turnstile_site_key: newsletterSettings.turnstile_site_key,
          turnstile_secret_key: newsletterSettings.turnstile_secret_key,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Configuration Newsletter enregistrée avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'enregistrement' });
    } finally {
      setSaving(false);
    }
  };

  const saveIpapiSettings = async () => {
    setSaving(true);
    try {
      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error } = await supabase
        .from('platform_settings')
        .update({
          ipapi_enabled: ipapiSettings.ipapi_enabled,
          ipapi_api_key: ipapiSettings.ipapi_api_key,
          ipapi_plan: ipapiSettings.ipapi_plan,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Configuration ipapi enregistrée avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      setMessage({ type: 'error', text: 'Erreur lors de l\'enregistrement' });
    } finally {
      setSaving(false);
    }
  };

  const sendTestEmail = async () => {
    if (!testEmail) {
      setMessage({ type: 'error', text: 'Veuillez saisir une adresse email' });
      return;
    }

    if (!emailSettings.provider || emailSettings.provider === 'none') {
      setMessage({ type: 'error', text: 'Veuillez d\'abord sélectionner et configurer un fournisseur d\'email' });
      return;
    }

    if (!emailSettings.smtp_from_email || !emailSettings.smtp_from_name) {
      setMessage({ type: 'error', text: 'Veuillez configurer les informations d\'expéditeur' });
      return;
    }

    setSendingTest(true);
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-send-test-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({ testEmail }),
        }
      );

      const result = await response.json();

      if (!response.ok || !result.success) {
        throw new Error(result.error || 'Erreur lors de l\'envoi');
      }

      setMessage({ type: 'success', text: result.message });
      setTestEmail('');
      setTimeout(() => setMessage(null), 5000);
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message || 'Erreur lors de l\'envoi de l\'email de test' });
    } finally {
      setSendingTest(false);
    }
  };

  const togglePasswordVisibility = (field: string) => {
    setShowPasswords(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Veuillez sélectionner une image' });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'L\'image ne doit pas dépasser 2 MB' });
      return;
    }

    try {
      setUploadingLogo(true);

      if (platformSettings.platform_logo_url) {
        const oldPath = platformSettings.platform_logo_url.split('/').pop();
        if (oldPath) {
          await supabase.storage
            .from('platform-assets')
            .remove([oldPath]);
        }
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `platform-logo-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('platform-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('platform-assets')
        .getPublicUrl(fileName);

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          platform_logo_url: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        platform_logo_url: publicUrl
      });

      setMessage({ type: 'success', text: 'Logo uploadé et enregistré avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de l'upload: ${error.message}` });
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleRemoveLogo = async () => {
    if (!platformSettings.platform_logo_url) return;

    try {
      const fileName = platformSettings.platform_logo_url.split('/').pop();
      if (fileName) {
        const { error } = await supabase.storage
          .from('platform-assets')
          .remove([fileName]);

        if (error) throw error;
      }

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          platform_logo_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        platform_logo_url: undefined
      });

      setMessage({ type: 'success', text: 'Logo supprimé avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de la suppression: ${error.message}` });
    }
  };

  const handleFooterLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Veuillez sélectionner une image' });
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'L\'image ne doit pas dépasser 2 MB' });
      return;
    }

    try {
      setUploadingFooterLogo(true);

      if (platformSettings.footer_logo_url) {
        const oldPath = platformSettings.footer_logo_url.split('/').pop();
        if (oldPath) {
          await supabase.storage
            .from('platform-assets')
            .remove([oldPath]);
        }
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `footer-logo-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('platform-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('platform-assets')
        .getPublicUrl(fileName);

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          footer_logo_url: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        footer_logo_url: publicUrl
      });

      setMessage({ type: 'success', text: 'Logo footer uploadé et enregistré avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de l'upload: ${error.message}` });
    } finally {
      setUploadingFooterLogo(false);
    }
  };

  const handleRemoveFooterLogo = async () => {
    if (!platformSettings.footer_logo_url) return;

    try {
      const fileName = platformSettings.footer_logo_url.split('/').pop();
      if (fileName) {
        const { error } = await supabase.storage
          .from('platform-assets')
          .remove([fileName]);

        if (error) throw error;
      }

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          footer_logo_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        footer_logo_url: undefined
      });

      setMessage({ type: 'success', text: 'Logo footer supprimé avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de la suppression: ${error.message}` });
    }
  };

  const handleFaviconUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setMessage({ type: 'error', text: 'Veuillez sélectionner une image' });
      return;
    }

    if (file.size > 1 * 1024 * 1024) {
      setMessage({ type: 'error', text: 'Le favicon ne doit pas dépasser 1 MB' });
      return;
    }

    try {
      setUploadingFavicon(true);

      if (platformSettings.favicon_url) {
        const oldPath = platformSettings.favicon_url.split('/').pop();
        if (oldPath) {
          await supabase.storage
            .from('platform-assets')
            .remove([oldPath]);
        }
      }

      const fileExt = file.name.split('.').pop();
      const fileName = `favicon-${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('platform-assets')
        .upload(fileName, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('platform-assets')
        .getPublicUrl(fileName);

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          favicon_url: publicUrl,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        favicon_url: publicUrl
      });

      setMessage({ type: 'success', text: 'Favicon uploadé avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de l'upload: ${error.message}` });
    } finally {
      setUploadingFavicon(false);
    }
  };

  const handleRemoveFavicon = async () => {
    if (!platformSettings.favicon_url) return;

    try {
      const fileName = platformSettings.favicon_url.split('/').pop();
      if (fileName) {
        const { error } = await supabase.storage
          .from('platform-assets')
          .remove([fileName]);

        if (error) throw error;
      }

      if (!platformSettings.id) {
        throw new Error('ID des paramètres manquant');
      }

      const { error: saveError } = await supabase
        .from('platform_settings')
        .update({
          favicon_url: null,
          updated_at: new Date().toISOString()
        })
        .eq('id', platformSettings.id);

      if (saveError) throw saveError;

      setPlatformSettings({
        ...platformSettings,
        favicon_url: undefined
      });

      setMessage({ type: 'success', text: 'Favicon supprimé avec succès' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error: any) {
      setMessage({ type: 'error', text: `Erreur lors de la suppression: ${error.message}` });
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des paramètres...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Paramètres de la Plateforme</h2>
        <p className="text-gray-600 mt-1">Configuration globale de LENGO360</p>
      </div>

      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-800 border border-green-200' : 'bg-red-50 text-red-800 border border-red-200'
        }`}>
          {message.type === 'success' ? <CheckCircle size={20} /> : <AlertCircle size={20} />}
          {message.text}
        </div>
      )}

      <div className="flex gap-2 overflow-x-auto pb-2">
        <button
          onClick={() => setActiveTab('general')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'general'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Settings size={20} />
          Général
        </button>
        <button
          onClick={() => setActiveTab('lengo-pay')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'lengo-pay'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <DollarSign size={20} />
          Lengo Pay API
        </button>
        <button
          onClick={() => setActiveTab('communication')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'communication'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Mail size={20} />
          Communication
        </button>
        <button
          onClick={() => setActiveTab('ai-config')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'ai-config'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Bot size={20} />
          Config AI
        </button>
        <button
          onClick={() => setActiveTab('newsletter')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'newsletter'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Megaphone size={20} />
          Newsletter
        </button>
        <button
          onClick={() => setActiveTab('ipapi')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'ipapi'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <Globe size={20} />
          Géolocalisation
        </button>
        <button
          onClick={() => setActiveTab('currency-api')}
          className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap transition-colors ${
            activeTab === 'currency-api'
              ? 'bg-blue-600 text-white'
              : 'bg-white text-gray-700 hover:bg-gray-100 border border-gray-200'
          }`}
        >
          <DollarSign size={20} />
          API Conversion
        </button>
      </div>

      {activeTab === 'general' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6">
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                onClick={() => setGeneralSubTab('settings')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  generalSubTab === 'settings'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Settings size={18} />
                Paramètres Généraux
              </button>
              <button
                onClick={() => setGeneralSubTab('logo')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  generalSubTab === 'logo'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Image size={18} />
                Logo de la plateforme
              </button>
              <button
                onClick={() => setGeneralSubTab('security')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  generalSubTab === 'security'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Shield size={18} />
                Sécurité
              </button>
              <button
                onClick={() => setGeneralSubTab('colors')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  generalSubTab === 'colors'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Palette size={18} />
                Couleur
              </button>
            </div>

          {generalSubTab === 'logo' && (
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <Image className="inline mr-2" size={16} />
                Logo de la plateforme
              </label>
              <div className="flex items-start gap-4">
                {platformSettings.platform_logo_url ? (
                  <div className="relative">
                    <div className="border border-gray-200 rounded-lg bg-gray-50 p-4">
                      <img
                        src={platformSettings.platform_logo_url}
                        alt="Platform Logo"
                        className="max-w-[250px] max-h-[80px] object-contain"
                      />
                    </div>
                    <button
                      onClick={handleRemoveLogo}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      title="Supprimer le logo"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="w-[250px] h-[80px] border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                    <Image size={32} className="text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    id="logo-upload"
                    accept="image/*"
                    onChange={handleLogoUpload}
                    disabled={uploadingLogo}
                    className="hidden"
                  />
                  <label
                    htmlFor="logo-upload"
                    className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors inline-flex ${
                      uploadingLogo ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Upload size={20} />
                    {uploadingLogo ? 'Upload en cours...' : 'Télécharger le logo'}
                  </label>
                  <div className="mt-3 space-y-2">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-blue-900 mb-1">Dimensions recommandées:</p>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li><strong>Desktop:</strong> 250 x 80 pixels (format horizontal)</li>
                        <li><strong>Mobile:</strong> 150 x 50 pixels (compact)</li>
                      </ul>
                    </div>
                    <p className="text-xs text-gray-500">
                      <strong>Format:</strong> PNG, JPG, GIF (max 2 MB)<br />
                      <strong>Conseil:</strong> Utilisez un logo horizontal avec fond transparent (PNG) pour une meilleure intégration
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <Image className="inline mr-2" size={16} />
                Logo du footer
              </label>
              <div className="flex items-start gap-4">
                {platformSettings.footer_logo_url ? (
                  <div className="relative">
                    <div className="border border-gray-200 rounded-lg bg-gray-50 p-4">
                      <img
                        src={platformSettings.footer_logo_url}
                        alt="Footer Logo"
                        className="max-w-[200px] max-h-[60px] object-contain"
                      />
                    </div>
                    <button
                      onClick={handleRemoveFooterLogo}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      title="Supprimer le logo footer"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="w-[200px] h-[60px] border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                    <Image size={28} className="text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    id="footer-logo-upload"
                    accept="image/*"
                    onChange={handleFooterLogoUpload}
                    disabled={uploadingFooterLogo}
                    className="hidden"
                  />
                  <label
                    htmlFor="footer-logo-upload"
                    className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors inline-flex ${
                      uploadingFooterLogo ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Upload size={20} />
                    {uploadingFooterLogo ? 'Upload en cours...' : 'Télécharger le logo footer'}
                  </label>
                  <div className="mt-3 space-y-2">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-blue-900 mb-1">Dimensions recommandées:</p>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li><strong>Desktop:</strong> 200 x 60 pixels (format horizontal)</li>
                        <li><strong>Mobile:</strong> 120 x 40 pixels (compact)</li>
                      </ul>
                    </div>
                    <p className="text-xs text-gray-500">
                      <strong>Format:</strong> PNG, JPG, GIF (max 2 MB)<br />
                      <strong>Conseil:</strong> Logo plus petit pour le footer, idéalement avec fond transparent (PNG)
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-3">
                <Image className="inline mr-2" size={16} />
                Favicon de la plateforme
              </label>
              <div className="flex items-start gap-4">
                {platformSettings.favicon_url ? (
                  <div className="relative">
                    <div className="border border-gray-200 rounded-lg bg-gray-50 p-4">
                      <img
                        src={platformSettings.favicon_url}
                        alt="Favicon"
                        className="w-[32px] h-[32px] object-contain"
                      />
                    </div>
                    <button
                      onClick={handleRemoveFavicon}
                      className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 hover:bg-red-600 transition-colors"
                      title="Supprimer le favicon"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
                      </svg>
                    </button>
                  </div>
                ) : (
                  <div className="w-[32px] h-[32px] border-2 border-dashed border-gray-300 rounded-lg flex items-center justify-center bg-gray-50">
                    <Image size={16} className="text-gray-400" />
                  </div>
                )}
                <div className="flex-1">
                  <input
                    type="file"
                    id="favicon-upload"
                    accept="image/svg+xml,image/png,image/x-icon"
                    onChange={handleFaviconUpload}
                    disabled={uploadingFavicon}
                    className="hidden"
                  />
                  <label
                    htmlFor="favicon-upload"
                    className={`flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 cursor-pointer transition-colors inline-flex ${
                      uploadingFavicon ? 'opacity-50 cursor-not-allowed' : ''
                    }`}
                  >
                    <Upload size={20} />
                    {uploadingFavicon ? 'Upload en cours...' : 'Télécharger le favicon'}
                  </label>
                  <div className="mt-3 space-y-2">
                    <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                      <p className="text-xs font-semibold text-blue-900 mb-1">Dimensions recommandées:</p>
                      <ul className="text-xs text-blue-800 space-y-1">
                        <li><strong>Standard:</strong> 32 x 32 pixels (format carré)</li>
                        <li><strong>Haute résolution:</strong> 64 x 64 pixels</li>
                      </ul>
                    </div>
                    <p className="text-xs text-gray-500">
                      <strong>Format:</strong> SVG, PNG, ICO (max 1 MB)<br />
                      <strong>Conseil:</strong> Format SVG recommandé pour une qualité optimale
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
          )}

          {generalSubTab === 'settings' && (
          <div className="space-y-4">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Paramètres Généraux</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de la plateforme
                </label>
                <input
                  type="text"
                  value={platformSettings.platform_name}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, platform_name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL de la plateforme
                </label>
                <input
                  type="url"
                  value={platformSettings.platform_url}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, platform_url: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Email de support
              </label>
              <input
                type="email"
                value={platformSettings.support_email}
                onChange={(e) => setPlatformSettings({ ...platformSettings, support_email: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Info className="inline mr-2" size={16} />
                Texte du pied de page des factures
              </label>
              <input
                type="text"
                value={platformSettings.invoice_footer_text || 'By Lengo360'}
                onChange={(e) => setPlatformSettings({ ...platformSettings, invoice_footer_text: e.target.value })}
                placeholder="Ex: By Lengo360, Powered by YourCompany..."
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">
                Ce texte apparaîtra en bas à gauche de toutes les factures générées par les abonnés
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nombre maximum d'entreprises
                </label>
                <input
                  type="number"
                  value={platformSettings.max_companies}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, max_companies: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Timeout de session (minutes)
                </label>
                <input
                  type="number"
                  value={platformSettings.session_timeout_minutes}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, session_timeout_minutes: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            <div className="space-y-3 pt-4 border-t border-gray-200">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.maintenance_mode}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, maintenance_mode: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Mode maintenance</span>
                  <p className="text-xs text-gray-500">Désactive l'accès à la plateforme pour les utilisateurs</p>
                </div>
              </label>

              {platformSettings.maintenance_mode && (
                <div className="ml-8">
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Message de maintenance
                  </label>
                  <textarea
                    value={platformSettings.maintenance_message || ''}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, maintenance_message: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Notre site est actuellement en maintenance. Nous serons de retour bientôt."
                  />
                  <p className="text-xs text-gray-500 mt-1">Message affiché aux utilisateurs pendant la maintenance</p>
                </div>
              )}

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.allow_new_registrations}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, allow_new_registrations: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Autoriser les nouvelles inscriptions</span>
                  <p className="text-xs text-gray-500">Permet aux nouvelles entreprises de s'inscrire</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.allow_phone_login}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, allow_phone_login: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Autoriser la connexion par téléphone</span>
                  <p className="text-xs text-gray-500">Permet aux utilisateurs de se connecter avec leur numéro de téléphone</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.require_email_verification}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, require_email_verification: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Vérification email requise</span>
                  <p className="text-xs text-gray-500">Les utilisateurs doivent vérifier leur email</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.dark_mode_enabled}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, dark_mode_enabled: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Activer le mode dark</span>
                  <p className="text-xs text-gray-500">Active le mode sombre pour tous les utilisateurs de la plateforme</p>
                </div>
              </label>
            </div>

            <div className="space-y-4 pt-6 border-t border-gray-200">
              <h4 className="text-md font-semibold text-gray-900 flex items-center gap-2">
                <Phone size={20} className="text-blue-600" />
                Configuration de la page Contact
              </h4>
              <p className="text-sm text-gray-600">
                Configurez les informations affichées sur la page Contact publique
              </p>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Mail className="inline mr-2" size={16} />
                  Email de contact
                </label>
                <input
                  type="email"
                  value={platformSettings.contact_email || ''}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, contact_email: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="contact@lengo360.com"
                />
                <p className="text-xs text-gray-500 mt-1">Email affiché sur la page Contact</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h5 className="text-sm font-semibold text-green-900 mb-3 flex items-center gap-2">
                    <span className="text-lg">🇬🇳</span> Informations Guinée
                  </h5>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={platformSettings.guinea_email || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, guinea_email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                        placeholder="contact@lengo360.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Téléphone
                      </label>
                      <input
                        type="text"
                        value={platformSettings.guinea_phone || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, guinea_phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                        placeholder="+224 620 00 00 00"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Adresse bureau
                      </label>
                      <input
                        type="text"
                        value={platformSettings.guinea_address || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, guinea_address: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                        placeholder="Conakry, Guinée"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Région
                      </label>
                      <input
                        type="text"
                        value={platformSettings.guinea_region || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, guinea_region: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent text-sm"
                        placeholder="Afrique de l'Ouest"
                      />
                    </div>
                  </div>
                </div>

                <div className="bg-red-50 border border-red-200 rounded-lg p-4">
                  <h5 className="text-sm font-semibold text-red-900 mb-3 flex items-center gap-2">
                    <span className="text-lg">🇲🇦</span> Informations Maroc
                  </h5>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Email
                      </label>
                      <input
                        type="email"
                        value={platformSettings.morocco_email || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, morocco_email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                        placeholder="contact.ma@lengo360.com"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Téléphone
                      </label>
                      <input
                        type="text"
                        value={platformSettings.morocco_phone || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, morocco_phone: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                        placeholder="+212 5XX XX XX XX"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Adresse bureau
                      </label>
                      <input
                        type="text"
                        value={platformSettings.morocco_address || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, morocco_address: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                        placeholder="Casablanca, Maroc"
                      />
                    </div>
                    <div>
                      <label className="block text-xs font-medium text-gray-700 mb-1">
                        Région
                      </label>
                      <input
                        type="text"
                        value={platformSettings.morocco_region || ''}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, morocco_region: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-red-500 focus:border-transparent text-sm"
                        placeholder="Afrique du Nord"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={savePlatformSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
          )}

          {generalSubTab === 'security' && (
            <PortalSecuritySettings />
          )}

          {generalSubTab === 'colors' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-start gap-3">
                  <Info className="text-blue-600 mt-1 flex-shrink-0" size={20} />
                  <div>
                    <h4 className="font-semibold text-blue-900 mb-1">Personnalisation de l'interface</h4>
                    <p className="text-sm text-blue-700">
                      Personnalisez la couleur principale du menu latéral (sidebar) pour toutes les applications abonnées à votre plateforme.
                      Cette couleur sera appliquée automatiquement à tous les éléments du menu de navigation.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-white border border-gray-200 rounded-xl p-6">
                <label className="block text-sm font-medium text-gray-700 mb-6">
                  <Palette className="inline mr-2" size={18} />
                  Couleurs du menu latéral (Sidebar)
                </label>

                <div className="space-y-6">
                  {/* Couleur principale (éléments actifs) */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Couleur principale (éléments actifs)</h4>
                    <div className="flex items-center gap-4">
                      <input
                        type="color"
                        value={platformSettings.sidebar_color || '#2362B0'}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, sidebar_color: e.target.value })}
                        className="h-16 w-24 rounded-lg border border-gray-300 cursor-pointer"
                      />
                      <div className="flex-1">
                        <input
                          type="text"
                          value={platformSettings.sidebar_color || '#2362B0'}
                          onChange={(e) => setPlatformSettings({ ...platformSettings, sidebar_color: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-lg bg-white"
                          placeholder="#2362B0"
                          maxLength={7}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Couleur des éléments de menu sélectionnés et boutons
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* Couleur de fond du sidebar */}
                  <div className="border border-gray-200 rounded-lg p-4 bg-gray-50">
                    <h4 className="text-sm font-semibold text-gray-900 mb-3">Couleur de fond du sidebar</h4>
                    <div className="flex items-center gap-4">
                      <input
                        type="color"
                        value={platformSettings.sidebar_bg_color || '#FFFFFF'}
                        onChange={(e) => setPlatformSettings({ ...platformSettings, sidebar_bg_color: e.target.value })}
                        className="h-16 w-24 rounded-lg border border-gray-300 cursor-pointer"
                      />
                      <div className="flex-1">
                        <input
                          type="text"
                          value={platformSettings.sidebar_bg_color || '#FFFFFF'}
                          onChange={(e) => setPlatformSettings({ ...platformSettings, sidebar_bg_color: e.target.value })}
                          className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent font-mono text-lg bg-white"
                          placeholder="#FFFFFF"
                          maxLength={7}
                        />
                        <p className="text-xs text-gray-500 mt-1">
                          Couleur de fond du menu latéral (blanc par défaut)
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <p className="text-sm font-medium text-gray-700 mb-3">Couleurs principales prédéfinies</p>
                    <div className="grid grid-cols-8 gap-3">
                      {[
                        { name: 'Bleu (Défaut)', color: '#2362B0' },
                        { name: 'Bleu foncé', color: '#1e3a8a' },
                        { name: 'Bleu ciel', color: '#0284c7' },
                        { name: 'Vert', color: '#059669' },
                        { name: 'Vert émeraude', color: '#10b981' },
                        { name: 'Orange', color: '#ea580c' },
                        { name: 'Rouge', color: '#dc2626' },
                        { name: 'Violet', color: '#7c3aed' },
                        { name: 'Rose', color: '#db2777' },
                        { name: 'Gris foncé', color: '#374151' },
                        { name: 'Gris ardoise', color: '#475569' },
                        { name: 'Teal', color: '#0d9488' },
                        { name: 'Cyan', color: '#0891b2' },
                        { name: 'Amber', color: '#d97706' },
                        { name: 'Lime', color: '#65a30d' },
                        { name: 'Indigo', color: '#4f46e5' },
                      ].map((preset) => (
                        <button
                          key={preset.color}
                          type="button"
                          onClick={() => setPlatformSettings({ ...platformSettings, sidebar_color: preset.color })}
                          className={`h-12 rounded-lg border-2 transition-all hover:scale-110 ${
                            platformSettings.sidebar_color === preset.color
                              ? 'border-gray-900 shadow-lg'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                          style={{ backgroundColor: preset.color }}
                          title={preset.name}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="border-t border-gray-200 pt-4">
                    <p className="text-sm font-medium text-gray-700 mb-3">Couleurs de fond prédéfinies</p>
                    <div className="grid grid-cols-8 gap-3">
                      {[
                        { name: 'Blanc (Défaut)', color: '#FFFFFF' },
                        { name: 'Gris très clair', color: '#F9FAFB' },
                        { name: 'Gris clair', color: '#F3F4F6' },
                        { name: 'Gris', color: '#E5E7EB' },
                        { name: 'Gris foncé', color: '#1F2937' },
                        { name: 'Gris ardoise', color: '#334155' },
                        { name: 'Bleu foncé', color: '#1e3a8a' },
                        { name: 'Marine', color: '#0f172a' },
                        { name: 'Noir', color: '#000000' },
                        { name: 'Bleu nuit', color: '#172554' },
                        { name: 'Vert foncé', color: '#064e3b' },
                        { name: 'Violet foncé', color: '#581c87' },
                      ].map((preset) => (
                        <button
                          key={preset.color}
                          type="button"
                          onClick={() => setPlatformSettings({ ...platformSettings, sidebar_bg_color: preset.color })}
                          className={`h-12 rounded-lg border-2 transition-all hover:scale-110 ${
                            platformSettings.sidebar_bg_color === preset.color
                              ? 'border-blue-500 shadow-lg ring-2 ring-blue-200'
                              : 'border-gray-300 hover:border-gray-400'
                          }`}
                          style={{ backgroundColor: preset.color }}
                          title={preset.name}
                        />
                      ))}
                    </div>
                  </div>

                  <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                    <p className="text-sm font-medium text-gray-700 mb-3">Aperçu du sidebar</p>
                    <div className="flex items-start gap-4">
                      <div
                        className="w-48 rounded-lg shadow-lg overflow-hidden border border-gray-300"
                        style={{ backgroundColor: platformSettings.sidebar_bg_color || '#FFFFFF' }}
                      >
                        <div className="p-4 space-y-2">
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100/50">
                            <div className="w-4 h-4 rounded bg-gray-400"></div>
                            <div className="h-3 bg-gray-400 rounded flex-1"></div>
                          </div>
                          <div
                            className="flex items-center gap-2 px-3 py-2 rounded-lg text-white font-semibold shadow-md"
                            style={{ backgroundColor: platformSettings.sidebar_color || '#2362B0' }}
                          >
                            <div className="w-4 h-4 rounded bg-white/30"></div>
                            <div className="text-xs">Menu actif</div>
                          </div>
                          <div className="flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-100/50">
                            <div className="w-4 h-4 rounded bg-gray-400"></div>
                            <div className="h-3 bg-gray-400 rounded flex-1"></div>
                          </div>
                        </div>
                      </div>
                      <div className="flex-1 text-sm text-gray-600">
                        <p className="font-medium mb-2">Aperçu des couleurs :</p>
                        <ul className="list-disc list-inside space-y-1">
                          <li>Couleur principale : Éléments actifs et sélectionnés</li>
                          <li>Couleur de fond : Arrière-plan du menu latéral</li>
                          <li>Contraste automatique du texte selon le fond</li>
                        </ul>
                        <p className="mt-3 text-xs text-gray-500 italic">
                          Les changements s'appliquent à toutes les applications abonnées
                        </p>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="mt-6 pt-4 border-t border-gray-200">
                  <button
                    onClick={savePlatformSettings}
                    disabled={saving}
                    className="flex items-center gap-2 px-6 py-3 bg-gradient-to-r from-blue-600 to-blue-700 text-white rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                  >
                    <Save size={18} />
                    {saving ? 'Enregistrement...' : 'Enregistrer les modifications'}
                  </button>
                </div>
              </div>
            </div>
          )}

          </div>
        </div>
      )}

      {activeTab === 'lengo-pay' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Configuration Lengo Pay</h3>
              <p className="text-sm text-gray-600 mt-1">API de paiement pour la plateforme LENGO360</p>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={lengoPaySettings.enabled}
                onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, enabled: e.target.checked })}
                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-900">Activer Lengo Pay</span>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Globe className="inline mr-2" size={16} />
                URL de Base API
              </label>
              <input
                type="url"
                value={lengoPaySettings.base_url}
                onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, base_url: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent bg-gray-50"
                placeholder="https://portal.lengopay.com"
                readOnly
              />
              <p className="text-xs text-gray-500 mt-1">URL officielle de l'API Lengo Pay</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Key className="inline mr-2" size={16} />
                  License Key (Clé de Licence)
                </label>
                <div className="relative">
                  <input
                    type={showPasswords['license_key'] ? 'text' : 'password'}
                    value={lengoPaySettings.license_key}
                    onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, license_key: e.target.value })}
                    className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Votre License Key"
                  />
                  <button
                    type="button"
                    onClick={() => togglePasswordVisibility('license_key')}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                  >
                    {showPasswords['license_key'] ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">Utilisée pour l'authentification Basic Auth</p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Database className="inline mr-2" size={16} />
                  Site ID
                </label>
                <input
                  type="text"
                  value={lengoPaySettings.site_id}
                  onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, site_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Votre Site ID"
                />
                <p className="text-xs text-gray-500 mt-1">ID unique de votre site sur Lengo Pay</p>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Server className="inline mr-2" size={16} />
                URL de Callback (HTTPS obligatoire)
              </label>
              <input
                type="url"
                value={lengoPaySettings.callback_url}
                onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, callback_url: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://api.lengo360.com/lengo-pay/callback"
              />
              <p className="text-xs text-gray-500 mt-1">URL où Lengo Pay enverra les notifications de statut de transaction</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Types de Comptes Supportés
              </label>
              <input
                type="text"
                value={lengoPaySettings.supported_accounts}
                onChange={(e) => setLengoPaySettings({ ...lengoPaySettings, supported_accounts: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="lp-om-gn,lp-momo-gn,lp-card-gn"
              />
              <p className="text-xs text-gray-500 mt-1">Comptes séparés par virgule (ex: lp-om-gn pour Orange Money, lp-momo-gn pour MTN MoMo, lp-card-gn pour Carte)</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
              <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                Configuration Lengo Pay - Points importants
              </h4>
              <ul className="text-xs text-blue-800 space-y-2 list-disc list-inside">
                <li><strong>Authentication:</strong> Utilise Basic Auth avec votre License Key</li>
                <li><strong>Base URL:</strong> https://portal.lengopay.com (Production)</li>
                <li><strong>Endpoints principaux:</strong>
                  <ul className="ml-6 mt-1 space-y-1">
                    <li>• POST /api/v2/payments - Initier un paiement</li>
                    <li>• POST /api/v2/cashin/request - Demande de dépôt</li>
                    <li>• POST /api/v2/transaction/status - Vérifier le statut</li>
                    <li>• GET /api/getbalance/{'{Site ID}'} - Consulter le solde</li>
                  </ul>
                </li>
                <li><strong>Callback:</strong> Doit être en HTTPS, reçoit pay_id, status, amount, message, account</li>
                <li><strong>Devise:</strong> {currency} (Franc Guinéen)</li>
                <li><strong>Comptes supportés:</strong>
                  <ul className="ml-6 mt-1 space-y-1">
                    <li>• lp-om-gn (Orange Money Guinée)</li>
                    <li>• lp-momo-gn (MTN Mobile Money Guinée)</li>
                    <li>• lp-card-gn (Paiement par Carte Bancaire / Paycard)</li>
                  </ul>
                </li>
                <li><strong>Format:</strong> Tous les montants doivent être des chaînes numériques</li>
              </ul>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
              <h4 className="text-sm font-semibold text-green-900 mb-2">Documentation officielle</h4>
              <p className="text-xs text-green-800">
                Consultez la documentation complète sur{' '}
                <a
                  href="https://documentation.lengopay.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline font-semibold hover:text-green-900"
                >
                  documentation.lengopay.com
                </a>
              </p>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={saveLengoPaySettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'communication' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200">
          <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-50 to-blue-100/50">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Communication</h3>
            <p className="text-sm text-gray-600">Gérez les paramètres de communication de la plateforme</p>
          </div>

          <div className="p-6">
            <div className="flex flex-wrap gap-3 mb-6">
              <button
                onClick={() => setCommunicationSubTab('email')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  communicationSubTab === 'email'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Mail size={18} />
                Email
              </button>
              <button
                onClick={() => setCommunicationSubTab('notifications')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  communicationSubTab === 'notifications'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Bell size={18} />
                Notifications
              </button>
              <button
                onClick={() => setCommunicationSubTab('security')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  communicationSubTab === 'security'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Shield size={18} />
                Sécurité
              </button>
              <button
                onClick={() => setCommunicationSubTab('sms')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  communicationSubTab === 'sms'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Smartphone size={18} />
                SMS
              </button>
              <button
                onClick={() => setCommunicationSubTab('widgets')}
                className={`flex items-center gap-2 px-5 py-3 rounded-xl whitespace-nowrap transition-all font-medium ${
                  communicationSubTab === 'widgets'
                    ? 'bg-gradient-to-r from-blue-600 to-blue-700 text-white shadow-lg shadow-blue-500/30 scale-105'
                    : 'bg-gray-50 text-gray-700 hover:bg-gray-100 border border-gray-200 hover:border-gray-300'
                }`}
              >
                <Megaphone size={18} />
                Widgets
              </button>
            </div>

          {communicationSubTab === 'email' && (
          <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Configuration Email</h3>
          <p className="text-sm text-gray-600 mb-4">Sélectionnez et activez un fournisseur d'email. Un seul peut être actif à la fois.</p>
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div
                className={`border-2 rounded-lg p-4 transition-all ${
                  emailSettings.provider === 'amazon_ses'
                    ? 'border-orange-500 bg-orange-50'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg flex items-center justify-center">
                      <Server className="text-white" size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Amazon SES</h4>
                      <p className="text-sm text-gray-600">Amazon Web Services</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailSettings.provider === 'amazon_ses'}
                      onChange={() => setEmailSettings({ ...emailSettings, provider: 'amazon_ses' })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-orange-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-orange-600"></div>
                  </label>
                </div>
              </div>

              <div
                className={`border-2 rounded-lg p-4 transition-all ${
                  emailSettings.provider === 'elastic_email'
                    ? 'border-blue-500 bg-blue-50'
                    : 'border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center">
                      <Mail className="text-white" size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">Elastic Mail</h4>
                      <p className="text-sm text-gray-600">Service professionnel</p>
                    </div>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={emailSettings.provider === 'elastic_email'}
                      onChange={() => setEmailSettings({ ...emailSettings, provider: 'elastic_email' })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
              </div>
            </div>

            {emailSettings.provider === 'amazon_ses' && (
              <div className="space-y-4 bg-orange-50 border-2 border-orange-200 rounded-lg p-6">
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                    <CheckCircle size={18} />
                    Configuration Amazon SES
                  </h4>
                  <p className="text-sm text-blue-800">
                    Amazon SES est un service d'envoi d'emails hautement évolutif et fiable pour l'envoi d'OTP et la vérification d'email.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">AWS Access Key ID *</label>
                  <input
                    type="text"
                    value={emailSettings.aws_access_key_id || ''}
                    onChange={(e) => setEmailSettings({ ...emailSettings, aws_access_key_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="AKIAIOSFODNN7EXAMPLE"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">AWS Secret Access Key *</label>
                  <div className="relative">
                    <input
                      type={showPasswords['aws_secret'] ? 'text' : 'password'}
                      value={emailSettings.aws_secret_access_key || ''}
                      onChange={(e) => setEmailSettings({ ...emailSettings, aws_secret_access_key: e.target.value })}
                      className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('aws_secret')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPasswords['aws_secret'] ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Région AWS *</label>
                  <select
                    value={emailSettings.aws_region || 'us-east-1'}
                    onChange={(e) => setEmailSettings({ ...emailSettings, aws_region: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="us-east-1">US East (N. Virginia) - us-east-1</option>
                    <option value="us-east-2">US East (Ohio) - us-east-2</option>
                    <option value="us-west-1">US West (N. California) - us-west-1</option>
                    <option value="us-west-2">US West (Oregon) - us-west-2</option>
                    <option value="eu-west-1">Europe (Ireland) - eu-west-1</option>
                    <option value="eu-west-2">Europe (London) - eu-west-2</option>
                    <option value="eu-west-3">Europe (Paris) - eu-west-3</option>
                    <option value="eu-central-1">Europe (Frankfurt) - eu-central-1</option>
                    <option value="ap-south-1">Asia Pacific (Mumbai) - ap-south-1</option>
                    <option value="ap-northeast-1">Asia Pacific (Tokyo) - ap-northeast-1</option>
                    <option value="ap-northeast-2">Asia Pacific (Seoul) - ap-northeast-2</option>
                    <option value="ap-southeast-1">Asia Pacific (Singapore) - ap-southeast-1</option>
                    <option value="ap-southeast-2">Asia Pacific (Sydney) - ap-southeast-2</option>
                  </select>
                </div>
              </div>
            )}

            {emailSettings.provider === 'elastic_email' && (
              <div className="space-y-4 bg-blue-50 border-2 border-blue-200 rounded-lg p-6">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <h4 className="font-medium text-green-900 mb-2 flex items-center gap-2">
                    <CheckCircle size={18} />
                    Configuration Elastic Mail
                  </h4>
                  <p className="text-sm text-green-800">
                    Elastic Mail offre une solution d'envoi d'emails simple et économique pour l'envoi d'OTP et la vérification d'email.
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Clé API Elastic Mail *</label>
                  <div className="relative">
                    <input
                      type={showPasswords['elastic_api'] ? 'text' : 'password'}
                      value={emailSettings.elastic_email_api_key || ''}
                      onChange={(e) => setEmailSettings({ ...emailSettings, elastic_email_api_key: e.target.value })}
                      className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Votre clé API Elastic Mail"
                    />
                    <button
                      type="button"
                      onClick={() => togglePasswordVisibility('elastic_api')}
                      className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                    >
                      {showPasswords['elastic_api'] ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Obtenez votre clé API depuis votre tableau de bord Elastic Mail
                  </p>
                </div>
              </div>
            )}

            <div className="border-t border-gray-200 pt-6">
              <h4 className="text-md font-semibold text-gray-800 mb-4">Informations d'expéditeur par défaut</h4>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-4">
                <div className="flex items-start gap-3">
                  <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={18} />
                  <div>
                    <p className="text-sm text-blue-900 font-medium">Expéditeur par défaut pour tous les utilisateurs</p>
                    <p className="text-xs text-blue-800 mt-1">
                      Ces informations seront pré-remplies pour toutes les entreprises qui utilisent
                      les identifiants Elastic Email de Lengo360. Recommandé: no-reply@lengo360.com
                    </p>
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Email d'expéditeur *</label>
                  <input
                    type="email"
                    value={emailSettings.smtp_from_email}
                    onChange={(e) => setEmailSettings({ ...emailSettings, smtp_from_email: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="no-reply@lengo360.com"
                  />
                  <p className="text-xs text-gray-500 mt-1">
                    Cet email doit être vérifié dans votre compte Elastic Email
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Nom d'expéditeur *</label>
                  <input
                    type="text"
                    value={emailSettings.smtp_from_name}
                    onChange={(e) => setEmailSettings({ ...emailSettings, smtp_from_name: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Lengo360"
                  />
                </div>
              </div>
            </div>

            <div className="border-t border-gray-200 pt-6">
              <h4 className="text-md font-semibold text-gray-800 mb-4">Tester la configuration</h4>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
                <p className="text-xs text-yellow-800">
                  <strong>Important :</strong> Assurez-vous d'avoir enregistré votre configuration (bouton "Enregistrer" en bas de page) avant de tester. Le test utilisera le nom d'expéditeur et l'email sauvegardés dans la base de données.
                </p>
              </div>

              <div className="bg-gradient-to-r from-green-50 to-emerald-50 border-2 border-green-200 rounded-lg p-6">
                <p className="text-sm text-gray-700 mb-4">
                  Envoyez un email de test pour vérifier que votre configuration fonctionne correctement avant de l'utiliser en production.
                </p>
                <div className="flex gap-3">
                  <div className="flex-1">
                    <input
                      type="email"
                      value={testEmail}
                      onChange={(e) => setTestEmail(e.target.value)}
                      placeholder="adresse@exemple.com"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                    />
                  </div>
                  <button
                    onClick={sendTestEmail}
                    disabled={sendingTest || !emailSettings.provider || emailSettings.provider === 'none'}
                    className="flex items-center gap-2 bg-green-600 text-white px-6 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors whitespace-nowrap"
                  >
                    <Mail size={20} />
                    {sendingTest ? 'Envoi en cours...' : 'Envoyer un test'}
                  </button>
                </div>
                {emailSettings.provider === 'none' && (
                  <p className="text-xs text-orange-600 mt-2">
                    Veuillez d'abord sélectionner et configurer un fournisseur d'email ci-dessus
                  </p>
                )}
              </div>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <h4 className="font-medium text-blue-900 mb-2 flex items-center gap-2">
                <AlertCircle size={18} />
                Guide de configuration
              </h4>
              <div className="text-sm text-blue-800 space-y-2">
                <div>
                  <strong>Amazon SES:</strong>
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Créez un compte AWS et activez SES</li>
                    <li>Créez des identifiants IAM avec permissions SES</li>
                    <li>Vérifiez votre email d'expéditeur dans la console SES</li>
                  </ul>
                </div>
                <div>
                  <strong>Elastic Mail:</strong>
                  <ul className="list-disc list-inside ml-4 mt-1">
                    <li>Créez un compte sur elasticemail.com</li>
                    <li>Générez une clé API depuis Settings &gt; Create API Key</li>
                    <li>Vérifiez votre email d'expéditeur</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={saveEmailSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
          )}

          {communicationSubTab === 'notifications' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Paramètres de Notifications</h3>
          <div className="space-y-4">
            <div className="space-y-3">
              <h4 className="text-sm font-semibold text-gray-800">Canaux de notification</h4>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.email_notifications}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, email_notifications: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Notifications par email</span>
                  <p className="text-xs text-gray-500">Envoyer des notifications par email</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.sms_notifications}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, sms_notifications: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Notifications par SMS</span>
                  <p className="text-xs text-gray-500">Envoyer des notifications par SMS</p>
                </div>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.push_notifications}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, push_notifications: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Notifications push</span>
                  <p className="text-xs text-gray-500">Envoyer des notifications push dans le navigateur</p>
                </div>
              </label>
            </div>

            <div className="space-y-3 pt-4 border-t border-gray-200">
              <h4 className="text-sm font-semibold text-gray-800">Événements à notifier</h4>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.notify_new_company}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, notify_new_company: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-900">Nouvelle entreprise inscrite</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.notify_subscription_change}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, notify_subscription_change: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-900">Changement d'abonnement</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.notify_payment_received}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, notify_payment_received: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-900">Paiement reçu</span>
              </label>

              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={notificationSettings.notify_support_ticket}
                  onChange={(e) => setNotificationSettings({ ...notificationSettings, notify_support_ticket: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-900">Nouveau ticket de support</span>
              </label>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={saveNotificationSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
          )}

          {communicationSubTab === 'security' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Paramètres de Sécurité</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Longueur minimale du mot de passe
              </label>
              <input
                type="number"
                min="6"
                max="32"
                value={platformSettings.password_min_length}
                onChange={(e) => setPlatformSettings({ ...platformSettings, password_min_length: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
              <p className="text-xs text-gray-500 mt-1">Recommandé : au moins 8 caractères</p>
            </div>

            <div className="space-y-3 pt-4 border-t border-gray-200">
              <label className="flex items-center gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={platformSettings.require_email_verification}
                  onChange={(e) => setPlatformSettings({ ...platformSettings, require_email_verification: e.target.checked })}
                  className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <div>
                  <span className="text-sm font-medium text-gray-900">Vérification email obligatoire</span>
                  <p className="text-xs text-gray-500">Les utilisateurs doivent vérifier leur adresse email</p>
                </div>
              </label>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mt-6">
              <h4 className="text-sm font-semibold text-yellow-900 mb-2 flex items-center gap-2">
                <Shield size={16} />
                Recommandations de sécurité
              </h4>
              <ul className="text-xs text-yellow-800 space-y-1 list-disc list-inside">
                <li>Utilisez des mots de passe forts d'au moins 8 caractères</li>
                <li>Activez la vérification email pour plus de sécurité</li>
                <li>Configurez un timeout de session approprié</li>
                <li>Surveillez régulièrement les logs d'activité</li>
                <li>Gardez toutes les clés API secrètes et sécurisées</li>
              </ul>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={savePlatformSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
          )}

          {communicationSubTab === 'sms' && (
        <div>
          <div className="flex items-start justify-between mb-6">
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Configuration SMS API</h3>
              <p className="text-sm text-gray-600 mt-1">API d'envoi de SMS pour la plateforme LENGO360</p>
            </div>
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={smsSettings.enabled}
                onChange={(e) => setSmsSettings({ ...smsSettings, enabled: e.target.checked })}
                className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-900">Activer SMS</span>
            </label>
          </div>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Globe className="inline mr-2" size={16} />
                URL de l'API SMS
              </label>
              <input
                type="url"
                value={smsSettings.api_url}
                onChange={(e) => setSmsSettings({ ...smsSettings, api_url: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="https://api.lengosms.com"
              />
              <p className="text-xs text-gray-500 mt-1">URL de base de votre fournisseur SMS</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Key className="inline mr-2" size={16} />
                Clé API
              </label>
              <div className="relative">
                <input
                  type={showPasswords['sms_api_key'] ? 'text' : 'password'}
                  value={smsSettings.api_key}
                  onChange={(e) => setSmsSettings({ ...smsSettings, api_key: e.target.value })}
                  className="w-full px-4 py-2 pr-12 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Votre clé API SMS"
                />
                <button
                  type="button"
                  onClick={() => togglePasswordVisibility('sms_api_key')}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500 hover:text-gray-700"
                >
                  {showPasswords['sms_api_key'] ? <EyeOff size={20} /> : <Eye size={20} />}
                </button>
              </div>
              <p className="text-xs text-gray-500 mt-1">Clé d'authentification fournie par votre opérateur SMS</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Smartphone className="inline mr-2" size={16} />
                Nom de l'expéditeur
              </label>
              <input
                type="text"
                value={smsSettings.sender_name}
                onChange={(e) => setSmsSettings({ ...smsSettings, sender_name: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="LENGO360"
                maxLength={11}
              />
              <p className="text-xs text-gray-500 mt-1">Nom affiché comme expéditeur (11 caractères max)</p>
            </div>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mt-6">
              <h4 className="text-sm font-semibold text-blue-900 mb-2 flex items-center gap-2">
                <AlertCircle size={16} />
                Configuration SMS - Points importants
              </h4>
              <ul className="text-xs text-blue-800 space-y-2 list-disc list-inside">
                <li><strong>API URL:</strong> L'URL de base de votre fournisseur SMS (ex: Lengo SMS, Twilio, etc.)</li>
                <li><strong>Clé API:</strong> Utilisée pour authentifier les requêtes auprès du fournisseur</li>
                <li><strong>Nom expéditeur:</strong> Maximum 11 caractères, peut être un nom ou un numéro</li>
                <li><strong>Format:</strong> Les numéros doivent être au format international (+224 pour la Guinée)</li>
                <li><strong>Usage:</strong> Notifications de paiement, alertes système, codes OTP, etc.</li>
                <li><strong>Coûts:</strong> Vérifiez les tarifs avec votre opérateur SMS</li>
              </ul>
            </div>

            <div className="bg-green-50 border border-green-200 rounded-lg p-4 mt-4">
              <h4 className="text-sm font-semibold text-green-900 mb-2">Cas d'utilisation</h4>
              <ul className="text-xs text-green-800 space-y-1 list-disc list-inside">
                <li>Notification de paiement d'abonnement</li>
                <li>Alerte de facture impayée</li>
                <li>Codes de vérification (OTP)</li>
                <li>Rappels d'échéance</li>
                <li>Notifications urgentes</li>
              </ul>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={saveSMSSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
          )}

          {communicationSubTab === 'widgets' && (
        <div>
          <h3 className="text-lg font-semibold text-gray-900 mb-6">Widgets du Site Vitrine</h3>
          <p className="text-sm text-gray-600 mb-6">Configurez les widgets Tidio (chat) et Axeptio (cookies) qui apparaîtront sur les pages publiques</p>

          <div className="space-y-6">
            <div className="border border-blue-200 bg-blue-50 rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Megaphone className="text-white" size={20} />
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-gray-900 mb-2">Tidio Chat (Gauche)</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Le widget de chat Tidio apparaîtra en bas à gauche du site vitrine pour permettre aux visiteurs de vous contacter instantanément.
                  </p>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Clé publique Tidio
                  </label>
                  <input
                    type="text"
                    value={platformSettings.tidio_public_key || ''}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, tidio_public_key: e.target.value })}
                    placeholder="Exemple: abcd1234efgh5678"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <div className="mt-2 space-y-2">
                    <p className="text-xs text-gray-500">
                      Pour obtenir votre clé publique Tidio:
                      <br />
                      1. Connectez-vous à <a href="https://www.tidio.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">tidio.com</a>
                      <br />
                      2. Allez dans Settings → Channels → Live Chat
                      <br />
                      3. Copiez le code d'installation et extrayez la clé publique
                    </p>
                    {platformSettings.tidio_public_key && (
                      <div className="bg-orange-50 border border-orange-200 rounded p-3">
                        <p className="text-xs text-orange-800 font-medium flex items-center gap-2 mb-2">
                          <AlertCircle size={14} />
                          Si vous voyez "Vérification de l'activation du widget"
                        </p>
                        <ul className="text-xs text-orange-700 space-y-1 ml-5">
                          <li>• Allez dans votre <a href="https://www.tidio.com/panel/settings/channels" target="_blank" rel="noopener noreferrer" className="text-orange-900 underline font-medium">panneau Tidio</a></li>
                          <li>• Vérifiez que le widget est bien activé (Settings → Channels → Live Chat)</li>
                          <li>• Cliquez sur "Enabled" pour activer le widget</li>
                          <li>• Patientez quelques minutes pour la propagation</li>
                          <li>• Testez sur une page publique comme Landing ou Contact</li>
                        </ul>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </div>

            <div className="border border-purple-200 bg-purple-50 rounded-lg p-6">
              <div className="flex items-start gap-4">
                <div className="w-10 h-10 bg-purple-500 rounded-lg flex items-center justify-center flex-shrink-0">
                  <Shield className="text-white" size={20} />
                </div>
                <div className="flex-1">
                  <h4 className="text-lg font-bold text-gray-900 mb-2">Axeptio Cookies (Droite)</h4>
                  <p className="text-sm text-gray-600 mb-4">
                    Le widget Axeptio apparaîtra en bas à droite du site vitrine pour gérer le consentement aux cookies (conformité RGPD).
                  </p>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    ID Client Axeptio
                  </label>
                  <input
                    type="text"
                    value={platformSettings.axeptio_client_id || ''}
                    onChange={(e) => setPlatformSettings({ ...platformSettings, axeptio_client_id: e.target.value })}
                    placeholder="Exemple: 5f5e8d9a7b8c1d2e3f4g5h6i"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-2">
                    Pour obtenir votre ID client Axeptio:
                    <br />
                    1. Connectez-vous à <a href="https://admin.axeptio.eu" target="_blank" rel="noopener noreferrer" className="text-purple-600 hover:underline">admin.axeptio.eu</a>
                    <br />
                    2. Sélectionnez votre projet
                    <br />
                    3. Allez dans "Intégration" et copiez le clientId
                  </p>
                </div>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                  <h4 className="font-medium text-yellow-900 mb-1">Informations importantes</h4>
                  <ul className="text-sm text-yellow-700 space-y-1">
                    <li>• Tidio sera affiché en <strong>bas à gauche</strong> du site vitrine</li>
                    <li>• Axeptio sera affiché en <strong>bas à droite</strong> du site vitrine</li>
                    <li>• Laissez les champs vides pour désactiver les widgets</li>
                    <li>• Les widgets apparaissent uniquement sur les pages publiques (Landing, Contact, etc.)</li>
                    <li>• Les changements sont appliqués immédiatement après sauvegarde</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={savePlatformSettings}
                disabled={saving}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Sauvegarder les paramètres'}
              </button>
            </div>
          </div>
        </div>
          )}
          </div>
        </div>
      )}

      {activeTab === 'ai-config' && (
        <AISettingsManager adminRole={adminRole} />
      )}

      {activeTab === 'newsletter' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Megaphone size={24} />
            Configuration Newsletter
          </h3>

          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-blue-900">
                  <p className="font-medium mb-1">À propos de la gestion des newsletters</p>
                  <p>Configurez votre service de newsletter préféré pour gérer les inscriptions à la newsletter sur votre plateforme.</p>
                </div>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Service de Newsletter
              </label>
              <select
                value={newsletterSettings.newsletter_provider}
                onChange={(e) => setNewsletterSettings({
                  ...newsletterSettings,
                  newsletter_provider: e.target.value as 'elastic_email' | 'mailchimp' | 'none'
                })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="none">Aucun (Désactivé)</option>
                <option value="elastic_email">Elastic Email (Email de bienvenue)</option>
                <option value="mailchimp">Mailchimp</option>
              </select>
              <p className="mt-2 text-sm text-gray-600">
                {newsletterSettings.newsletter_provider === 'elastic_email' &&
                  'Envoie un email de bienvenue via Elastic Email lors de l\'inscription'}
                {newsletterSettings.newsletter_provider === 'mailchimp' &&
                  'Ajoute automatiquement les abonnés à votre liste Mailchimp'}
                {newsletterSettings.newsletter_provider === 'none' &&
                  'Les inscriptions seront enregistrées dans la base de données uniquement'}
              </p>
            </div>

            {newsletterSettings.newsletter_provider === 'mailchimp' && (
              <div className="space-y-4 border-t border-gray-200 pt-6">
                <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <AlertCircle className="text-orange-600 flex-shrink-0 mt-0.5" size={20} />
                    <div className="text-sm text-orange-900">
                      <p className="font-medium mb-1">Configuration Mailchimp</p>
                      <p className="mb-2">Pour obtenir vos identifiants Mailchimp :</p>
                      <ol className="list-decimal list-inside space-y-1 ml-2">
                        <li>Connectez-vous à votre compte Mailchimp</li>
                        <li>Allez dans <strong>Account → Extras → API Keys</strong></li>
                        <li>Créez une nouvelle clé API</li>
                        <li>Le préfixe serveur est visible dans l'URL (ex: us1, us2)</li>
                        <li>L'ID de liste se trouve dans <strong>Audience → Settings → Audience name and defaults</strong></li>
                      </ol>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Key className="inline mr-2" size={16} />
                    Clé API Mailchimp *
                  </label>
                  <div className="relative">
                    <input
                      type={showPasswords['mailchimp_api_key'] ? 'text' : 'password'}
                      value={newsletterSettings.mailchimp_api_key}
                      onChange={(e) => setNewsletterSettings({ ...newsletterSettings, mailchimp_api_key: e.target.value })}
                      className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="abc123def456-us1"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPasswords({ ...showPasswords, mailchimp_api_key: !showPasswords['mailchimp_api_key'] })}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                    >
                      {showPasswords['mailchimp_api_key'] ? <EyeOff size={20} /> : <Eye size={20} />}
                    </button>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Server className="inline mr-2" size={16} />
                    Préfixe Serveur *
                  </label>
                  <input
                    type="text"
                    value={newsletterSettings.mailchimp_server_prefix}
                    onChange={(e) => setNewsletterSettings({ ...newsletterSettings, mailchimp_server_prefix: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="us1"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    Ex: us1, us2, us3... (visible dans l'URL de votre dashboard Mailchimp)
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    <Database className="inline mr-2" size={16} />
                    ID de Liste (Audience ID) *
                  </label>
                  <input
                    type="text"
                    value={newsletterSettings.mailchimp_list_id}
                    onChange={(e) => setNewsletterSettings({ ...newsletterSettings, mailchimp_list_id: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="a1b2c3d4e5"
                  />
                  <p className="mt-1 text-sm text-gray-500">
                    L'identifiant unique de votre liste/audience Mailchimp
                  </p>
                </div>
              </div>
            )}

            <div className="space-y-4 border-t border-gray-200 pt-6 mt-6">
              <h4 className="text-md font-semibold text-gray-900 flex items-center gap-2">
                <Shield size={20} />
                Protection Anti-Robots (Cloudflare Turnstile)
              </h4>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                  <div className="text-sm text-blue-900">
                    <p className="font-medium mb-1">Cloudflare Turnstile</p>
                    <p className="mb-2">Protégez votre formulaire d'inscription contre les robots et le spam avec Cloudflare Turnstile (alternative moderne à reCAPTCHA).</p>
                    <p className="mb-2"><strong>Pour obtenir vos clés :</strong></p>
                    <ol className="list-decimal list-inside space-y-1 ml-2">
                      <li>Connectez-vous à <a href="https://dash.cloudflare.com/" target="_blank" rel="noopener noreferrer" className="text-blue-700 hover:underline">Cloudflare Dashboard</a></li>
                      <li>Allez dans <strong>Turnstile</strong></li>
                      <li>Créez un nouveau site widget</li>
                      <li>Copiez la <strong>Site Key</strong> (publique) et la <strong>Secret Key</strong> (privée)</li>
                    </ol>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <input
                  type="checkbox"
                  id="turnstile_enabled"
                  checked={newsletterSettings.turnstile_enabled}
                  onChange={(e) => setNewsletterSettings({ ...newsletterSettings, turnstile_enabled: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="turnstile_enabled" className="text-sm font-medium text-gray-700">
                  Activer la protection anti-robots
                </label>
              </div>

              {newsletterSettings.turnstile_enabled && (
                <div className="space-y-4 pl-7">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Key className="inline mr-2" size={16} />
                      Site Key (Clé Publique) *
                    </label>
                    <input
                      type="text"
                      value={newsletterSettings.turnstile_site_key}
                      onChange={(e) => setNewsletterSettings({ ...newsletterSettings, turnstile_site_key: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="0x4AAA..."
                    />
                    <p className="mt-1 text-sm text-gray-500">
                      Clé publique affichée côté client
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      <Key className="inline mr-2" size={16} />
                      Secret Key (Clé Secrète) *
                    </label>
                    <div className="relative">
                      <input
                        type={showPasswords['turnstile_secret_key'] ? 'text' : 'password'}
                        value={newsletterSettings.turnstile_secret_key}
                        onChange={(e) => setNewsletterSettings({ ...newsletterSettings, turnstile_secret_key: e.target.value })}
                        className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        placeholder="0x4AAA..."
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasswords({ ...showPasswords, turnstile_secret_key: !showPasswords['turnstile_secret_key'] })}
                        className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                      >
                        {showPasswords['turnstile_secret_key'] ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                    <p className="mt-1 text-sm text-gray-500">
                      Clé secrète utilisée pour la vérification côté serveur
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-200">
              <button
                onClick={saveNewsletterSettings}
                disabled={saving ||
                  (newsletterSettings.newsletter_provider === 'mailchimp' && (!newsletterSettings.mailchimp_api_key || !newsletterSettings.mailchimp_server_prefix || !newsletterSettings.mailchimp_list_id)) ||
                  (newsletterSettings.turnstile_enabled && (!newsletterSettings.turnstile_site_key || !newsletterSettings.turnstile_secret_key))}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'ipapi' && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-6 flex items-center gap-2">
            <Globe size={24} />
            Configuration ipapi (Géolocalisation)
          </h3>

          <div className="space-y-6">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
              <div className="flex items-start gap-3">
                <Info className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-blue-900">
                  <p className="font-medium mb-2">À propos de ipapi</p>
                  <p className="mb-2">ipapi permet de détecter automatiquement la localisation et la devise des visiteurs en fonction de leur adresse IP.</p>
                  <ul className="list-disc list-inside space-y-1 ml-2">
                    <li><strong>Plan gratuit :</strong> 1 000 requêtes/mois sans clé API</li>
                    <li><strong>Plans payants :</strong> Plus de requêtes et fonctionnalités avancées</li>
                    <li>Obtenez votre clé API sur <a href="https://ipapi.co/" target="_blank" rel="noopener noreferrer" className="text-blue-700 underline hover:text-blue-800">ipapi.co</a></li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
              <div>
                <label className="text-sm font-medium text-gray-900">
                  Activer ipapi
                </label>
                <p className="text-sm text-gray-500 mt-1">
                  Active la détection automatique de la devise et de la localisation des visiteurs
                </p>
              </div>
              <label className="relative inline-flex items-center cursor-pointer">
                <input
                  type="checkbox"
                  checked={ipapiSettings.ipapi_enabled}
                  onChange={(e) => setIpapiSettings({ ...ipapiSettings, ipapi_enabled: e.target.checked })}
                  className="sr-only peer"
                />
                <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
              </label>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Plan ipapi
              </label>
              <select
                value={ipapiSettings.ipapi_plan}
                onChange={(e) => setIpapiSettings({
                  ...ipapiSettings,
                  ipapi_plan: e.target.value as 'free' | 'basic' | 'standard_60k' | 'standard' | 'business' | 'business_plus'
                })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="free">Gratuit (1 000 req/mois)</option>
                <option value="basic">Basic (30 000 req/mois)</option>
                <option value="standard_60k">Standard 60K (60 000 req/mois)</option>
                <option value="standard">Standard (100 000 req/mois)</option>
                <option value="business">Business (500 000 req/mois)</option>
                <option value="business_plus">Business Plus (2 000 000 req/mois)</option>
              </select>
              <p className="mt-2 text-sm text-gray-600">
                Le plan gratuit ne nécessite pas de clé API
              </p>
            </div>

            {ipapiSettings.ipapi_plan !== 'free' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  <Key className="inline mr-2" size={16} />
                  Clé API ipapi
                </label>
                <div className="relative">
                  <input
                    type={showPasswords['ipapi_api_key'] ? 'text' : 'password'}
                    value={ipapiSettings.ipapi_api_key}
                    onChange={(e) => setIpapiSettings({ ...ipapiSettings, ipapi_api_key: e.target.value })}
                    className="w-full px-4 py-2 pr-10 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Votre clé API ipapi"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPasswords({ ...showPasswords, ipapi_api_key: !showPasswords['ipapi_api_key'] })}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showPasswords['ipapi_api_key'] ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="mt-2 text-sm text-gray-500">
                  Disponible dans votre dashboard ipapi après souscription
                </p>
              </div>
            )}

            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="text-sm text-green-900">
                  <p className="font-medium mb-1">Fonctionnalités activées</p>
                  <ul className="list-disc list-inside space-y-1">
                    <li>Détection automatique du pays du visiteur</li>
                    <li>Affichage des prix dans la devise locale</li>
                    <li>Personnalisation du contenu selon la localisation</li>
                    <li>Amélioration de l'expérience utilisateur</li>
                  </ul>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4 border-t border-gray-200">
              <button
                onClick={saveIpapiSettings}
                disabled={saving || (ipapiSettings.ipapi_plan !== 'free' && ipapiSettings.ipapi_enabled && !ipapiSettings.ipapi_api_key)}
                className="flex items-center gap-2 bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
              >
                <Save size={20} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'currency-api' && (
        <CurrencyAPISettingsManager />
      )}
    </div>
  );
}
