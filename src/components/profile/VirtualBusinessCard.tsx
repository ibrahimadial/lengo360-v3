import React, { useState, useEffect } from 'react';
import { CreditCard, Download, Share2, Smartphone, Settings, QrCode, Apple, Chrome, Plus, Eye, Save, Palette, Sparkles, Mail, Globe, MapPin, Link2, Copy, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface BusinessCard {
  id: string;
  card_title: string;
  card_design: {
    primaryColor: string;
    secondaryColor: string;
    textColor: string;
    backgroundPattern?: 'solid' | 'gradient' | 'dots';
    borderRadius?: 'none' | 'small' | 'medium' | 'large';
    fontStyle?: 'modern' | 'classic' | 'elegant';
  };
  include_photo: boolean;
  include_logo: boolean;
  include_phone: boolean;
  include_email: boolean;
  include_facebook: boolean;
  include_linkedin: boolean;
  include_whatsapp: boolean;
  include_website: boolean;
  include_address: boolean;
  custom_message: string;
  apple_wallet_url: string;
  google_wallet_url: string;
  is_active: boolean;
  download_count: number;
}

interface Profile {
  first_name: string;
  last_name: string;
  phone: string;
  facebook_url: string;
  linkedin_url: string;
  whatsapp_number: string;
  avatar_url: string;
  employee_id?: string;
}

interface Company {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  city: string;
  country: string;
  logo_url: string;
}

export default function VirtualBusinessCard() {
  const { user, currentCompany } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [jobTitle, setJobTitle] = useState<string>('');
  const [showPreview, setShowPreview] = useState(true);
  const [showDesignPanel, setShowDesignPanel] = useState(false);
  const [showTemplates, setShowTemplates] = useState(false);
  const [showAllTemplates, setShowAllTemplates] = useState(false);
  const [templates, setTemplates] = useState<any[]>([]);
  const [walletSettings, setWalletSettings] = useState<any>(null);
  const [publicUrl, setPublicUrl] = useState<string>('');
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (user && currentCompany) {
      loadData();
    } else if (user) {
      setLoading(false);
    }
  }, [user, currentCompany]);

  const loadData = async () => {
    try {
      setLoading(true);

      const [cardRes, profileRes, companyRes, walletRes, templatesRes] = await Promise.all([
        supabase
          .from('virtual_business_cards')
          .select('*')
          .eq('user_id', user!.id)
          .eq('company_id', currentCompany!)
          .maybeSingle(),
        supabase
          .from('profiles')
          .select('first_name, last_name, phone, facebook_url, linkedin_url, whatsapp_number, avatar_url, employee_id')
          .eq('id', user!.id)
          .maybeSingle(),
        supabase
          .from('companies')
          .select('name, email, phone, website, address, country, logo_url, slogan, description')
          .eq('id', currentCompany!)
          .maybeSingle(),
        supabase
          .from('wallet_settings')
          .select('*')
          .maybeSingle(),
        supabase
          .from('card_design_templates')
          .select('*')
          .eq('is_active', true)
          .order('display_order'),
      ]);

      if (templatesRes.data) {
        setTemplates(templatesRes.data);
      }

      if (cardRes.data) {
        setCard(cardRes.data as BusinessCard);
        const baseUrl = window.location.origin;
        setPublicUrl(`${baseUrl}/card/${cardRes.data.id}`);
      } else {
        setCard({
          id: '',
          card_title: '',
          card_design: {
            primaryColor: '#1a56db',
            secondaryColor: '#ffffff',
            textColor: '#ffffff',
            backgroundPattern: 'gradient',
            borderRadius: 'medium',
            fontStyle: 'modern',
          },
          include_photo: true,
          include_logo: true,
          include_phone: true,
          include_email: true,
          include_facebook: true,
          include_linkedin: true,
          include_whatsapp: true,
          include_website: true,
          include_address: true,
          custom_message: '',
          apple_wallet_url: '',
          google_wallet_url: '',
          is_active: true,
          download_count: 0,
        } as BusinessCard);
      }

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);

        // Récupérer le poste de l'employé
        if (profileRes.data.employee_id) {
          const { data: employeeData } = await supabase
            .from('employees')
            .select('position')
            .eq('id', profileRes.data.employee_id)
            .maybeSingle();

          if (employeeData?.position) {
            setJobTitle(employeeData.position);
          }
        }
      }

      if (companyRes.data) {
        setCompany(companyRes.data as Company);
      }

      if (walletRes.data) {
        setWalletSettings(walletRes.data);
      }

    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSaveCard = async () => {
    if (!card || !user || !currentCompany || currentCompany.trim() === '') {
      alert('Vous devez être associé à une entreprise pour créer une carte de visite.');
      return;
    }

    try {
      setSaving(true);

      if (card.id) {
        const { error } = await supabase
          .from('virtual_business_cards')
          .update(card)
          .eq('id', card.id);

        if (error) throw error;
      } else {
        const { id, ...cardWithoutId } = card;
        const { data, error } = await supabase
          .from('virtual_business_cards')
          .insert({
            ...cardWithoutId,
            user_id: user.id,
            company_id: currentCompany,
          })
          .select()
          .single();

        if (error) throw error;
        if (data) {
          setCard(data as BusinessCard);
          const baseUrl = window.location.origin;
          setPublicUrl(`${baseUrl}/card/${data.id}`);
        }
      }

      alert('Carte de visite sauvegardée avec succès !');
    } catch (error: any) {
      alert('Erreur lors de la sauvegarde: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const generateAppleWalletPass = async () => {
    if (!card?.id) {
      alert('Veuillez d\'abord sauvegarder votre carte');
      return;
    }

    if (!walletSettings?.is_apple_enabled) {
      alert('Apple Wallet n\'est pas activé. Contactez l\'administrateur de la plateforme.');
      return;
    }

    try {
      setGenerating(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-apple-wallet-pass`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ cardId: card.id }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setCard({ ...card, apple_wallet_url: result.passUrl });
        alert('Pass Apple Wallet généré avec succès !');
      } else {
        throw new Error(result.error);
      }
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setGenerating(false);
    }
  };

  const generateGoogleWalletPass = async () => {
    if (!card?.id) {
      alert('Veuillez d\'abord sauvegarder votre carte');
      return;
    }

    if (!walletSettings?.is_google_enabled) {
      alert('Google Wallet n\'est pas activé. Contactez l\'administrateur de la plateforme.');
      return;
    }

    try {
      setGenerating(true);

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('No session');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-google-wallet-pass`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ cardId: card.id }),
        }
      );

      const result = await response.json();

      if (result.success) {
        setCard({ ...card, google_wallet_url: result.saveUrl });
        await loadData();
        alert('Pass Google Wallet généré avec succès ! Vous pouvez maintenant l\'ajouter à votre téléphone.');
      } else {
        throw new Error(result.error || 'Erreur lors de la génération du pass');
      }
    } catch (error: any) {
      let errorMessage = 'Erreur lors de la génération du pass Google Wallet.\n\n';

      if (error.message.includes('Service Account JSON')) {
        errorMessage += 'Les credentials Google Wallet ne sont pas configurés correctement. Contactez l\'administrateur de la plateforme pour configurer le Service Account JSON dans les paramètres Wallet.';
      } else if (error.message.includes('Invalid Google service account')) {
        errorMessage += 'Le format du Service Account JSON est invalide. L\'administrateur doit vérifier la configuration dans les paramètres Wallet.';
      } else {
        errorMessage += error.message;
      }

      alert(errorMessage);
    } finally {
      setGenerating(false);
    }
  };

  const generateVCard = () => {
    if (!profile || !company) return '';

    return `BEGIN:VCARD
VERSION:3.0
FN:${profile.first_name} ${profile.last_name}
ORG:${company.name}
TITLE:${card?.card_title || ''}
TEL:${profile.phone || ''}
EMAIL:${user?.email || ''}
URL:${company.website || ''}
ADR:;;${company.address};;;${company.country}
END:VCARD`;
  };

  const downloadVCard = () => {
    const vcard = generateVCard();
    const blob = new Blob([vcard], { type: 'text/vcard' });
    const url = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${profile?.first_name}_${profile?.last_name}.vcf`;
    link.click();
    window.URL.revokeObjectURL(url);
  };

  const copyToClipboard = async () => {
    if (!publicUrl) return;

    try {
      await navigator.clipboard.writeText(publicUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!currentCompany) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6">
        <p className="text-yellow-800">
          Vous devez être associé à une entreprise pour créer une carte de visite virtuelle.
        </p>
      </div>
    );
  }

  if (!card) return null;

  return (
    <div className="space-y-6">
      {/* 3 blocs horizontaux */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Bloc 1: Ma Carte de Visite Virtuelle */}
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-fit">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                <CreditCard className="w-5 h-5 text-blue-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Ma Carte</h3>
                <p className="text-xs text-gray-600">Carte de visite virtuelle</p>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Titre / Poste
            </label>
            <input
              type="text"
              value={card?.card_title || ''}
              onChange={(e) => {
                if (card) {
                  setCard({ ...card, card_title: e.target.value });
                }
              }}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Ex: CEO, Manager..."
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-gray-700 mb-1">
              Message
            </label>
            <textarea
              value={card?.custom_message || ''}
              onChange={(e) => {
                if (card) {
                  setCard({ ...card, custom_message: e.target.value });
                }
              }}
              rows={2}
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Message..."
            />
          </div>

          <button
            onClick={() => setShowPreview(!showPreview)}
            className="w-full flex items-center justify-center space-x-2 px-4 py-2 text-sm bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Eye className="w-4 h-4" />
            <span>{showPreview ? 'Masquer aperçu' : 'Voir aperçu'}</span>
          </button>
        </div>

        {/* Aperçu de la carte */}
        {showPreview && (
          <div className="border-t border-gray-200 p-4 bg-gray-50">
            <div className="max-w-sm mx-auto">
              <div
                className={`shadow-lg overflow-hidden ${
                  card?.card_design?.borderRadius === 'none' ? '' :
                  card?.card_design?.borderRadius === 'small' ? 'rounded-lg' :
                  card?.card_design?.borderRadius === 'large' ? 'rounded-3xl' :
                  'rounded-2xl'
                }`}
                style={{
                  background: card?.card_design?.backgroundPattern === 'gradient'
                    ? `linear-gradient(135deg, ${card.card_design.primaryColor || '#1a56db'} 0%, ${card.card_design.secondaryColor || '#ffffff'} 100%)`
                    : card?.card_design?.backgroundPattern === 'dots'
                    ? `${card?.card_design.primaryColor || '#1a56db'} radial-gradient(circle, ${card?.card_design.secondaryColor || '#ffffff'} 1px, transparent 1px)`
                    : card?.card_design?.primaryColor || '#1a56db',
                  backgroundSize: card?.card_design?.backgroundPattern === 'dots' ? '20px 20px' : 'cover',
                }}
              >
                <div className="p-6 space-y-4">
                  {company?.logo_url && (
                    <img src={company.logo_url} alt="Logo" className="h-12 object-contain" />
                  )}

                  <div className="text-center space-y-2">
                    {profile?.avatar_url && (
                      <img
                        src={profile.avatar_url}
                        alt="Profile"
                        className="w-24 h-24 rounded-full mx-auto border-4 border-white shadow-lg object-cover"
                      />
                    )}
                    <h4
                      className="text-2xl font-bold"
                      style={{
                        color: card?.card_design?.textColor || '#ffffff',
                        fontFamily: card?.card_design?.fontStyle === 'elegant' ? 'serif' :
                                   card?.card_design?.fontStyle === 'classic' ? 'Georgia, serif' :
                                   'system-ui, sans-serif',
                      }}
                    >
                      {profile?.first_name || 'Prénom'} {profile?.last_name || 'Nom'}
                    </h4>
                    {(jobTitle || card?.card_title) && (
                      <p className="opacity-90" style={{ color: card?.card_design?.textColor || '#ffffff' }}>
                        {jobTitle || card?.card_title}
                      </p>
                    )}
                    <p className="opacity-80 text-sm" style={{ color: card?.card_design?.textColor || '#ffffff' }}>
                      {company?.name || 'Nom de l\'entreprise'}
                    </p>
                  </div>

                  <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4 space-y-2 text-sm">
                    {(profile?.phone || company?.phone) && (
                      <div className="flex items-center space-x-2" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                        <Smartphone className="w-4 h-4" />
                        <span>{profile?.phone || company?.phone}</span>
                      </div>
                    )}
                    {user?.email && (
                      <div className="flex items-center space-x-2" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                        <Mail className="w-4 h-4" />
                        <span className="break-all">{user.email}</span>
                      </div>
                    )}
                    {company?.website && (
                      <div className="flex items-center space-x-2" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                        <Globe className="w-4 h-4" />
                        <span className="break-all">{company.website}</span>
                      </div>
                    )}
                    {company?.address && (
                      <div className="flex items-center space-x-2" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                        <MapPin className="w-4 h-4" />
                        <span className="text-sm">
                          {company.address}{company.country && `, ${company.country}`}
                        </span>
                      </div>
                    )}
                  </div>

                  {card?.custom_message && (
                    <div className="bg-white/10 backdrop-blur-sm rounded-lg p-3">
                      <p className="text-sm italic" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                        {card.custom_message}
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Bloc 2: Templates */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-fit">
        <div className="p-4 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-purple-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Templates</h3>
              <p className="text-xs text-gray-600">Designs prédéfinis</p>
            </div>
          </div>
        </div>

        <div className="p-4 space-y-3">
          {templates.slice(0, 3).map((template) => (
            <button
              key={template.id}
              onClick={() => {
                if (card) {
                  setCard({
                    ...card,
                    card_design: {
                      ...card.card_design,
                      ...template.design_config,
                    },
                  });
                }
              }}
              className="w-full group relative p-3 bg-white border-2 border-gray-200 rounded-lg hover:border-purple-500 transition-all text-left"
            >
              <div
                className="w-full h-16 rounded-lg mb-2"
                style={{
                  background: template.design_config.backgroundPattern === 'gradient'
                    ? `linear-gradient(135deg, ${template.design_config.primaryColor} 0%, ${template.design_config.secondaryColor} 100%)`
                    : template.design_config.primaryColor,
                }}
              />
              <h4 className="text-sm font-semibold text-gray-900 group-hover:text-purple-600">
                {template.name}
              </h4>
              <p className="text-xs text-gray-600 mt-1">
                {template.description}
              </p>
            </button>
          ))}

          {templates.length > 3 && (
            <button
              onClick={() => setShowAllTemplates(true)}
              className="w-full py-2.5 px-4 bg-purple-50 text-purple-700 rounded-lg hover:bg-purple-100 transition-colors font-medium text-sm flex items-center justify-center space-x-2"
            >
              <Sparkles className="w-4 h-4" />
              <span>Voir plus de templates ({templates.length - 3})</span>
            </button>
          )}
        </div>
      </div>

      {/* Bloc 3: Personnaliser */}
      {card && (
        <div className="bg-white rounded-lg shadow-sm border border-gray-200 h-fit">
          <div className="p-4 border-b border-gray-200">
            <div className="flex items-center space-x-3">
              <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                <Palette className="w-5 h-5 text-green-600" />
              </div>
              <div>
                <h3 className="text-lg font-semibold text-gray-900">Personnaliser</h3>
                <p className="text-xs text-gray-600">Couleurs et style</p>
              </div>
            </div>
          </div>

          <div className="p-4 space-y-3">
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Couleur principale
              </label>
              <input
                type="color"
                value={card.card_design?.primaryColor || '#1a56db'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, primaryColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded cursor-pointer border border-gray-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Couleur secondaire
              </label>
              <input
                type="color"
                value={card.card_design?.secondaryColor || '#ffffff'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, secondaryColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded cursor-pointer border border-gray-300"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Couleur du texte
              </label>
              <input
                type="color"
                value={card.card_design?.textColor || '#ffffff'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, textColor: e.target.value },
                  })
                }
                className="w-full h-10 rounded cursor-pointer border border-gray-300"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Motif de fond
              </label>
              <select
                value={card.card_design?.backgroundPattern || 'gradient'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, backgroundPattern: e.target.value as any },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="solid">Uni</option>
                <option value="gradient">Dégradé</option>
                <option value="dots">Points</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Bordures
              </label>
              <select
                value={card.card_design?.borderRadius || 'medium'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, borderRadius: e.target.value as any },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="none">Carrées</option>
                <option value="small">Légères</option>
                <option value="medium">Moyennes</option>
                <option value="large">Arrondies</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-gray-700 mb-1">
                Style de police
              </label>
              <select
                value={card.card_design?.fontStyle || 'modern'}
                onChange={(e) =>
                  setCard({
                    ...card,
                    card_design: { ...card.card_design, fontStyle: e.target.value as any },
                  })
                }
                className="w-full px-3 py-2 text-sm border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="modern">Moderne</option>
                <option value="classic">Classique</option>
                <option value="elegant">Élégant</option>
              </select>
            </div>
          </div>
        </div>
      )}
      </div>

      {/* Section Options et Actions */}
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Informations à inclure
            </label>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {[
                { key: 'include_photo', label: 'Photo de profil' },
                { key: 'include_logo', label: 'Logo entreprise' },
                { key: 'include_phone', label: 'Téléphone' },
                { key: 'include_email', label: 'Email' },
                { key: 'include_facebook', label: 'Facebook' },
                { key: 'include_linkedin', label: 'LinkedIn' },
                { key: 'include_whatsapp', label: 'WhatsApp' },
                { key: 'include_website', label: 'Site web' },
                { key: 'include_address', label: 'Adresse' },
              ].map((field) => (
                <label key={field.key} className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={card ? (card[field.key as keyof BusinessCard] as boolean) : false}
                    onChange={(e) => {
                      if (card) {
                        setCard({ ...card, [field.key]: e.target.checked });
                      }
                    }}
                    className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm text-gray-700">{field.label}</span>
                </label>
              ))}
            </div>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              onClick={handleSaveCard}
              disabled={saving}
              className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Save className="w-5 h-5" />
              <span>{saving ? 'Sauvegarde...' : 'Sauvegarder'}</span>
            </button>

            {card?.id && (
              <>
                <button
                  onClick={downloadVCard}
                  className="flex items-center space-x-2 px-6 py-3 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                >
                  <Download className="w-5 h-5" />
                  <span>Télécharger vCard</span>
                </button>

              </>
            )}
          </div>

          {card?.id && publicUrl && (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              {/* Carte Partager */}
              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-3 flex items-center space-x-2">
                  <Share2 className="w-5 h-5" />
                  <span>Partager votre carte</span>
                </h4>
                <div className="space-y-3">
                  <div>
                    <p className="text-green-800 font-medium mb-2 text-sm">Lien de partage:</p>
                    <div className="flex items-center space-x-2">
                      <input
                        type="text"
                        value={publicUrl}
                        readOnly
                        className="flex-1 px-3 py-2 text-sm bg-white border border-gray-300 rounded-lg"
                      />
                      <button
                        onClick={copyToClipboard}
                        className="flex items-center space-x-1 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                      >
                        {copied ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Copy className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>
                  <div className="flex items-center space-x-2">
                    <a
                      href={publicUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center space-x-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
                    >
                      <Eye className="w-4 h-4" />
                      <span>Voir</span>
                    </a>
                    <a
                      href={`https://api.qrserver.com/v1/create-qr-code/?size=300x300&data=${encodeURIComponent(publicUrl)}`}
                      download={`qr-code-${profile?.first_name}-${profile?.last_name}.png`}
                      className="flex items-center space-x-2 px-3 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors text-sm"
                    >
                      <QrCode className="w-4 h-4" />
                      <span>QR Code</span>
                    </a>
                  </div>
                </div>
              </div>

              {/* Carte Apple Wallet */}
              {walletSettings?.is_apple_enabled && (
                <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                  <h4 className="font-medium text-gray-900 mb-3 flex items-center space-x-2">
                    <Apple className="w-5 h-5" />
                    <span>Apple Wallet</span>
                  </h4>
                  <div className="space-y-3">
                    <p className="text-sm text-gray-600">
                      Ajoutez votre carte de visite directement à Apple Wallet pour un accès facile depuis votre iPhone.
                    </p>
                    {card?.apple_wallet_url ? (
                      <>
                        <a
                          href={card.apple_wallet_url}
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors"
                        >
                          <Apple className="w-5 h-5" />
                          <span>Télécharger le Pass</span>
                        </a>
                        <div className="bg-white rounded-lg p-3 border border-gray-300">
                          <p className="text-xs text-gray-700 font-medium mb-2">Lien Apple Wallet:</p>
                          <div className="flex items-center space-x-2">
                            <input
                              type="text"
                              value={card.apple_wallet_url}
                              readOnly
                              className="flex-1 px-2 py-1 text-xs bg-gray-50 border border-gray-300 rounded"
                            />
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(card.apple_wallet_url);
                                alert('Lien copié !');
                              }}
                              className="flex items-center px-2 py-1 bg-black text-white rounded hover:bg-gray-800 transition-colors"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <button
                        onClick={generateAppleWalletPass}
                        disabled={generating}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-black text-white rounded-lg hover:bg-gray-800 transition-colors disabled:opacity-50"
                      >
                        <Apple className="w-5 h-5" />
                        <span>{generating ? 'Génération...' : 'Générer le Pass Apple Wallet'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}

              {/* Carte Google Wallet */}
              {walletSettings?.is_google_enabled && (
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <h4 className="font-medium text-blue-900 mb-3 flex items-center space-x-2">
                    <Chrome className="w-5 h-5" />
                    <span>Google Wallet</span>
                  </h4>
                  <div className="space-y-3">
                    <p className="text-sm text-blue-700">
                      Ajoutez votre carte de visite à Google Wallet pour un accès rapide depuis votre appareil Android.
                    </p>
                    {card?.google_wallet_url ? (
                      <>
                        <a
                          href={card.google_wallet_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                        >
                          <Chrome className="w-5 h-5" />
                          <span>Ouvrir dans Google Wallet</span>
                        </a>
                        <div className="bg-white rounded-lg p-3 border border-blue-300">
                          <p className="text-xs text-blue-800 font-medium mb-2">Lien Google Wallet:</p>
                          <div className="flex items-center space-x-2">
                            <input
                              type="text"
                              value={card.google_wallet_url}
                              readOnly
                              className="flex-1 px-2 py-1 text-xs bg-gray-50 border border-gray-300 rounded"
                            />
                            <button
                              onClick={() => {
                                navigator.clipboard.writeText(card.google_wallet_url);
                                alert('Lien copié !');
                              }}
                              className="flex items-center px-2 py-1 bg-blue-600 text-white rounded hover:bg-blue-700 transition-colors"
                            >
                              <Copy className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </>
                    ) : (
                      <button
                        onClick={generateGoogleWalletPass}
                        disabled={generating}
                        className="w-full flex items-center justify-center space-x-2 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                      >
                        <Chrome className="w-5 h-5" />
                        <span>{generating ? 'Génération...' : 'Générer le lien Google Wallet'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {card?.download_count && card.download_count > 0 && (
            <div className="text-sm text-gray-600">
              <Download className="w-4 h-4 inline mr-1" />
              Téléchargée {card.download_count} fois
            </div>
          )}
        </div>
      </div>

      {(!walletSettings?.is_apple_enabled && !walletSettings?.is_google_enabled) && (
        <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
          <p className="text-yellow-800">
            <strong>Note:</strong> Les fonctionnalités Apple Wallet et Google Wallet ne sont pas encore activées.
            Contactez l'administrateur de la plateforme pour activer ces services.
          </p>
        </div>
      )}

      {/* Modal: Tous les templates */}
      {showAllTemplates && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div className="flex items-center space-x-3">
                <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                  <Sparkles className="w-5 h-5 text-purple-600" />
                </div>
                <div>
                  <h3 className="text-xl font-bold text-gray-900">Tous les templates</h3>
                  <p className="text-sm text-gray-600">{templates.length} designs disponibles</p>
                </div>
              </div>
              <button
                onClick={() => setShowAllTemplates(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <span className="text-2xl text-gray-500">&times;</span>
              </button>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {templates.map((template) => (
                  <button
                    key={template.id}
                    onClick={() => {
                      if (card) {
                        setCard({
                          ...card,
                          card_design: {
                            ...card.card_design,
                            ...template.design_config,
                          },
                        });
                        setShowAllTemplates(false);
                      }
                    }}
                    className="group relative p-4 bg-white border-2 border-gray-200 rounded-lg hover:border-purple-500 hover:shadow-lg transition-all text-left"
                  >
                    <div
                      className="w-full h-24 rounded-lg mb-3"
                      style={{
                        background: template.design_config.backgroundPattern === 'gradient'
                          ? `linear-gradient(135deg, ${template.design_config.primaryColor} 0%, ${template.design_config.secondaryColor} 100%)`
                          : template.design_config.primaryColor,
                      }}
                    />
                    <h4 className="text-sm font-semibold text-gray-900 group-hover:text-purple-600 mb-1">
                      {template.name}
                    </h4>
                    <p className="text-xs text-gray-600 line-clamp-2">
                      {template.description}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200">
              <button
                onClick={() => setShowAllTemplates(false)}
                className="w-full py-3 px-4 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
