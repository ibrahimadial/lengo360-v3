import { useState, useEffect } from 'react';
import { X, Building2, User, Mail, Phone, MapPin, Globe, FileText, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { getFieldLabel, shouldShowField } from '../../utils/countryLabels';
import { countryCodes, getCountryCode } from '../../utils/countryCodes';

interface SupplierFormProps {
  supplier: any;
  onClose: () => void;
  onSave: () => void;
}

const countries = [
  'Guinée', 'Sénégal', 'Mali', 'Côte d\'Ivoire', 'Burkina Faso', 'Niger', 'Togo', 'Bénin', 'Guinée-Bissau',
  'Cameroun', 'Gabon', 'Congo', 'République Démocratique du Congo', 'République Centrafricaine', 'Tchad',
  'France', 'Belgique', 'Suisse', 'Canada', 'Maroc', 'Algérie', 'Tunisie',
  'Afghanistan', 'Afrique du Sud', 'Albanie', 'Allemagne', 'Andorre', 'Angola', 'Antigua-et-Barbuda',
  'Arabie Saoudite', 'Argentine', 'Arménie', 'Australie', 'Autriche', 'Azerbaïdjan', 'Bahamas', 'Bahreïn',
  'Bangladesh', 'Barbade', 'Belize', 'Bhoutan', 'Biélorussie', 'Birmanie', 'Bolivie',
  'Bosnie-Herzégovine', 'Botswana', 'Brésil', 'Brunei', 'Bulgarie', 'Burundi', 'Cambodge',
  'Cap-Vert', 'Chili', 'Chine', 'Chypre', 'Colombie', 'Comores',
  'Corée du Nord', 'Corée du Sud', 'Costa Rica', 'Croatie', 'Cuba', 'Danemark',
  'Djibouti', 'Dominique', 'Égypte', 'Émirats Arabes Unis', 'Équateur', 'Érythrée', 'Espagne', 'Estonie',
  'Eswatini', 'États-Unis', 'Éthiopie', 'Fidji', 'Finlande', 'Gambie', 'Géorgie', 'Ghana',
  'Grèce', 'Grenade', 'Guatemala', 'Guinée équatoriale', 'Guyana', 'Haïti',
  'Honduras', 'Hongrie', 'Inde', 'Indonésie', 'Irak', 'Iran', 'Irlande', 'Islande', 'Israël', 'Italie',
  'Jamaïque', 'Japon', 'Jordanie', 'Kazakhstan', 'Kenya', 'Kirghizistan', 'Kiribati', 'Koweït', 'Laos',
  'Lesotho', 'Lettonie', 'Liban', 'Liberia', 'Libye', 'Liechtenstein', 'Lituanie', 'Luxembourg', 'Macédoine du Nord',
  'Madagascar', 'Malaisie', 'Malawi', 'Maldives', 'Malte', 'Maurice', 'Mauritanie', 'Mexique',
  'Micronésie', 'Moldavie', 'Monaco', 'Mongolie', 'Monténégro', 'Mozambique', 'Namibie', 'Nauru', 'Népal',
  'Nicaragua', 'Nigeria', 'Norvège', 'Nouvelle-Zélande', 'Oman', 'Ouganda', 'Ouzbékistan', 'Pakistan',
  'Palaos', 'Palestine', 'Panama', 'Papouasie-Nouvelle-Guinée', 'Paraguay', 'Pays-Bas', 'Pérou', 'Philippines',
  'Pologne', 'Portugal', 'Qatar', 'République Dominicaine', 'République Tchèque',
  'Roumanie', 'Royaume-Uni', 'Russie', 'Rwanda', 'Saint-Christophe-et-Niévès', 'Saint-Marin', 'Saint-Vincent-et-les-Grenadines',
  'Sainte-Lucie', 'Salvador', 'Samoa', 'São Tomé-et-Principe', 'Serbie', 'Seychelles', 'Sierra Leone',
  'Singapour', 'Slovaquie', 'Slovénie', 'Somalie', 'Soudan', 'Soudan du Sud', 'Sri Lanka', 'Suède',
  'Suriname', 'Syrie', 'Tadjikistan', 'Tanzanie', 'Thaïlande', 'Timor oriental', 'Tonga',
  'Trinité-et-Tobago', 'Turkménistan', 'Turquie', 'Tuvalu', 'Ukraine', 'Uruguay', 'Vanuatu',
  'Vatican', 'Venezuela', 'Viêt Nam', 'Yémen', 'Zambie', 'Zimbabwe'
];

const legalEntityTypes = [
  'SARL', 'SA', 'SAS', 'SASU', 'SNC', 'SCS', 'Entreprise Individuelle', 'Auto-entrepreneur',
  'Association', 'Coopérative', 'GIE', 'Autre'
];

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

const currencies = [
  { code: 'MAD', name: 'Dirham Marocain (MAD)' },
  { code: 'GNF', name: 'Franc Guinéen (GNF)' },
  { code: 'EUR', name: 'Euro (EUR)' },
  { code: 'USD', name: 'Dollar Américain (USD)' },
  { code: 'XOF', name: 'Franc CFA (XOF)' },
  { code: 'GBP', name: 'Livre Sterling (GBP)' },
  { code: 'CHF', name: 'Franc Suisse (CHF)' },
  { code: 'CAD', name: 'Dollar Canadien (CAD)' },
  { code: 'CNY', name: 'Yuan Chinois (CNY)' },
  { code: 'JPY', name: 'Yen Japonais (JPY)' },
];

export default function SupplierForm({ supplier, onClose, onSave }: SupplierFormProps) {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [nextSupplierCode, setNextSupplierCode] = useState<string>('');
  const [companyCountry, setCompanyCountry] = useState<string>('Guinée');

  const [formData, setFormData] = useState({
    type: 'company',
    third_party_nature: 'supplier',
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
    rccm: '',
    nif_code: '',
    vat_number: '',
    legal_entity_type: '',
    currency: currency || 'MAD',
    effectifs: '',
    payment_terms: '30',
    payment_method: 'virement',
    notes: '',
    tags: '',
    status: 'client',
    supplier_code: '',
    account_status: 'active'
  });

  useEffect(() => {
    fetchCompanyCountry();
    if (!supplier?.id) {
      generateNextSupplierCode();
    }
    if (supplier) {
      setFormData({
        type: supplier.type || 'company',
        third_party_nature: 'supplier',
        name: supplier.name || '',
        company_name: supplier.company_name || '',
        email: supplier.email || '',
        phone: supplier.phone || '',
        phone_country_code: supplier.phone_country_code || '+224',
        mobile: supplier.mobile || '',
        mobile_country_code: supplier.mobile_country_code || '+224',
        address: supplier.address || '',
        city: supplier.city || '',
        postal_code: supplier.postal_code || '',
        country: supplier.country || 'Guinée',
        website: supplier.website || '',
        rccm: supplier.rccm || '',
        nif_code: supplier.nif_code || '',
        vat_number: supplier.vat_number || '',
        legal_entity_type: supplier.legal_entity_type || '',
        currency: supplier.currency || currency || 'MAD',
        effectifs: supplier.effectifs || '',
        payment_terms: supplier.payment_terms || '30',
        payment_method: supplier.payment_method || 'virement',
        notes: supplier.notes || '',
        tags: supplier.tags || '',
        status: 'client',
        supplier_code: supplier.supplier_code || '',
        account_status: supplier.account_status || 'active'
      });
    }
  }, [supplier]);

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
        const countryCode = getCountryCode(company.country);
        if (!supplier?.id) {
          setFormData(prev => ({
            ...prev,
            country: company.country,
            phone_country_code: countryCode,
            mobile_country_code: countryCode
          }));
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

  const generateNextSupplierCode = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { count } = await supabase
        .from('customers')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profile.company_id)
        .eq('third_party_nature', 'supplier');

      const code = `FOU${String((count || 0) + 1).padStart(5, '0')}`;
      setNextSupplierCode(code);
      setFormData(prev => ({ ...prev, supplier_code: code }));
    } catch (error) {
    }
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

      const supplierData = {
        ...formData,
        company_id: profileData.company_id,
        third_party_nature: 'supplier'
      };

      if (supplier) {
        const { error: updateError } = await supabase
          .from('customers')
          .update(supplierData)
          .eq('id', supplier.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('customers')
          .insert([supplierData]);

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
          {supplier ? 'Modifier le Fournisseur' : 'Nouveau Fournisseur'}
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
              Type de Fournisseur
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
                <div className="flex gap-2">
                  <select
                    value={formData.phone_country_code}
                    onChange={(e) => setFormData({ ...formData, phone_country_code: e.target.value })}
                    className="w-32 px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.country} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="6 00 00 00 00"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Mobile
                </label>
                <div className="flex gap-2">
                  <select
                    value={formData.mobile_country_code}
                    onChange={(e) => setFormData({ ...formData, mobile_country_code: e.target.value })}
                    className="w-32 px-3 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary text-sm"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.country} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={formData.mobile}
                    onChange={(e) => setFormData({ ...formData, mobile: e.target.value })}
                    className="flex-1 px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="6 00 00 00 00"
                  />
                </div>
              </div>

              {!supplier?.id && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Code Fournisseur
                  </label>
                  <input
                    type="text"
                    value={formData.supplier_code || nextSupplierCode}
                    disabled
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg bg-gray-50 text-gray-500"
                    placeholder="Généré automatiquement"
                  />
                </div>
              )}
            </div>
          </div>

          {formData.type === 'company' && (
            <div>
              <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
                <Building2 size={20} className="text-primary" />
                Informations Légales
              </h3>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {getFieldLabel(formData.country || 'Guinea', 'registration')}
                  </label>
                  <input
                    type="text"
                    value={formData.rccm}
                    onChange={(e) => setFormData({ ...formData, rccm: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder={`Ex: ${getFieldLabel(formData.country || 'Guinea', 'registration', true)}`}
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    {getFieldLabel(formData.country || 'Guinea', shouldShowField(formData.country || 'Guinea', 'ice') ? 'ice' : 'tax')}
                  </label>
                  <input
                    type="text"
                    value={formData.nif_code}
                    onChange={(e) => setFormData({ ...formData, nif_code: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder={`Ex: ${getFieldLabel(formData.country || 'Guinea', shouldShowField(formData.country || 'Guinea', 'ice') ? 'ice' : 'tax', true)}`}
                  />
                </div>

                {shouldShowField(formData.country || 'Guinea', 'vat') && (
                  <div>
                    <label className="block text-sm font-semibold text-gray-700 mb-2">
                      {getFieldLabel(formData.country || 'Guinea', 'vat')}
                    </label>
                    <input
                      type="text"
                      value={formData.vat_number}
                      onChange={(e) => setFormData({ ...formData, vat_number: e.target.value })}
                      className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                      placeholder={`Ex: ${getFieldLabel(formData.country || 'Guinea', 'vat', true)}`}
                    />
                  </div>
                )}

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Type d'entité légale
                  </label>
                  <select
                    value={formData.legal_entity_type}
                    onChange={(e) => setFormData({ ...formData, legal_entity_type: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  >
                    <option value="">Sélectionner</option>
                    {legalEntityTypes.map(type => (
                      <option key={type} value={type}>{type}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Effectifs
                  </label>
                  <input
                    type="text"
                    value={formData.effectifs}
                    onChange={(e) => setFormData({ ...formData, effectifs: e.target.value })}
                    className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                    placeholder="Nombre d'employés"
                  />
                </div>
              </div>
            </div>
          )}

          <div>
            <h3 className="text-lg font-bold text-dark mb-4 flex items-center gap-2">
              <DollarSign size={20} className="text-primary" />
              Informations Financières
            </h3>
            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Devise
                </label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  {currencies.map(curr => (
                    <option key={curr.code} value={curr.code}>{curr.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Délai de paiement (jours)
                </label>
                <input
                  type="number"
                  value={formData.payment_terms}
                  onChange={(e) => setFormData({ ...formData, payment_terms: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="30"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Méthode de paiement
                </label>
                <select
                  value={formData.payment_method}
                  onChange={(e) => setFormData({ ...formData, payment_method: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                >
                  <option value="virement">Virement bancaire</option>
                  <option value="cheque">Chèque</option>
                  <option value="cash">Espèces</option>
                  <option value="mobile">Lengo Pay</option>
                  <option value="carte">Carte bancaire</option>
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
                  {countries.map(country => (
                    <option key={country} value={country}>{country}</option>
                  ))}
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
                  Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary/20 focus:border-primary"
                  placeholder="matières premières, international, fiable"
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
                  placeholder="Notes sur le fournisseur, conditions spéciales, historique..."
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
            {loading ? 'Enregistrement...' : supplier ? 'Mettre à jour' : 'Créer le fournisseur'}
          </button>
        </div>
      </form>
    </div>
  );
}
