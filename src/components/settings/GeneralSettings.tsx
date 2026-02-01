import { useState, useEffect } from 'react';
import { Building2, Save, Upload, Globe, Calendar, Clock, MapPin, Phone, Mail, Settings, X, FileText, Image, Trash2, CreditCard, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import PaymentSettings from './PaymentSettings';
import EmailSettings from './EmailSettings';
import TimeTrackingSettings from './TimeTrackingSettings';
import AccountingSettings from './AccountingSettings';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { getCountryLabels, getFieldLabel, shouldShowField } from '../../utils/countryLabels';

interface CompanySettings {
  id?: string;
  company_id: string;
  company_name: string;
  legal_name: string;
  legal_entity_type: string;
  registration_number: string;
  tax_id: string;
  vat_number: string;
  address: string;
  city: string;
  postal_code: string;
  country: string;
  phone: string;
  email: string;
  website: string;
  logo_url: string;
  logo_path?: string;
  stamp_url: string;
  stamp_path?: string;
  currency: string;
  language: string;
  timezone: string;
  fiscal_year_start: string;
  date_format: string;
  time_format: string;
  sales_conditions: string;
  slogan: string;
  legal_info: string;
  capital_amount: number;
  capital_custom: boolean;
  bank_name?: string;
  bank_account_number?: string;
  bank_iban?: string;
  bank_swift?: string;
  invoice_prefix?: string;
  quote_prefix?: string;
  order_prefix?: string;
  invoice_footer?: string;
  quote_footer?: string;
  tax_rate?: number;
  show_nif_on_pdf?: boolean;
  show_vat_on_pdf?: boolean;
  show_website_on_pdf?: boolean;
}

interface ActiveCountry {
  name: string;
  currency: string;
}

// Mapping des villes par pays (avec support des noms français et anglais)
const CITIES_BY_COUNTRY: Record<string, string[]> = {
  'Morocco': [
    'Casablanca', 'Rabat', 'Fès', 'Marrakech', 'Tanger', 'Agadir', 'Meknès',
    'Oujda', 'Kenitra', 'Tétouan', 'Salé', 'Temara', 'Mohammedia', 'El Jadida',
    'Béni Mellal', 'Nador', 'Khouribga', 'Settat', 'Safi', 'Laâyoune',
    'Kénitra', 'Taza', 'Khémisset', 'Berkane', 'Inezgane', 'Larache'
  ],
  'Maroc': [
    'Casablanca', 'Rabat', 'Fès', 'Marrakech', 'Tanger', 'Agadir', 'Meknès',
    'Oujda', 'Kenitra', 'Tétouan', 'Salé', 'Temara', 'Mohammedia', 'El Jadida',
    'Béni Mellal', 'Nador', 'Khouribga', 'Settat', 'Safi', 'Laâyoune',
    'Kénitra', 'Taza', 'Khémisset', 'Berkane', 'Inezgane', 'Larache'
  ],
  'Guinea': [
    'Conakry', 'Kankan', 'Nzérékoré', 'Kindia', 'Labé', 'Mamou', 'Boké',
    'Faranah', 'Kissidougou', 'Guéckédou', 'Dubréka', 'Macenta', 'Siguiri',
    'Kamsar', 'Coyah', 'Forécariah', 'Fria', 'Pita', 'Dalaba'
  ],
  'Guinée': [
    'Conakry', 'Kankan', 'Nzérékoré', 'Kindia', 'Labé', 'Mamou', 'Boké',
    'Faranah', 'Kissidougou', 'Guéckédou', 'Dubréka', 'Macenta', 'Siguiri',
    'Kamsar', 'Coyah', 'Forécariah', 'Fria', 'Pita', 'Dalaba'
  ],
  'Ivory Coast': [
    'Abidjan', 'Bouaké', 'Daloa', 'San-Pédro', 'Yamoussoukro', 'Korhogo',
    'Man', 'Divo', 'Gagnoa', 'Abengourou', 'Anyama', 'Agboville', 'Grand-Bassam',
    'Dabou', 'Bondoukou', 'Séguéla', 'Odienné', 'Duékoué', 'Soubré'
  ],
  'Côte d\'Ivoire': [
    'Abidjan', 'Bouaké', 'Daloa', 'San-Pédro', 'Yamoussoukro', 'Korhogo',
    'Man', 'Divo', 'Gagnoa', 'Abengourou', 'Anyama', 'Agboville', 'Grand-Bassam',
    'Dabou', 'Bondoukou', 'Séguéla', 'Odienné', 'Duékoué', 'Soubré'
  ],
  'Senegal': [
    'Dakar', 'Thiès', 'Kaolack', 'Saint-Louis', 'Ziguinchor', 'Diourbel',
    'Louga', 'Tambacounda', 'Mbour', 'Rufisque', 'Kolda', 'Richard-Toll',
    'Fatick', 'Kaffrine', 'Kédougou', 'Matam', 'Sédhiou', 'Pikine', 'Guédiawaye'
  ],
  'Sénégal': [
    'Dakar', 'Thiès', 'Kaolack', 'Saint-Louis', 'Ziguinchor', 'Diourbel',
    'Louga', 'Tambacounda', 'Mbour', 'Rufisque', 'Kolda', 'Richard-Toll',
    'Fatick', 'Kaffrine', 'Kédougou', 'Matam', 'Sédhiou', 'Pikine', 'Guédiawaye'
  ]
};

export default function GeneralSettings() {
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [activeTab, setActiveTab] = useState<'company' | 'system' | 'documents' | 'payment' | 'email' | 'timetracking' | 'accounting'>('company');
  const [showCompanyModal, setShowCompanyModal] = useState(false);
  const [showRegionalModal, setShowRegionalModal] = useState(false);
  const [showFormatModal, setShowFormatModal] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingStamp, setUploadingStamp] = useState(false);
  const [activeCountries, setActiveCountries] = useState<ActiveCountry[]>([]);
  const [showCustomEntityType, setShowCustomEntityType] = useState(false);
  const [customEntityType, setCustomEntityType] = useState('');
  const [companyCountry, setCompanyCountry] = useState('');
  const { user } = useAuth();

  const [settings, setSettings] = useState<CompanySettings>({
    company_id: '',
    company_name: '',
    legal_name: '',
    legal_entity_type: '',
    registration_number: '',
    tax_id: '',
    vat_number: '',
    address: '',
    city: '',
    postal_code: '',
    country: 'Guinée',
    phone: '',
    email: '',
    website: '',
    logo_url: '',
    stamp_url: '',
    currency: 'GNF',
    language: 'fr',
    timezone: 'Africa/Conakry',
    fiscal_year_start: '01-01',
    date_format: 'DD/MM/YYYY',
    time_format: '24h',
    sales_conditions: '',
    slogan: '',
    legal_info: '',
    capital_amount: 0,
    capital_custom: false,
    show_nif_on_pdf: true,
    show_vat_on_pdf: true,
    show_website_on_pdf: true,
  });

  useEffect(() => {
    loadSettings();
    loadActiveCountries();
  }, [user]);

  const loadActiveCountries = async () => {
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('name, currency')
        .eq('is_active', true)
        .order('name');

      if (error) throw error;
      if (data) {
        setActiveCountries(data);
      }
    } catch (error) {
    }
  };

  // Obtenir les villes du pays sélectionné
  const getCitiesForCountry = (country: string): string[] => {
    return CITIES_BY_COUNTRY[country] || [];
  };

  const loadSettings = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      // Charger les données de la table companies
      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profile.company_id)
        .maybeSingle();

      // Charger les paramètres de la table company_settings
      const { data: companySettings } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', profile.company_id)
        .maybeSingle();

      // Fusionner les données des deux tables
      if (company) {
        const entityType = companySettings?.legal_entity_type || company.legal_form || '';
        const standardTypes = ['SARLU', 'SA', 'SARL', 'SNC', 'SCS', 'GIE', 'EI', 'SUARL', 'SASU'];

        // Vérifier si c'est un type personnalisé
        if (entityType && !standardTypes.includes(entityType) && entityType !== 'Autre') {
          setShowCustomEntityType(true);
          setCustomEntityType(entityType);
        }

        // Sauvegarder le pays de l'entreprise pour le préremplir dans le modal
        const companyCountryValue = company.country || 'Guinée';
        setCompanyCountry(companyCountryValue);

        setSettings({
          company_id: profile.company_id,
          company_name: company.name || '',
          legal_name: company.legal_form || '',
          legal_entity_type: entityType,
          registration_number: company.registration_number || company.rccm || '',
          tax_id: company.tax_id || company.nif_code || '',
          vat_number: company.vat_number || '',
          address: company.address || '',
          city: company.city || '',
          postal_code: company.postal_code || '',
          country: companyCountryValue,
          phone: company.phone || '',
          email: company.email || '',
          website: company.website || '',
          logo_url: company.logo_url || '',
          logo_path: companySettings?.logo_path || '',
          stamp_url: company.stamp_url || '',
          stamp_path: companySettings?.stamp_path || '',
          currency: company.currency || companySettings?.currency || 'GNF',
          language: companySettings?.language || 'fr',
          timezone: companySettings?.timezone || 'Africa/Conakry',
          fiscal_year_start: '01-01',
          date_format: companySettings?.date_format || 'DD/MM/YYYY',
          time_format: '24h',
          sales_conditions: companySettings?.sales_conditions || '',
          slogan: company.slogan || '',
          legal_info: company.legal_info || '',
          capital_amount: company.capital || 0,
          capital_custom: false,
          // Ajouter les champs de company_settings
          bank_name: companySettings?.bank_name || '',
          bank_account_number: companySettings?.bank_account_number || '',
          bank_iban: companySettings?.bank_iban || '',
          bank_swift: companySettings?.bank_swift || '',
          invoice_prefix: companySettings?.invoice_prefix || '',
          quote_prefix: companySettings?.quote_prefix || '',
          order_prefix: companySettings?.order_prefix || '',
          invoice_footer: companySettings?.invoice_footer || '',
          quote_footer: companySettings?.quote_footer || '',
          tax_rate: companySettings?.tax_rate || 0,
          show_nif_on_pdf: companySettings?.show_nif_on_pdf ?? true,
          show_vat_on_pdf: companySettings?.show_vat_on_pdf ?? true,
          show_website_on_pdf: companySettings?.show_website_on_pdf ?? true,
        } as any);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!companyId) return;

    setSaving(true);
    try {
      // Utiliser le type personnalisé si "Autre" est sélectionné
      const finalEntityType = showCustomEntityType ? customEntityType : settings.legal_entity_type;

      // Séparer les champs pour company_settings
      const companySettingsData = {
        company_id: companyId,
        logo_path: settings.logo_path,
        stamp_path: settings.stamp_path,
        bank_name: settings.bank_name,
        bank_account_number: settings.bank_account_number,
        bank_iban: settings.bank_iban,
        bank_swift: settings.bank_swift,
        invoice_prefix: settings.invoice_prefix,
        quote_prefix: settings.quote_prefix,
        order_prefix: settings.order_prefix,
        invoice_footer: settings.invoice_footer,
        quote_footer: settings.quote_footer,
        sales_conditions: settings.sales_conditions,
        capital: settings.capital_amount?.toString() || '',
        legal_entity_type: finalEntityType || '',
        tax_rate: settings.tax_rate,
        currency: settings.currency,
        date_format: settings.date_format,
        language: settings.language,
        timezone: settings.timezone,
        show_nif_on_pdf: settings.show_nif_on_pdf ?? true,
        show_vat_on_pdf: settings.show_vat_on_pdf ?? true,
        show_website_on_pdf: settings.show_website_on_pdf ?? true,
        updated_at: new Date().toISOString(),
      };

      const { error: settingsError } = await supabase
        .from('company_settings')
        .upsert(companySettingsData, {
          onConflict: 'company_id'
        });

      if (settingsError) throw settingsError;

      // Mettre à jour les champs de la table companies
      const { error: companyError } = await supabase
        .from('companies')
        .update({
          name: settings.company_name,
          email: settings.email,
          phone: settings.phone,
          address: settings.address,
          city: settings.city,
          postal_code: settings.postal_code,
          country: settings.country,
          currency: settings.currency,
          tax_id: settings.tax_id,
          registration_number: settings.registration_number,
          slogan: settings.slogan,
          legal_info: settings.legal_info,
          stamp_url: settings.stamp_url,
          capital: settings.capital_amount || 0,
          updated_at: new Date().toISOString(),
        })
        .eq('id', companyId);

      if (companyError) throw companyError;

      alert('Paramètres sauvegardés avec succès');
      window.location.reload();
    } catch (error) {
      alert('Erreur lors de la sauvegarde des paramètres');
    } finally {
      setSaving(false);
    }
  };

  const handleLogoUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !companyId) return;

    setUploadingLogo(true);
    try {
      if (settings.logo_path) {
        const { error: deleteError } = await supabase.storage
          .from('company-assets')
          .remove([settings.logo_path]);

        if (deleteError) {
        }
      }

      const timestamp = Date.now();
      const fileExt = file.name.split('.').pop();
      const fileName = `${companyId}/logo-${timestamp}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Erreur d'upload: ${uploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(fileName);

      const updatedSettings = { ...settings, logo_url: publicUrl, logo_path: fileName };
      setSettings(updatedSettings);

      const { error } = await supabase
        .from('company_settings')
        .upsert({
          company_id: companyId,
          logo_path: fileName,
          stamp_path: settings.stamp_path,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'company_id'
        });

      if (error) {
        throw new Error(`Erreur de base de données: ${error.message}`);
      }

      await supabase
        .from('companies')
        .update({
          logo_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', companyId);

      alert('Logo téléchargé avec succès');

      // Recharger les paramètres pour afficher l'image
      await loadSettings();
    } catch (error: any) {
      alert(error.message || 'Erreur lors du téléchargement du logo');
    } finally {
      setUploadingLogo(false);
    }
  };

  const handleStampUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file || !companyId) return;

    setUploadingStamp(true);
    try {
      if (settings.stamp_path) {
        const { error: deleteError } = await supabase.storage
          .from('company-assets')
          .remove([settings.stamp_path]);

        if (deleteError) {
        }
      }

      const timestamp = Date.now();
      const fileExt = file.name.split('.').pop();
      const fileName = `${companyId}/stamp-${timestamp}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(fileName, file, { upsert: true });

      if (uploadError) {
        throw new Error(`Erreur d'upload: ${uploadError.message}`);
      }

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(fileName);

      const updatedSettings = { ...settings, stamp_url: publicUrl, stamp_path: fileName };
      setSettings(updatedSettings);

      const { error } = await supabase
        .from('company_settings')
        .upsert({
          company_id: companyId,
          logo_path: settings.logo_path,
          stamp_path: fileName,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'company_id'
        });

      if (error) {
        throw new Error(`Erreur de base de données: ${error.message}`);
      }

      await supabase
        .from('companies')
        .update({
          stamp_url: publicUrl,
          updated_at: new Date().toISOString(),
        })
        .eq('id', companyId);

      alert('Cachet téléchargé avec succès');

      // Recharger les paramètres pour afficher l'image
      await loadSettings();
    } catch (error: any) {
      alert(error.message || 'Erreur lors du téléchargement du cachet');
    } finally {
      setUploadingStamp(false);
    }
  };

  const handleLogoDelete = async () => {
    if (!companyId || !confirm('Êtes-vous sûr de vouloir supprimer le logo ?')) return;

    try {
      if (settings.logo_path) {
        const { error: deleteError } = await supabase.storage
          .from('company-assets')
          .remove([settings.logo_path]);

        if (deleteError) {
        }
      }

      const updatedSettings = { ...settings, logo_url: '', logo_path: '' };
      setSettings(updatedSettings);

      const { error } = await supabase
        .from('company_settings')
        .upsert({
          ...updatedSettings,
          company_id: companyId,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'company_id'
        });

      if (error) {
        throw error;
      }

      await supabase
        .from('companies')
        .update({
          logo_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', companyId);

      alert('Logo supprimé avec succès');

      // Recharger les paramètres
      await loadSettings();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression du logo');
    }
  };

  const handleStampDelete = async () => {
    if (!companyId || !confirm('Êtes-vous sûr de vouloir supprimer le cachet ?')) return;

    try {
      if (settings.stamp_path) {
        const { error: deleteError } = await supabase.storage
          .from('company-assets')
          .remove([settings.stamp_path]);

        if (deleteError) {
        }
      }

      const updatedSettings = { ...settings, stamp_url: '', stamp_path: '' };
      setSettings(updatedSettings);

      const { error } = await supabase
        .from('company_settings')
        .upsert({
          ...updatedSettings,
          company_id: companyId,
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'company_id'
        });

      if (error) {
        throw error;
      }

      await supabase
        .from('companies')
        .update({
          stamp_url: null,
          updated_at: new Date().toISOString(),
        })
        .eq('id', companyId);

      alert('Cachet supprimé avec succès');

      // Recharger les paramètres
      await loadSettings();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression du cachet');
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
            <Building2 className="text-white" size={20} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Paramètres généraux</h2>
            <p className="text-sm text-gray-600">Configuration de votre entreprise</p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('company')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'company'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Building2 size={18} />
                Informations de l'entreprise
              </div>
            </button>
            <button
              onClick={() => setActiveTab('system')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'system'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Settings size={18} />
                Paramètres système
              </div>
            </button>
            <button
              onClick={() => setActiveTab('documents')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'documents'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Image size={18} />
                Documents visuels
              </div>
            </button>
            <button
              onClick={() => setActiveTab('payment')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'payment'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <CreditCard size={18} />
                Paiement
              </div>
            </button>
            <button
              onClick={() => setActiveTab('email')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'email'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Mail size={18} />
                Email
              </div>
            </button>
            <button
              onClick={() => setActiveTab('timetracking')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'timetracking'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <Clock size={18} />
                Pointage
              </div>
            </button>
            <button
              onClick={() => setActiveTab('accounting')}
              className={`px-6 py-4 text-sm font-medium border-b-2 transition-colors ${
                activeTab === 'accounting'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
              }`}
            >
              <div className="flex items-center gap-2">
                <BookOpen size={18} />
                Comptabilité
              </div>
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'company' && (
            <div className="space-y-6">
              <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-100 p-6">
                <div className="flex items-start justify-between mb-6">
                  <div className="flex items-center gap-3">
                    <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
                      <Building2 className="text-white" size={24} />
                    </div>
                    <div>
                      <h3 className="text-lg font-bold text-gray-900">Informations complètes</h3>
                      <p className="text-sm text-gray-600">Entreprise, coordonnées et détails légaux</p>
                    </div>
                  </div>
                  <button
                    onClick={() => setShowCompanyModal(true)}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 text-sm"
                  >
                    <Settings size={16} />
                    Modifier
                  </button>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                      <Building2 size={16} />
                      Entreprise
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-gray-600">
                        <span className="font-medium text-gray-900">{settings.company_name || 'Non défini'}</span>
                      </p>
                      <p className="text-gray-500">{settings.legal_name || 'Raison sociale non définie'}</p>
                      {(settings.legal_entity_type || customEntityType) && (
                        <p className="text-gray-500">Type: {customEntityType || settings.legal_entity_type}</p>
                      )}
                      {shouldShowField(settings.country, 'ice') && settings.tax_id && (
                        <p className="text-gray-500">{getFieldLabel(settings.country, 'ice', true)}: {settings.tax_id}</p>
                      )}
                      {shouldShowField(settings.country, 'vat') && settings.vat_number && (
                        <p className="text-gray-500">{getFieldLabel(settings.country, 'vat', true)}: {settings.vat_number}</p>
                      )}
                      {settings.registration_number && (
                        <p className="text-gray-500">
                          {getFieldLabel(settings.country, 'registration', true)}: {settings.registration_number}
                        </p>
                      )}
                      {settings.capital_amount > 0 && (
                        <p className="text-gray-500">
                          Capital: {settings.capital_amount.toLocaleString('fr-FR')} {settings.currency}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                      <MapPin size={16} />
                      Coordonnées
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-gray-600 flex items-center gap-2">
                        <Phone size={14} />
                        {settings.phone || 'Non défini'}
                      </p>
                      <p className="text-gray-600 flex items-center gap-2">
                        <Mail size={14} />
                        {settings.email || 'Non défini'}
                      </p>
                      <p className="text-gray-500">{settings.address || 'Adresse non définie'}</p>
                      <p className="text-gray-500">{settings.city || 'Ville'}, {settings.postal_code || 'CP'}</p>
                      <p className="text-gray-500">{settings.country}</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider flex items-center gap-2">
                      <Globe size={16} />
                      Autres
                    </h4>
                    <div className="space-y-2 text-sm">
                      <p className="text-gray-600">
                        <span className="text-gray-500">Site web:</span><br />
                        <span className="font-medium">{settings.website || 'Non défini'}</span>
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'system' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl border border-purple-100 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
                      <Globe className="text-white" size={24} />
                    </div>
                    <button
                      onClick={() => setShowRegionalModal(true)}
                      className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors flex items-center gap-2 text-sm"
                    >
                      <Settings size={16} />
                      Modifier
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Préférences régionales</h3>
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-600">Devise: <span className="font-medium">{settings.currency}</span></p>
                    <p className="text-gray-600">Langue: <span className="font-medium">{settings.language === 'fr' ? 'Français' : 'English'}</span></p>
                    <p className="text-gray-600">Fuseau: {settings.timezone}</p>
                  </div>
                </div>

                <div className="bg-gradient-to-br from-orange-50 to-white rounded-xl border border-orange-100 p-6">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-orange-500 rounded-xl flex items-center justify-center">
                      <Calendar className="text-white" size={24} />
                    </div>
                    <button
                      onClick={() => setShowFormatModal(true)}
                      className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2 text-sm"
                    >
                      <Settings size={16} />
                      Modifier
                    </button>
                  </div>
                  <h3 className="text-lg font-bold text-gray-900 mb-2">Formats et exercice fiscal</h3>
                  <div className="space-y-2 text-sm">
                    <p className="text-gray-600">Date: <span className="font-medium">{settings.date_format}</span></p>
                    <p className="text-gray-600">Heure: <span className="font-medium">{settings.time_format}</span></p>
                    <p className="text-gray-600">Exercice: {settings.fiscal_year_start}</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'documents' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:border-gray-300 transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <Image className="text-gray-600" size={24} />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Logo de l'entreprise</h3>
                  <p className="text-sm text-gray-500 mb-4">Sera affiché sur tous les documents</p>
                  {settings.logo_url ? (
                    <div className="relative mb-3">
                      <img src={settings.logo_url} alt="Logo" className="w-full h-32 object-contain bg-gray-50 rounded-lg border border-gray-200" />
                    </div>
                  ) : (
                    <div className="w-full h-32 bg-gray-50 rounded-lg flex items-center justify-center mb-3 border border-gray-200">
                      <Image className="text-gray-300" size={32} />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <label className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer">
                      <Upload size={16} />
                      {uploadingLogo ? 'Upload...' : settings.logo_url ? 'Remplacer' : 'Télécharger'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleLogoUpload}
                        className="hidden"
                        disabled={uploadingLogo}
                      />
                    </label>
                    {settings.logo_url && (
                      <button
                        onClick={handleLogoDelete}
                        className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:border-red-500 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 text-sm"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>

                <div className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:border-gray-300 transition-all">
                  <div className="flex items-start justify-between mb-4">
                    <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center">
                      <FileText className="text-gray-600" size={24} />
                    </div>
                  </div>
                  <h3 className="text-lg font-semibold text-gray-900 mb-2">Cachet officiel</h3>
                  <p className="text-sm text-gray-500 mb-4">Sera appliqué sur les documents officiels</p>
                  {settings.stamp_url ? (
                    <div className="relative mb-3">
                      <img src={settings.stamp_url} alt="Cachet" className="w-full h-32 object-contain bg-gray-50 rounded-lg border border-gray-200" />
                    </div>
                  ) : (
                    <div className="w-full h-32 bg-gray-50 rounded-lg flex items-center justify-center mb-3 border border-gray-200">
                      <FileText className="text-gray-300" size={32} />
                    </div>
                  )}
                  <div className="flex gap-2">
                    <label className="flex-1 px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center justify-center gap-2 text-sm cursor-pointer">
                      <Upload size={16} />
                      {uploadingStamp ? 'Upload...' : settings.stamp_url ? 'Remplacer' : 'Télécharger'}
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleStampUpload}
                        className="hidden"
                        disabled={uploadingStamp}
                      />
                    </label>
                    {settings.stamp_url && (
                      <button
                        onClick={handleStampDelete}
                        className="px-4 py-2 border-2 border-gray-300 text-gray-700 rounded-lg hover:border-red-500 hover:text-red-600 hover:bg-red-50 transition-colors flex items-center gap-2 text-sm"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'payment' && (
            <div>
              <PaymentSettings />
            </div>
          )}

          {activeTab === 'email' && (
            <div>
              <EmailSettings />
            </div>
          )}

          {activeTab === 'timetracking' && (
            <div>
              <TimeTrackingSettings />
            </div>
          )}

          {activeTab === 'accounting' && (
            <div>
              <AccountingSettings />
            </div>
          )}
        </div>
      </div>

      {showCompanyModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
              <h3 className="text-xl font-bold text-gray-900">Informations de l'entreprise</h3>
              <button onClick={() => setShowCompanyModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <Building2 size={16} />
                  Informations légales
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Nom commercial *</label>
                    <input
                      type="text"
                      value={settings.company_name}
                      onChange={(e) => setSettings({ ...settings, company_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Raison sociale</label>
                    <input
                      type="text"
                      value={settings.legal_name}
                      onChange={(e) => setSettings({ ...settings, legal_name: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Type d'entité légale *</label>
                    {!showCustomEntityType ? (
                      <select
                        value={settings.legal_entity_type}
                        onChange={(e) => {
                          const value = e.target.value;
                          if (value === 'Autre') {
                            setShowCustomEntityType(true);
                            setCustomEntityType('');
                          } else {
                            setSettings({ ...settings, legal_entity_type: value });
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      >
                        <option value="">Sélectionner un type</option>
                        <option value="SARLU">SARLU - Société à Responsabilité Limitée Unipersonnelle</option>
                        <option value="SA">SA - Société Anonyme</option>
                        <option value="SARL">SARL - Société à Responsabilité Limitée</option>
                        <option value="SASU">SASU - Société par Actions Simplifiée Unipersonnelle</option>
                        <option value="SNC">SNC - Société en Nom Collectif</option>
                        <option value="SCS">SCS - Société en Commandite Simple</option>
                        <option value="GIE">GIE - Groupement d'Intérêt Économique</option>
                        <option value="EI">EI - Entreprise Individuelle</option>
                        <option value="SUARL">SUARL - Société Unipersonnelle à Responsabilité Limitée</option>
                        <option value="Autre">Autre (saisie libre)</option>
                      </select>
                    ) : (
                      <div className="space-y-2">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={customEntityType}
                            onChange={(e) => setCustomEntityType(e.target.value)}
                            placeholder="Entrez le type d'entité légale"
                            className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                            required
                          />
                          <button
                            type="button"
                            onClick={() => {
                              setShowCustomEntityType(false);
                              setCustomEntityType('');
                              setSettings({ ...settings, legal_entity_type: '' });
                            }}
                            className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 text-sm"
                          >
                            Liste
                          </button>
                        </div>
                        <p className="text-xs text-gray-500">Type personnalisé</p>
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      {getFieldLabel(settings.country, 'registration')}
                    </label>
                    <input
                      type="text"
                      value={settings.registration_number}
                      onChange={(e) => setSettings({ ...settings, registration_number: e.target.value })}
                      placeholder={`Ex: ${getFieldLabel(settings.country, 'registration', true)}`}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  {shouldShowField(settings.country, 'ice') ? (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {getFieldLabel(settings.country, 'ice')} *
                      </label>
                      <input
                        type="text"
                        value={settings.tax_id}
                        onChange={(e) => setSettings({ ...settings, tax_id: e.target.value })}
                        placeholder={`Ex: ${getFieldLabel(settings.country, 'ice', true)}`}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        required
                      />
                      <p className="text-xs text-gray-500 mt-1">
                        {settings.country === 'Morocco' && 'Numéro à 15 chiffres obligatoire pour le Maroc'}
                      </p>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {getFieldLabel(settings.country, 'tax')}
                      </label>
                      <input
                        type="text"
                        value={settings.tax_id}
                        onChange={(e) => setSettings({ ...settings, tax_id: e.target.value })}
                        placeholder={`Ex: ${getFieldLabel(settings.country, 'tax', true)}`}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  )}

                  {shouldShowField(settings.country, 'vat') && (
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">
                        {getFieldLabel(settings.country, 'vat')}
                      </label>
                      <input
                        type="text"
                        value={settings.vat_number}
                        onChange={(e) => setSettings({ ...settings, vat_number: e.target.value })}
                        placeholder={`Ex: ${getFieldLabel(settings.country, 'vat', true)}`}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Slogan de l'entreprise</label>
                    <input
                      type="text"
                      value={settings.slogan}
                      onChange={(e) => setSettings({ ...settings, slogan: e.target.value })}
                      placeholder="Ex: OSER LE DIGITAL"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Capital de l'entreprise ({settings.currency})
                    </label>
                    {!settings.capital_custom ? (
                      <select
                        value={settings.capital_amount}
                        onChange={(e) => {
                          const value = Number(e.target.value);
                          if (value === -1) {
                            setSettings({ ...settings, capital_custom: true, capital_amount: 0 });
                          } else {
                            setSettings({ ...settings, capital_amount: value, capital_custom: false });
                          }
                        }}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="0">Sélectionner un montant</option>
                        <option value="1000000">Capital : 1 000 000 {settings.currency}</option>
                        <option value="5000000">Capital : 5 000 000 {settings.currency}</option>
                        <option value="8000000">Capital : 8 000 000 {settings.currency}</option>
                        <option value="10000000">Capital : 10 000 000 {settings.currency}</option>
                        <option value="50000000">Capital : 50 000 000 {settings.currency}</option>
                        <option value="100000000">Capital : 100 000 000 {settings.currency}</option>
                        <option value="-1">Autre (montant personnalisé)</option>
                      </select>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="number"
                          value={settings.capital_amount}
                          onChange={(e) => setSettings({ ...settings, capital_amount: Number(e.target.value) })}
                          placeholder="Entrez le montant du capital"
                          className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                        <button
                          type="button"
                          onClick={() => setSettings({ ...settings, capital_custom: false, capital_amount: 0 })}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                          Annuler
                        </button>
                      </div>
                    )}
                    {settings.capital_amount > 0 && (
                      <p className="mt-1 text-xs text-gray-500">
                        Sera affiché comme: Capital : {settings.capital_amount.toLocaleString('fr-FR')} {settings.currency}
                      </p>
                    )}
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Site web</label>
                    <input
                      type="url"
                      value={settings.website}
                      onChange={(e) => setSettings({ ...settings, website: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="https://"
                    />
                  </div>
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <MapPin size={16} />
                  Coordonnées
                </h4>
                <div className="space-y-4">
                  {/* Première ligne: Pays */}
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">Pays *</label>
                    <select
                      value={settings.country}
                      onChange={(e) => {
                        const selectedCountry = activeCountries.find(c => c.name === e.target.value);
                        setSettings({
                          ...settings,
                          country: e.target.value,
                          city: '', // Réinitialiser la ville lors du changement de pays
                          currency: selectedCountry?.currency || settings.currency
                        });
                      }}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      required
                    >
                      {activeCountries.length > 0 ? (
                        activeCountries.map((country) => (
                          <option key={country.name} value={country.name}>
                            {country.name}
                          </option>
                        ))
                      ) : (
                        <option value={settings.country}>{settings.country}</option>
                      )}
                    </select>
                  </div>

                  {/* Deuxième ligne: Adresse, Ville, Code postal */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
                      <input
                        type="text"
                        value={settings.address}
                        onChange={(e) => setSettings({ ...settings, address: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
                      <select
                        value={settings.city}
                        onChange={(e) => setSettings({ ...settings, city: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      >
                        <option value="">Sélectionner une ville</option>
                        {getCitiesForCountry(settings.country).map((city) => (
                          <option key={city} value={city}>
                            {city}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Code postal</label>
                      <input
                        type="text"
                        value={settings.postal_code}
                        onChange={(e) => setSettings({ ...settings, postal_code: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>

                  {/* Troisième ligne: Téléphone et Email */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                      <input
                        type="tel"
                        value={settings.phone}
                        onChange={(e) => setSettings({ ...settings, phone: e.target.value })}
                        placeholder="+212 6 12 34 56 78"
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                      <input
                        type="email"
                        value={settings.email}
                        onChange={(e) => setSettings({ ...settings, email: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <FileText size={16} />
                  Conditions de vente
                </h4>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Conditions générales de vente</label>
                  <textarea
                    value={settings.sales_conditions}
                    onChange={(e) => setSettings({ ...settings, sales_conditions: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    rows={6}
                    placeholder="Exemple: Paiement à 30 jours fin de mois. En cas de retard de paiement, des pénalités égales à 3 fois le taux d'intérêt légal seront appliquées..."
                  />
                  <p className="text-xs text-gray-500 mt-1">Ces conditions seront affichées automatiquement sur vos devis et factures</p>
                </div>
              </div>

              <div className="border-t pt-6">
                <h4 className="text-sm font-bold text-gray-700 uppercase tracking-wider mb-3 flex items-center gap-2">
                  <FileText size={16} />
                  Options d'affichage sur les PDF
                </h4>
                <div className="space-y-3">
                  <p className="text-sm text-gray-600 mb-4">Choisissez les informations à afficher sur vos documents PDF (factures, devis, etc.)</p>

                  <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={settings.show_nif_on_pdf ?? true}
                      onChange={(e) => setSettings({ ...settings, show_nif_on_pdf: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-900">Afficher le NIF</span>
                      <p className="text-xs text-gray-500">Numéro d'identification fiscale sur les PDF</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={settings.show_vat_on_pdf ?? true}
                      onChange={(e) => setSettings({ ...settings, show_vat_on_pdf: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-900">Afficher le numéro de TVA</span>
                      <p className="text-xs text-gray-500">Numéro de TVA sur les PDF</p>
                    </div>
                  </label>

                  <label className="flex items-center gap-3 p-3 border border-gray-200 rounded-lg hover:bg-gray-50 cursor-pointer transition-colors">
                    <input
                      type="checkbox"
                      checked={settings.show_website_on_pdf ?? true}
                      onChange={(e) => setSettings({ ...settings, show_website_on_pdf: e.target.checked })}
                      className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                    />
                    <div className="flex-1">
                      <span className="text-sm font-medium text-gray-900">Afficher le site web</span>
                      <p className="text-xs text-gray-500">URL du site web de l'entreprise sur les PDF</p>
                    </div>
                  </label>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3 rounded-b-xl">
              <button
                onClick={() => setShowCompanyModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  handleSave();
                  setShowCompanyModal(false);
                }}
                disabled={saving}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
              >
                <Save size={18} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}


      {showRegionalModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
              <h3 className="text-xl font-bold text-gray-900">Préférences régionales</h3>
              <button onClick={() => setShowRegionalModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Devise</label>
                <select
                  value={settings.currency}
                  onChange={(e) => setSettings({ ...settings, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="GNF">Franc guinéen ({currency})</option>
                  <option value="XOF">Franc CFA (XOF)</option>
                  <option value="USD">Dollar US (USD)</option>
                  <option value="EUR">Euro (EUR)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Langue</label>
                <select
                  value={settings.language}
                  onChange={(e) => setSettings({ ...settings, language: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="fr">Français</option>
                  <option value="en">English</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Fuseau horaire</label>
                <select
                  value={settings.timezone}
                  onChange={(e) => setSettings({ ...settings, timezone: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500 focus:border-transparent"
                >
                  <option value="Africa/Conakry">Africa/Conakry (GMT)</option>
                  <option value="Africa/Abidjan">Africa/Abidjan (GMT)</option>
                  <option value="Africa/Dakar">Africa/Dakar (GMT)</option>
                  <option value="Africa/Bamako">Africa/Bamako (GMT)</option>
                </select>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3 rounded-b-xl">
              <button
                onClick={() => setShowRegionalModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  handleSave();
                  setShowRegionalModal(false);
                }}
                disabled={saving}
                className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
              >
                <Save size={18} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {showFormatModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between rounded-t-xl">
              <h3 className="text-xl font-bold text-gray-900">Formats et exercice fiscal</h3>
              <button onClick={() => setShowFormatModal(false)} className="text-gray-500 hover:text-gray-700">
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Format de date</label>
                <select
                  value={settings.date_format}
                  onChange={(e) => setSettings({ ...settings, date_format: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="DD/MM/YYYY">DD/MM/YYYY</option>
                  <option value="MM/DD/YYYY">MM/DD/YYYY</option>
                  <option value="YYYY-MM-DD">YYYY-MM-DD</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Format d'heure</label>
                <select
                  value={settings.time_format}
                  onChange={(e) => setSettings({ ...settings, time_format: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                >
                  <option value="24h">24 heures</option>
                  <option value="12h">12 heures (AM/PM)</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Début de l'exercice fiscal</label>
                <input
                  type="text"
                  value={settings.fiscal_year_start}
                  onChange={(e) => setSettings({ ...settings, fiscal_year_start: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 focus:border-transparent"
                  placeholder="MM-DD (ex: 01-01)"
                />
                <p className="text-xs text-gray-500 mt-1">Format: MM-DD (ex: 01-01 pour le 1er janvier)</p>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3 rounded-b-xl">
              <button
                onClick={() => setShowFormatModal(false)}
                className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={() => {
                  handleSave();
                  setShowFormatModal(false);
                }}
                disabled={saving}
                className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-400 transition-colors flex items-center gap-2"
              >
                <Save size={18} />
                {saving ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
