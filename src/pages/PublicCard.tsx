import React, { useEffect, useState } from 'react';
import { Download, Mail, Globe, MapPin, Smartphone, Facebook, Linkedin, MessageCircle, Building2 } from 'lucide-react';
import { supabase } from '../lib/supabase';

interface BusinessCard {
  id: string;
  user_id: string;
  company_id: string;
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
  is_active: boolean;
}

interface Profile {
  first_name: string;
  last_name: string;
  phone: string;
  facebook_url: string;
  linkedin_url: string;
  whatsapp_number: string;
  avatar_url: string;
}

interface Company {
  name: string;
  email: string;
  phone: string;
  website: string;
  address: string;
  country: string;
  logo_url: string;
  slogan: string;
  description: string;
}

export default function PublicCard() {
  const cardId = window.location.pathname.split('/card/')[1];
  const [loading, setLoading] = useState(true);
  const [card, setCard] = useState<BusinessCard | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [userEmail, setUserEmail] = useState<string>('');
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (cardId) {
      loadCard();
    }
  }, []);

  const loadCard = async () => {
    try {
      setLoading(true);

      const { data: cardData, error: cardError } = await supabase
        .from('virtual_business_cards')
        .select('*')
        .eq('id', cardId)
        .eq('is_active', true)
        .maybeSingle();

      if (cardError || !cardData) {
        setNotFound(true);
        setLoading(false);
        return;
      }

      setCard(cardData as BusinessCard);

      const [profileRes, companyRes] = await Promise.all([
        supabase
          .from('profiles')
          .select('first_name, last_name, phone, facebook_url, linkedin_url, whatsapp_number, avatar_url')
          .eq('id', cardData.user_id)
          .maybeSingle(),
        supabase
          .from('companies')
          .select('name, email, phone, website, address, country, logo_url, slogan, description')
          .eq('id', cardData.company_id)
          .maybeSingle(),
      ]);

      if (profileRes.data) {
        setProfile(profileRes.data as Profile);
      }

      if (companyRes.data) {
        setCompany(companyRes.data as Company);
      }

      const { data: authUser } = await supabase
        .from('profiles')
        .select('id')
        .eq('id', cardData.user_id)
        .maybeSingle();

      if (authUser) {
        setUserEmail(companyRes.data?.email || '');
      }

      await supabase
        .from('virtual_business_cards')
        .update({ download_count: (cardData.download_count || 0) + 1 })
        .eq('id', cardId);

    } catch (error) {
      setNotFound(true);
    } finally {
      setLoading(false);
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
EMAIL:${userEmail || company.email || ''}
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

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (notFound || !card) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-xl p-8 max-w-md text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <Building2 className="w-8 h-8 text-red-600" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Carte non trouvée</h1>
          <p className="text-gray-600">
            Cette carte de visite n'existe pas ou n'est plus active.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-gray-100 py-12 px-4">
      <div className="max-w-2xl mx-auto space-y-6">
        <div className="text-center mb-8">
          <h1 className="text-3xl font-bold text-gray-900 mb-2">Carte de Visite</h1>
          <p className="text-gray-600">Scannez ou enregistrez mes coordonnées</p>
        </div>

        <div className="max-w-md mx-auto">
          <div
            className={`shadow-2xl overflow-hidden ${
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
            <div className="p-8 space-y-6">
              {card.include_logo && company?.logo_url && (
                <div className="flex justify-center">
                  <img src={company.logo_url} alt="Logo" className="h-16 object-contain" />
                </div>
              )}

              <div className="text-center space-y-3">
                {card.include_photo && profile?.avatar_url && (
                  <img
                    src={profile.avatar_url}
                    alt="Profile"
                    className="w-32 h-32 rounded-full mx-auto border-4 border-white shadow-xl object-cover"
                  />
                )}
                <h2
                  className="text-3xl font-bold"
                  style={{
                    color: card?.card_design?.textColor || '#ffffff',
                    fontFamily: card?.card_design?.fontStyle === 'elegant' ? 'serif' :
                               card?.card_design?.fontStyle === 'classic' ? 'Georgia, serif' :
                               'system-ui, sans-serif',
                  }}
                >
                  {profile?.first_name} {profile?.last_name}
                </h2>
                {card?.card_title && (
                  <p className="text-lg opacity-90" style={{ color: card?.card_design?.textColor || '#ffffff' }}>
                    {card.card_title}
                  </p>
                )}
                <p className="text-lg opacity-80" style={{ color: card?.card_design?.textColor || '#ffffff' }}>
                  {company?.name}
                </p>
                {company?.slogan && (
                  <p className="text-sm italic opacity-75" style={{ color: card?.card_design?.textColor || '#ffffff' }}>
                    {company.slogan}
                  </p>
                )}
              </div>

              <div className="bg-white/15 backdrop-blur-sm rounded-xl p-5 space-y-3">
                {card.include_phone && profile?.phone && (
                  <a href={`tel:${profile.phone}`} className="flex items-center space-x-3 hover:opacity-80 transition-opacity" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                    <Smartphone className="w-5 h-5" />
                    <span>{profile.phone}</span>
                  </a>
                )}
                {card.include_email && (userEmail || company?.email) && (
                  <a href={`mailto:${userEmail || company?.email}`} className="flex items-center space-x-3 hover:opacity-80 transition-opacity" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                    <Mail className="w-5 h-5" />
                    <span className="break-all">{userEmail || company?.email}</span>
                  </a>
                )}
                {card.include_website && company?.website && (
                  <a href={company.website} target="_blank" rel="noopener noreferrer" className="flex items-center space-x-3 hover:opacity-80 transition-opacity" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                    <Globe className="w-5 h-5" />
                    <span className="break-all">{company.website}</span>
                  </a>
                )}
                {card.include_address && company?.address && (
                  <div className="flex items-center space-x-3" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                    <MapPin className="w-5 h-5 flex-shrink-0" />
                    <span>
                      {company.address}{company.country && `, ${company.country}`}
                    </span>
                  </div>
                )}
              </div>

              {card.include_facebook && profile?.facebook_url || card.include_linkedin && profile?.linkedin_url || card.include_whatsapp && profile?.whatsapp_number ? (
                <div className="flex justify-center space-x-4">
                  {card.include_facebook && profile?.facebook_url && (
                    <a href={profile.facebook_url} target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                      <Facebook className="w-6 h-6" style={{ color: card.card_design?.textColor || '#ffffff' }} />
                    </a>
                  )}
                  {card.include_linkedin && profile?.linkedin_url && (
                    <a href={profile.linkedin_url} target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                      <Linkedin className="w-6 h-6" style={{ color: card.card_design?.textColor || '#ffffff' }} />
                    </a>
                  )}
                  {card.include_whatsapp && profile?.whatsapp_number && (
                    <a href={`https://wa.me/${profile.whatsapp_number.replace(/\D/g, '')}`} target="_blank" rel="noopener noreferrer" className="w-12 h-12 bg-white/20 backdrop-blur-sm rounded-full flex items-center justify-center hover:bg-white/30 transition-colors">
                      <MessageCircle className="w-6 h-6" style={{ color: card.card_design?.textColor || '#ffffff' }} />
                    </a>
                  )}
                </div>
              ) : null}

              {card?.custom_message && (
                <div className="bg-white/15 backdrop-blur-sm rounded-xl p-4">
                  <p className="text-sm italic text-center" style={{ color: card.card_design?.textColor || '#ffffff' }}>
                    {card.custom_message}
                  </p>
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Enregistrer mes coordonnées</h3>
          <div className="space-y-3">
            <button
              onClick={downloadVCard}
              className="w-full flex items-center justify-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Download className="w-5 h-5" />
              <span>Télécharger la carte de contact (.vcf)</span>
            </button>
            <p className="text-xs text-gray-600 text-center">
              Compatible avec tous les smartphones et applications de contacts
            </p>
          </div>
        </div>

        {company?.description && (
          <div className="bg-white rounded-xl shadow-lg p-6 max-w-md mx-auto">
            <h3 className="text-lg font-semibold text-gray-900 mb-3">À propos</h3>
            <p className="text-gray-700 text-sm leading-relaxed">{company.description}</p>
          </div>
        )}
      </div>
    </div>
  );
}
