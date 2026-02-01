import { useState, useEffect } from 'react';
import { X, Building2, User, Mail, Phone, MapPin, Globe, FileText, DollarSign, Calendar, Tag } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { countryCodes, getCountryCode } from '../../utils/countryCodes';

const CITIES_BY_COUNTRY: Record<string, string[]> = {
  'Maroc': [
    'Casablanca', 'Rabat', 'Fès', 'Marrakech', 'Tanger', 'Agadir', 'Meknès',
    'Oujda', 'Kenitra', 'Tétouan', 'Salé', 'Temara', 'Mohammedia', 'El Jadida',
    'Béni Mellal', 'Nador', 'Khouribga', 'Settat', 'Safi', 'Laâyoune',
    'Kénitra', 'Taza', 'Khémisset', 'Berkane', 'Inezgane', 'Larache'
  ],
  'Guinée': [
    'Conakry', 'Nzérékoré', 'Kankan', 'Kindia', 'Labé', 'Mamou', 'Boké',
    'Siguiri', 'Kissidougou', 'Guéckédou', 'Macenta', 'Kamsar', 'Dabola',
    'Pita', 'Faranah', 'Coyah', 'Fria', 'Dubréka', 'Télimélé', 'Kouroussa',
    'Beyla', 'Yomou', 'Tougué', 'Dinguiraye', 'Dalaba', 'Gaoual', 'Forécariah'
  ],
  'Sénégal': [
    'Dakar', 'Thiès', 'Kaolack', 'Saint-Louis', 'Ziguinchor', 'Diourbel',
    'Mbour', 'Louga', 'Kolda', 'Tambacounda', 'Rufisque', 'Richard-Toll',
    'Touba', 'Sédhiou', 'Kédougou', 'Matam', 'Fatick'
  ],
  'Mali': [
    'Bamako', 'Sikasso', 'Mopti', 'Koutiala', 'Ségou', 'Kayes', 'Gao',
    'Kati', 'Tombouctou', 'Koulikoro', 'San', 'Niono', 'Markala', 'Kidal'
  ],
  "Côte d'Ivoire": [
    'Abidjan', 'Bouaké', 'Daloa', 'Yamoussoukro', 'San-Pédro', 'Korhogo',
    'Man', 'Gagnoa', 'Divo', 'Anyama', 'Abengourou', 'Agboville', 'Grand-Bassam'
  ],
  'France': [
    'Paris', 'Marseille', 'Lyon', 'Toulouse', 'Nice', 'Nantes', 'Strasbourg',
    'Montpellier', 'Bordeaux', 'Lille', 'Rennes', 'Reims', 'Le Havre',
    'Saint-Étienne', 'Toulon', 'Grenoble', 'Dijon', 'Angers', 'Nîmes', 'Villeurbanne'
  ]
};

interface ProspectFormProps {
  prospect: any;
  onClose: () => void;
  onSave: () => void;
}

export default function ProspectForm({ prospect, onClose, onSave }: ProspectFormProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [companyCountry, setCompanyCountry] = useState<string>('Guinée');

  const [formData, setFormData] = useState({
    type: 'company',
    third_party_nature: 'client',
    name: '',
    company_name: '',
    email: '',
    phone: '',
    phone_country_code: '+224',
    mobile: '',
    mobile_country_code: '+224',
    address: '',
    city: '',
    postal_code: '',
    country: 'Guinée',
    website: '',
    siret: '',
    vat_number: '',
    payment_terms: '30',
    payment_method: 'virement',
    notes: '',
    tags: '',
    estimated_value: '',
    probability: '50',
    expected_close_date: '',
    source: '',
    status: 'prospect'
  });

  useEffect(() => {
    fetchCompanyCountry();
    if (prospect) {
      setFormData({
        type: prospect.type || 'company',
        third_party_nature: prospect.third_party_nature || 'client',
        name: prospect.name || '',
        company_name: prospect.company_name || '',
        email: prospect.email || '',
        phone: prospect.phone || '',
        phone_country_code: prospect.phone_country_code || '+224',
        mobile: prospect.mobile || '',
        mobile_country_code: prospect.mobile_country_code || '+224',
        address: prospect.address || '',
        city: prospect.city || '',
        postal_code: prospect.postal_code || '',
        country: prospect.country || 'Sénégal',
        website: prospect.website || '',
        siret: prospect.siret || '',
        vat_number: prospect.vat_number || '',
        payment_terms: prospect.payment_terms || '30',
        payment_method: prospect.payment_method || 'virement',
        notes: prospect.notes || '',
        tags: prospect.tags || '',
        estimated_value: prospect.estimated_value || '',
        probability: prospect.probability || '50',
        expected_close_date: prospect.expected_close_date || '',
        source: prospect.source || '',
        status: 'prospect'
      });
    }
  }, [prospect]);

  const fetchCompanyCountry = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: company } = await supabase
        .from('companies')
        .select('country')
        .eq('id', profile.company_id)
        .maybeSingle();

      if (company?.country) {
        setCompanyCountry(company.country);
        if (!prospect) {
          setFormData(prev => ({ ...prev, country: company.country }));
        }
      }
    } catch (error) {
    }
  };

  const getPhonePlaceholder = (country: string, type: string) => {
    const phonePlaceholders: Record<string, { individual: string; company: string }> = {
      'Maroc': { individual: '+212 6 00 00 00 00', company: '+212 5 22 00 00 00' },
      'Guinée': { individual: '+224 6 00 00 00 00', company: '+224 30 00 00 00' },
      'Sénégal': { individual: '+221 77 000 00 00', company: '+221 33 800 00 00' },
      'France': { individual: '+33 6 00 00 00 00', company: '+33 1 00 00 00 00' },
      'Côte d\'Ivoire': { individual: '+225 07 00 00 00 00', company: '+225 27 00 00 00 00' },
      'Burkina Faso': { individual: '+226 70 00 00 00', company: '+226 25 00 00 00' },
      'Mali': { individual: '+223 70 00 00 00', company: '+223 20 00 00 00' },
      'Bénin': { individual: '+229 97 00 00 00', company: '+229 21 00 00 00' },
      'Niger': { individual: '+227 90 00 00 00', company: '+227 20 00 00 00' },
      'Togo': { individual: '+228 90 00 00 00', company: '+228 22 00 00 00' },
      'Congo': { individual: '+242 06 000 00 00', company: '+242 22 000 00 00' },
      'République Démocratique du Congo': { individual: '+243 970 000 000', company: '+243 12 000 00 00' },
      'Gabon': { individual: '+241 07 00 00 00', company: '+241 01 00 00 00' },
      'Cameroun': { individual: '+237 6 00 00 00 00', company: '+237 2 22 00 00 00' },
      'Tunisie': { individual: '+216 20 000 000', company: '+216 71 000 000' },
      'Algérie': { individual: '+213 6 00 00 00 00', company: '+213 21 00 00 00' },
      'Mauritanie': { individual: '+222 40 00 00 00', company: '+222 45 00 00 00' },
      'États-Unis': { individual: '+1 555 000 0000', company: '+1 212 000 0000' },
      'Canada': { individual: '+1 555 000 0000', company: '+1 514 000 0000' },
      'Royaume-Uni': { individual: '+44 7700 000000', company: '+44 20 0000 0000' },
      'Belgique': { individual: '+32 470 00 00 00', company: '+32 2 000 00 00' },
      'Suisse': { individual: '+41 76 000 00 00', company: '+41 22 000 00 00' },
      'Allemagne': { individual: '+49 170 0000000', company: '+49 30 00000000' },
      'Espagne': { individual: '+34 600 00 00 00', company: '+34 91 000 00 00' },
      'Italie': { individual: '+39 320 000 0000', company: '+39 06 0000 0000' },
      'Chine': { individual: '+86 138 0000 0000', company: '+86 10 0000 0000' },
      'Japon': { individual: '+81 90 0000 0000', company: '+81 3 0000 0000' },
      'Arabie Saoudite': { individual: '+966 50 000 0000', company: '+966 11 000 0000' },
      'Émirats Arabes Unis': { individual: '+971 50 000 0000', company: '+971 4 000 0000' },
    };

    const defaultPlaceholder = { individual: '+000 0 00 00 00 00', company: '+000 0 00 00 00 00' };
    const countryPlaceholder = phonePlaceholders[country] || defaultPlaceholder;

    return type === 'individual' ? countryPlaceholder.individual : countryPlaceholder.company;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        throw new Error('Company ID not found');
      }

      const prospectData = {
        ...formData,
        company_id: profileData.company_id,
        status: 'prospect'
      };

      if (prospect) {
        const { error: updateError } = await supabase
          .from('customers')
          .update(prospectData)
          .eq('id', prospect.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('customers')
          .insert([prospectData]);

        if (insertError) throw insertError;
      }

      await onSave();
    } catch (err: any) {
      setError(err.message || 'Une erreur est survenue');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg border border-gray-200">
      <div className="flex items-center justify-between p-6 border-b border-gray-200">
        <h2 className="text-2xl font-bold text-dark">
          {prospect ? 'Modifier le Prospect' : 'Nouveau Prospect'}
        </h2>
        <button
          onClick={onClose}
          className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
        >
          <X size={24} className="text-gray-600" />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="p-6 space-y-8">
        {error && (
          <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-red-700 text-sm">
            {error}
          </div>
        )}

        <div className="space-y-6">
          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <Building2 size={20} className="text-primary" />
              Type de Prospect
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary transition-colors">
                <input
                  type="radio"
                  name="type"
                  value="company"
                  checked={formData.type === 'company'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-5 h-5 text-primary"
                />
                <div>
                  <p className="font-semibold text-dark">Entreprise</p>
                  <p className="text-xs text-gray-500">Société ou organisation</p>
                </div>
              </label>

              <label className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-xl cursor-pointer hover:border-primary transition-colors">
                <input
                  type="radio"
                  name="type"
                  value="individual"
                  checked={formData.type === 'individual'}
                  onChange={(e) => setFormData({ ...formData, type: e.target.value })}
                  className="w-5 h-5 text-primary"
                />
                <div>
                  <p className="font-semibold text-dark">Particulier</p>
                  <p className="text-xs text-gray-500">Personne physique</p>
                </div>
              </label>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <User size={20} className="text-primary" />
              Informations Générales
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              {formData.type === 'company' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Nom de l'entreprise *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.company_name}
                    onChange={(e) => setFormData({ ...formData, company_name: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Nom de l'entreprise"
                  />
                </div>
              )}

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  {formData.type === 'company' ? 'Nom du contact *' : 'Nom complet *'}
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Nom complet"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Mail className="inline mr-1" size={16} />
                  Email *
                </label>
                <input
                  type="email"
                  required
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="email@exemple.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Phone className="inline mr-1" size={16} />
                  Téléphone
                </label>
                <input
                  type="tel"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder={getPhonePlaceholder(companyCountry, formData.type)}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Mobile
                </label>
                <input
                  type="tel"
                  value={formData.mobile}
                  onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder={getPhonePlaceholder(companyCountry, 'individual')}
                />
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <DollarSign size={20} className="text-primary" />
              Informations Commerciales
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Valeur estimée (Francs Guinéens)
                </label>
                <input
                  type="number"
                  value={formData.estimated_value}
                  onChange={(e) => setFormData({ ...formData, estimated_value: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="0"
                />
                <p className="text-xs text-gray-500 mt-1">Montant potentiel de la vente en francs guinéens ({currency})</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Probabilité de conversion (%)
                </label>
                <select
                  value={formData.probability}
                  onChange={(e) => setFormData({ ...formData, probability: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="10">10% - Faible</option>
                  <option value="25">25% - Possible</option>
                  <option value="50">50% - Probable</option>
                  <option value="75">75% - Très probable</option>
                  <option value="90">90% - Quasi certain</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Calendar className="inline mr-1" size={16} />
                  Date de clôture prévue
                </label>
                <input
                  type="date"
                  value={formData.expected_close_date}
                  onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Source du prospect
                </label>
                <select
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="">Sélectionner une source</option>
                  <option value="website">Site web</option>
                  <option value="referral">Recommandation</option>
                  <option value="social_media">Réseaux sociaux</option>
                  <option value="event">Événement</option>
                  <option value="cold_call">Prospection téléphonique</option>
                  <option value="email_campaign">Campagne email</option>
                  <option value="partner">Partenaire</option>
                  <option value="other">Autre</option>
                </select>
              </div>
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <MapPin size={20} className="text-primary" />
              Adresse
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Adresse complète
                </label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Rue, numéro"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Pays
                </label>
                <select
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="Guinée">Guinée</option>
                  <option value="Sénégal">Sénégal</option>
                  <option value="Mali">Mali</option>
                  <option value="Côte d'Ivoire">Côte d'Ivoire</option>
                  <option value="Burkina Faso">Burkina Faso</option>
                  <option value="Niger">Niger</option>
                  <option value="Togo">Togo</option>
                  <option value="Bénin">Bénin</option>
                  <option value="Guinée-Bissau">Guinée-Bissau</option>
                  <option value="Cameroun">Cameroun</option>
                  <option value="Gabon">Gabon</option>
                  <option value="Congo">Congo</option>
                  <option value="République Démocratique du Congo">République Démocratique du Congo</option>
                  <option value="République Centrafricaine">République Centrafricaine</option>
                  <option value="Tchad">Tchad</option>
                  <option value="France">France</option>
                  <option value="Belgique">Belgique</option>
                  <option value="Suisse">Suisse</option>
                  <option value="Canada">Canada</option>
                  <option value="Maroc">Maroc</option>
                  <option value="Algérie">Algérie</option>
                  <option value="Tunisie">Tunisie</option>
                  <option value="Afghanistan">Afghanistan</option>
                  <option value="Afrique du Sud">Afrique du Sud</option>
                  <option value="Albanie">Albanie</option>
                  <option value="Allemagne">Allemagne</option>
                  <option value="Andorre">Andorre</option>
                  <option value="Angola">Angola</option>
                  <option value="Antigua-et-Barbuda">Antigua-et-Barbuda</option>
                  <option value="Arabie Saoudite">Arabie Saoudite</option>
                  <option value="Argentine">Argentine</option>
                  <option value="Arménie">Arménie</option>
                  <option value="Australie">Australie</option>
                  <option value="Autriche">Autriche</option>
                  <option value="Azerbaïdjan">Azerbaïdjan</option>
                  <option value="Bahamas">Bahamas</option>
                  <option value="Bahreïn">Bahreïn</option>
                  <option value="Bangladesh">Bangladesh</option>
                  <option value="Barbade">Barbade</option>
                  <option value="Belize">Belize</option>
                  <option value="Bhoutan">Bhoutan</option>
                  <option value="Biélorussie">Biélorussie</option>
                  <option value="Birmanie">Birmanie</option>
                  <option value="Bolivie">Bolivie</option>
                  <option value="Bosnie-Herzégovine">Bosnie-Herzégovine</option>
                  <option value="Botswana">Botswana</option>
                  <option value="Brésil">Brésil</option>
                  <option value="Brunei">Brunei</option>
                  <option value="Bulgarie">Bulgarie</option>
                  <option value="Burundi">Burundi</option>
                  <option value="Cambodge">Cambodge</option>
                  <option value="Cap-Vert">Cap-Vert</option>
                  <option value="Chili">Chili</option>
                  <option value="Chine">Chine</option>
                  <option value="Chypre">Chypre</option>
                  <option value="Colombie">Colombie</option>
                  <option value="Comores">Comores</option>
                  <option value="Corée du Nord">Corée du Nord</option>
                  <option value="Corée du Sud">Corée du Sud</option>
                  <option value="Costa Rica">Costa Rica</option>
                  <option value="Croatie">Croatie</option>
                  <option value="Cuba">Cuba</option>
                  <option value="Danemark">Danemark</option>
                  <option value="Djibouti">Djibouti</option>
                  <option value="Dominique">Dominique</option>
                  <option value="Égypte">Égypte</option>
                  <option value="Émirats Arabes Unis">Émirats Arabes Unis</option>
                  <option value="Équateur">Équateur</option>
                  <option value="Érythrée">Érythrée</option>
                  <option value="Espagne">Espagne</option>
                  <option value="Estonie">Estonie</option>
                  <option value="Eswatini">Eswatini</option>
                  <option value="États-Unis">États-Unis</option>
                  <option value="Éthiopie">Éthiopie</option>
                  <option value="Fidji">Fidji</option>
                  <option value="Finlande">Finlande</option>
                  <option value="Gambie">Gambie</option>
                  <option value="Géorgie">Géorgie</option>
                  <option value="Ghana">Ghana</option>
                  <option value="Grèce">Grèce</option>
                  <option value="Grenade">Grenade</option>
                  <option value="Guatemala">Guatemala</option>
                  <option value="Guinée équatoriale">Guinée équatoriale</option>
                  <option value="Guyana">Guyana</option>
                  <option value="Haïti">Haïti</option>
                  <option value="Honduras">Honduras</option>
                  <option value="Hongrie">Hongrie</option>
                  <option value="Inde">Inde</option>
                  <option value="Indonésie">Indonésie</option>
                  <option value="Irak">Irak</option>
                  <option value="Iran">Iran</option>
                  <option value="Irlande">Irlande</option>
                  <option value="Islande">Islande</option>
                  <option value="Israël">Israël</option>
                  <option value="Italie">Italie</option>
                  <option value="Jamaïque">Jamaïque</option>
                  <option value="Japon">Japon</option>
                  <option value="Jordanie">Jordanie</option>
                  <option value="Kazakhstan">Kazakhstan</option>
                  <option value="Kenya">Kenya</option>
                  <option value="Kirghizistan">Kirghizistan</option>
                  <option value="Kiribati">Kiribati</option>
                  <option value="Koweït">Koweït</option>
                  <option value="Laos">Laos</option>
                  <option value="Lesotho">Lesotho</option>
                  <option value="Lettonie">Lettonie</option>
                  <option value="Liban">Liban</option>
                  <option value="Liberia">Liberia</option>
                  <option value="Libye">Libye</option>
                  <option value="Liechtenstein">Liechtenstein</option>
                  <option value="Lituanie">Lituanie</option>
                  <option value="Luxembourg">Luxembourg</option>
                  <option value="Macédoine du Nord">Macédoine du Nord</option>
                  <option value="Madagascar">Madagascar</option>
                  <option value="Malaisie">Malaisie</option>
                  <option value="Malawi">Malawi</option>
                  <option value="Maldives">Maldives</option>
                  <option value="Malte">Malte</option>
                  <option value="Maurice">Maurice</option>
                  <option value="Mauritanie">Mauritanie</option>
                  <option value="Mexique">Mexique</option>
                  <option value="Micronésie">Micronésie</option>
                  <option value="Moldavie">Moldavie</option>
                  <option value="Monaco">Monaco</option>
                  <option value="Mongolie">Mongolie</option>
                  <option value="Monténégro">Monténégro</option>
                  <option value="Mozambique">Mozambique</option>
                  <option value="Namibie">Namibie</option>
                  <option value="Nauru">Nauru</option>
                  <option value="Népal">Népal</option>
                  <option value="Nicaragua">Nicaragua</option>
                  <option value="Nigeria">Nigeria</option>
                  <option value="Norvège">Norvège</option>
                  <option value="Nouvelle-Zélande">Nouvelle-Zélande</option>
                  <option value="Oman">Oman</option>
                  <option value="Ouganda">Ouganda</option>
                  <option value="Ouzbékistan">Ouzbékistan</option>
                  <option value="Pakistan">Pakistan</option>
                  <option value="Palaos">Palaos</option>
                  <option value="Palestine">Palestine</option>
                  <option value="Panama">Panama</option>
                  <option value="Papouasie-Nouvelle-Guinée">Papouasie-Nouvelle-Guinée</option>
                  <option value="Paraguay">Paraguay</option>
                  <option value="Pays-Bas">Pays-Bas</option>
                  <option value="Pérou">Pérou</option>
                  <option value="Philippines">Philippines</option>
                  <option value="Pologne">Pologne</option>
                  <option value="Portugal">Portugal</option>
                  <option value="Qatar">Qatar</option>
                  <option value="République Dominicaine">République Dominicaine</option>
                  <option value="République Tchèque">République Tchèque</option>
                  <option value="Roumanie">Roumanie</option>
                  <option value="Royaume-Uni">Royaume-Uni</option>
                  <option value="Russie">Russie</option>
                  <option value="Rwanda">Rwanda</option>
                  <option value="Saint-Christophe-et-Niévès">Saint-Christophe-et-Niévès</option>
                  <option value="Saint-Marin">Saint-Marin</option>
                  <option value="Saint-Vincent-et-les-Grenadines">Saint-Vincent-et-les-Grenadines</option>
                  <option value="Sainte-Lucie">Sainte-Lucie</option>
                  <option value="Salvador">Salvador</option>
                  <option value="Samoa">Samoa</option>
                  <option value="São Tomé-et-Principe">São Tomé-et-Principe</option>
                  <option value="Serbie">Serbie</option>
                  <option value="Seychelles">Seychelles</option>
                  <option value="Sierra Leone">Sierra Leone</option>
                  <option value="Singapour">Singapour</option>
                  <option value="Slovaquie">Slovaquie</option>
                  <option value="Slovénie">Slovénie</option>
                  <option value="Somalie">Somalie</option>
                  <option value="Soudan">Soudan</option>
                  <option value="Soudan du Sud">Soudan du Sud</option>
                  <option value="Sri Lanka">Sri Lanka</option>
                  <option value="Suède">Suède</option>
                  <option value="Suriname">Suriname</option>
                  <option value="Syrie">Syrie</option>
                  <option value="Tadjikistan">Tadjikistan</option>
                  <option value="Tanzanie">Tanzanie</option>
                  <option value="Thaïlande">Thaïlande</option>
                  <option value="Timor oriental">Timor oriental</option>
                  <option value="Tonga">Tonga</option>
                  <option value="Trinité-et-Tobago">Trinité-et-Tobago</option>
                  <option value="Turkménistan">Turkménistan</option>
                  <option value="Turquie">Turquie</option>
                  <option value="Tuvalu">Tuvalu</option>
                  <option value="Ukraine">Ukraine</option>
                  <option value="Uruguay">Uruguay</option>
                  <option value="Vanuatu">Vanuatu</option>
                  <option value="Vatican">Vatican</option>
                  <option value="Venezuela">Venezuela</option>
                  <option value="Viêt Nam">Viêt Nam</option>
                  <option value="Yémen">Yémen</option>
                  <option value="Zambie">Zambie</option>
                  <option value="Zimbabwe">Zimbabwe</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Ville
                </label>
                {CITIES_BY_COUNTRY[formData.country] ? (
                  <select
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Sélectionner une ville</option>
                    {CITIES_BY_COUNTRY[formData.country].map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                ) : (
                  <input
                    type="text"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Entrez le nom de la ville"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Code postal
                </label>
                <input
                  type="text"
                  value={formData.postal_code}
                  onChange={(e) => setFormData({ ...formData, postal_code: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="Code postal"
                />
              </div>

              {formData.type === 'company' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    <Globe className="inline mr-1" size={16} />
                    Site web
                  </label>
                  <input
                    type="url"
                    value={formData.website}
                    onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="https://exemple.com"
                  />
                </div>
              )}
            </div>
          </div>

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <FileText size={20} className="text-primary" />
              Notes et Tags
            </h3>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  <Tag className="inline mr-1" size={16} />
                  Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="web, premium, urgent"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Notes internes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary resize-none"
                  placeholder="Notes sur le prospect, historique des échanges, points importants..."
                />
              </div>
            </div>
          </div>
        </div>

        <div className="flex gap-4 pt-6 border-t border-gray-200">
          <button
            type="button"
            onClick={onClose}
            className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
          >
            Annuler
          </button>
          <button
            type="submit"
            disabled={loading}
            className="flex-1 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {loading ? 'Enregistrement...' : prospect ? 'Mettre à jour' : 'Créer le prospect'}
          </button>
        </div>
      </form>
    </div>
  );
}
