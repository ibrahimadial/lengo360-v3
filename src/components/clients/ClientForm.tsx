import { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { getFieldLabel, shouldShowField } from '../../utils/countryLabels';
import { countryCodes, getCountryCode } from '../../utils/countryCodes';

interface Client {
  id?: string;
  name: string;
  email: string;
  phone: string;
  phone_country_code: string;
  mobile_country_code: string;
  company_name: string;
  address: string;
  po_box: string;
  city: string;
  postal_code: string;
  country: string;
  website: string;
  notes: string;
  contact_person: string;
  type: 'individual' | 'company';
  status: 'prospect' | 'client' | 'inactive';
  rccm: string;
  nif_code: string;
  vat_number: string;
  legal_entity_type: string;
  currency: string;
  effectifs: number | string;
  logo_url: string;
  client_code: string;
  supplier_code: string;
  sales_rep: string;
  third_party_nature: 'client' | 'supplier' | 'both' | 'prospect' | 'client_prospect';
  account_status: 'active' | 'inactive' | 'suspended';
  ice: string;
}

interface ClientFormProps {
  client?: Client;
  onClose: () => void;
  onSave: () => void;
}

const countries = [
  'Afghanistan', 'Afrique du Sud', 'Albanie', 'Algérie', 'Allemagne', 'Andorre', 'Angola', 'Antigua-et-Barbuda',
  'Arabie Saoudite', 'Argentine', 'Arménie', 'Australie', 'Autriche', 'Azerbaïdjan', 'Bahamas', 'Bahreïn',
  'Bangladesh', 'Barbade', 'Belgique', 'Belize', 'Bénin', 'Bhoutan', 'Biélorussie', 'Birmanie', 'Bolivie',
  'Bosnie-Herzégovine', 'Botswana', 'Brésil', 'Brunei', 'Bulgarie', 'Burkina Faso', 'Burundi', 'Cambodge',
  'Cameroun', 'Canada', 'Cap-Vert', 'Centrafrique', 'Chili', 'Chine', 'Chypre', 'Colombie', 'Comores',
  'Congo', 'Corée du Nord', 'Corée du Sud', 'Costa Rica', 'Côte d\'Ivoire', 'Croatie', 'Cuba', 'Danemark',
  'Djibouti', 'Dominique', 'Égypte', 'Émirats Arabes Unis', 'Équateur', 'Érythrée', 'Espagne', 'Estonie',
  'Eswatini', 'États-Unis', 'Éthiopie', 'Fidji', 'Finlande', 'France', 'Gabon', 'Gambie', 'Géorgie', 'Ghana',
  'Grèce', 'Grenade', 'Guatemala', 'Guinée', 'Guinée équatoriale', 'Guinée-Bissau', 'Guyana', 'Haïti',
  'Honduras', 'Hongrie', 'Inde', 'Indonésie', 'Irak', 'Iran', 'Irlande', 'Islande', 'Israël', 'Italie',
  'Jamaïque', 'Japon', 'Jordanie', 'Kazakhstan', 'Kenya', 'Kirghizistan', 'Kiribati', 'Koweït', 'Laos',
  'Lesotho', 'Lettonie', 'Liban', 'Liberia', 'Libye', 'Liechtenstein', 'Lituanie', 'Luxembourg', 'Macédoine du Nord',
  'Madagascar', 'Malaisie', 'Malawi', 'Maldives', 'Mali', 'Malte', 'Maroc', 'Maurice', 'Mauritanie', 'Mexique',
  'Micronésie', 'Moldavie', 'Monaco', 'Mongolie', 'Monténégro', 'Mozambique', 'Namibie', 'Nauru', 'Népal',
  'Nicaragua', 'Niger', 'Nigeria', 'Norvège', 'Nouvelle-Zélande', 'Oman', 'Ouganda', 'Ouzbékistan', 'Pakistan',
  'Palaos', 'Palestine', 'Panama', 'Papouasie-Nouvelle-Guinée', 'Paraguay', 'Pays-Bas', 'Pérou', 'Philippines',
  'Pologne', 'Portugal', 'Qatar', 'République Démocratique du Congo', 'République Dominicaine', 'République Tchèque',
  'Roumanie', 'Royaume-Uni', 'Russie', 'Rwanda', 'Saint-Christophe-et-Niévès', 'Saint-Marin', 'Saint-Vincent-et-les-Grenadines',
  'Sainte-Lucie', 'Salvador', 'Samoa', 'São Tomé-et-Principe', 'Sénégal', 'Serbie', 'Seychelles', 'Sierra Leone',
  'Singapour', 'Slovaquie', 'Slovénie', 'Somalie', 'Soudan', 'Soudan du Sud', 'Sri Lanka', 'Suède', 'Suisse',
  'Suriname', 'Syrie', 'Tadjikistan', 'Tanzanie', 'Tchad', 'Thaïlande', 'Timor oriental', 'Togo', 'Tonga',
  'Trinité-et-Tobago', 'Tunisie', 'Turkménistan', 'Turquie', 'Tuvalu', 'Ukraine', 'Uruguay', 'Vanuatu',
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
  { code: 'GNF', name: 'Franc Guinéen (GNF)' },
  { code: 'MAD', name: 'Dirham Marocain (MAD)' },
  { code: 'EUR', name: 'Euro (EUR)' },
  { code: 'USD', name: 'Dollar Américain (USD)' },
  { code: 'XOF', name: 'Franc CFA BCEAO (XOF)' },
  { code: 'XAF', name: 'Franc CFA BEAC (XAF)' },
  { code: 'GBP', name: 'Livre Sterling (GBP)' },
  { code: 'CHF', name: 'Franc Suisse (CHF)' },
  { code: 'CAD', name: 'Dollar Canadien (CAD)' },
  { code: 'CNY', name: 'Yuan Chinois (CNY)' },
  { code: 'JPY', name: 'Yen Japonais (JPY)' },
  { code: 'TND', name: 'Dinar Tunisien (TND)' },
  { code: 'DZD', name: 'Dinar Algérien (DZD)' },
  { code: 'EGP', name: 'Livre Égyptienne (EGP)' },
  { code: 'SAR', name: 'Riyal Saoudien (SAR)' },
  { code: 'AED', name: 'Dirham des Émirats (AED)' },
  { code: 'CDF', name: 'Franc Congolais (CDF)' },
];

const COUNTRY_CURRENCY_MAP: Record<string, string> = {
  'Maroc': 'MAD',
  'Guinée': 'GNF',
  'Sénégal': 'XOF',
  'Mali': 'XOF',
  "Côte d'Ivoire": 'XOF',
  'Burkina Faso': 'XOF',
  'Bénin': 'XOF',
  'Niger': 'XOF',
  'Togo': 'XOF',
  'France': 'EUR',
  'Belgique': 'EUR',
  'Allemagne': 'EUR',
  'Espagne': 'EUR',
  'Italie': 'EUR',
  'Portugal': 'EUR',
  'Pays-Bas': 'EUR',
  'Luxembourg': 'EUR',
  'Autriche': 'EUR',
  'Irlande': 'EUR',
  'Finlande': 'EUR',
  'Grèce': 'EUR',
  'États-Unis': 'USD',
  'Canada': 'CAD',
  'Royaume-Uni': 'GBP',
  'Suisse': 'CHF',
  'Chine': 'CNY',
  'Japon': 'JPY',
  'Tunisie': 'TND',
  'Algérie': 'DZD',
  'Égypte': 'EGP',
  'Arabie Saoudite': 'SAR',
  'Émirats Arabes Unis': 'AED',
  'Congo': 'XAF',
  'République Démocratique du Congo': 'CDF',
  'Gabon': 'XAF',
  'Cameroun': 'XAF',
  'Tchad': 'XAF',
  'Centrafrique': 'XAF',
};

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  email: string | null;
  position: string | null;
}

export default function ClientForm({ client, onClose, onSave }: ClientFormProps) {
  const { currency: companyCurrency } = useCompanyCurrency();
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [nextClientCode, setNextClientCode] = useState<string>('');
  const [companyCountry, setCompanyCountry] = useState<string>('Maroc');
  const [formData, setFormData] = useState<Client>({
    name: '',
    email: '',
    phone: '',
    phone_country_code: '+224',
    mobile_country_code: '+224',
    company_name: '',
    address: '',
    po_box: '',
    city: '',
    postal_code: '',
    country: 'Maroc',
    website: '',
    notes: '',
    contact_person: '',
    type: 'individual',
    status: 'client',
    rccm: '',
    nif_code: '',
    vat_number: '',
    legal_entity_type: '',
    currency: 'MAD',
    effectifs: '',
    logo_url: '',
    client_code: '',
    supplier_code: '',
    sales_rep: '',
    third_party_nature: 'client',
    account_status: 'active',
    ice: '',
    ...client,
  });

  useEffect(() => {
    fetchSalesReps();
    fetchCompanyCountry();
    if (!client?.id) {
      generateNextClientCode();
    }
  }, []);

  useEffect(() => {
    if (!client?.id && companyCountry) {
      const defaultCurrency = COUNTRY_CURRENCY_MAP[companyCountry] || companyCurrency || 'MAD';
      setFormData(prev => ({
        ...prev,
        country: companyCountry,
        currency: defaultCurrency
      }));
    }
  }, [companyCountry, companyCurrency, client?.id]);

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
        if (!client?.id) {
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

  const generateNextClientCode = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: existingClients } = await supabase
        .from('customers')
        .select('client_code')
        .eq('company_id', profile.company_id)
        .not('client_code', 'is', null)
        .order('client_code', { ascending: false })
        .limit(1);

      let nextNumber = 1;
      if (existingClients && existingClients.length > 0) {
        const lastCode = existingClients[0].client_code;
        const match = lastCode?.match(/CLI(\d+)/);
        if (match) {
          nextNumber = parseInt(match[1], 10) + 1;
        }
      }

      const code = `CLI${String(nextNumber).padStart(5, '0')}`;
      setNextClientCode(code);
    } catch (error) {
    }
  };

  const fetchSalesReps = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, email, position')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;

    if (name === 'country') {
      const currency = COUNTRY_CURRENCY_MAP[value] || companyCurrency || 'MAD';
      setFormData(prev => ({ ...prev, [name]: value, currency }));
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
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

    try {
      let { data: profile } = await supabase
        .from('profiles')
        .select('company_id, first_name, last_name')
        .eq('id', user?.id)
        .maybeSingle();

      let companyId = profile?.company_id;

      if (!companyId) {
        const fullName = `${profile?.first_name || ''} ${profile?.last_name || ''}`.trim() || 'Mon Entreprise';
        const { data: newCompany, error: companyError } = await supabase
          .from('companies')
          .insert([{ name: fullName }])
          .select()
          .single();

        if (companyError) throw companyError;

        companyId = newCompany.id;

        const { error: updateError } = await supabase
          .from('profiles')
          .update({ company_id: companyId })
          .eq('id', user?.id);

        if (updateError) throw updateError;
      }

      let clientCode = formData.client_code;
      let supplierCode = formData.supplier_code;

      if (!client?.id && !clientCode) {
        const { data: existingClients } = await supabase
          .from('customers')
          .select('client_code')
          .eq('company_id', companyId)
          .not('client_code', 'is', null)
          .order('client_code', { ascending: false })
          .limit(1);

        let nextNumber = 1;
        if (existingClients && existingClients.length > 0) {
          const lastCode = existingClients[0].client_code;
          const match = lastCode?.match(/CLI(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1], 10) + 1;
          }
        }

        clientCode = `CLI${String(nextNumber).padStart(5, '0')}`;
      }

      if (!client?.id && !supplierCode && (formData.third_party_nature === 'supplier' || formData.third_party_nature === 'both')) {
        const { data: existingSuppliers } = await supabase
          .from('customers')
          .select('supplier_code')
          .eq('company_id', companyId)
          .not('supplier_code', 'is', null)
          .order('supplier_code', { ascending: false })
          .limit(1);

        let nextNumber = 1;
        if (existingSuppliers && existingSuppliers.length > 0) {
          const lastCode = existingSuppliers[0].supplier_code;
          const match = lastCode?.match(/FOUR(\d+)/);
          if (match) {
            nextNumber = parseInt(match[1], 10) + 1;
          }
        }

        supplierCode = `FOUR${String(nextNumber).padStart(5, '0')}`;
      }

      const baseData = {
        name: formData.name,
        email: formData.email,
        phone: formData.phone || null,
        phone_country_code: formData.phone_country_code || '+224',
        mobile: null,
        mobile_country_code: formData.mobile_country_code || '+224',
        company_name: formData.company_name || null,
        address: formData.address || null,
        po_box: formData.po_box || null,
        city: formData.city || null,
        postal_code: formData.postal_code || null,
        country: formData.country,
        website: formData.website || null,
        notes: formData.notes || null,
        contact_person: formData.contact_person || null,
        type: formData.type,
        rccm: formData.rccm || null,
        nif_code: formData.nif_code || null,
        vat_number: formData.vat_number || null,
        legal_entity_type: formData.legal_entity_type || null,
        currency: formData.currency,
        logo_url: formData.logo_url || null,
        third_party_nature: formData.third_party_nature,
        account_status: formData.account_status,
        company_id: companyId,
        status: 'client',
        sales_rep: formData.sales_rep && formData.sales_rep !== '' ? formData.sales_rep : null,
        effectifs: formData.effectifs ? parseInt(String(formData.effectifs), 10) : null,
        ice: formData.ice || null,
      };

      if (formData.third_party_nature === 'prospect' || formData.third_party_nature === 'client_prospect') {
        const prospectData = {
          ...baseData,
          status: formData.third_party_nature === 'prospect' ? 'prospect' : 'client',
          client_code: clientCode,
          supplier_code: null,
        };

        const { error: prospectError } = await supabase
          .from('customers')
          .insert([prospectData]);

        if (prospectError) {
          throw prospectError;
        }
      } else {
        if (client?.id) {
          const { error } = await supabase
            .from('customers')
            .update(baseData)
            .eq('id', client.id);

          if (error) {
            throw error;
          }
        } else {
          const insertData = {
            ...baseData,
            client_code: clientCode,
            supplier_code: supplierCode || null,
          };

          const { error } = await supabase
            .from('customers')
            .insert([insertData]);

          if (error) {
            throw error;
          }
        }
      }

      await onSave();
      onClose();
    } catch (error: any) {
      const errorMessage = error?.message || 'Erreur inconnue';
      alert(`Erreur lors de la sauvegarde du client: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl w-full max-w-3xl max-h-[90vh] overflow-hidden">
        <div className="flex items-center justify-between p-6 bg-primary">
          <h2 className="text-2xl font-black text-white">
            {client ? 'Modifier le client' : 'Nouveau client'}
          </h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-primary/80 rounded-lg transition-colors text-white"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto max-h-[calc(90vh-140px)]">
          <div className="space-y-6">
            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Type de client <span className="text-red-500">*</span>
                </label>
                <select
                  name="type"
                  value={formData.type}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="individual">Particulier</option>
                  <option value="company">Entreprise</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Nature de tiers <span className="text-red-500">*</span>
                </label>
                <select
                  name="third_party_nature"
                  value={formData.third_party_nature}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="client">Client</option>
                  <option value="prospect">Prospect</option>
                  <option value="client_prospect">Client/Prospect</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  État du compte <span className="text-red-500">*</span>
                </label>
                <select
                  name="account_status"
                  value={formData.account_status}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="active">Actif</option>
                  <option value="inactive">Inactif</option>
                  <option value="suspended">Suspendu</option>
                </select>
              </div>
            </div>

            {!client?.id && nextClientCode && (
              <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <span className="text-blue-600 font-bold text-lg">#</span>
                  </div>
                  <div className="flex-1">
                    <p className="text-sm text-gray-600 mb-1">Code client (généré automatiquement)</p>
                    <p className="text-xl font-black text-primary">{nextClientCode}</p>
                  </div>
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  {formData.type === 'individual' ? 'Nom complet' : 'Nom du contact principal'} <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  name="name"
                  value={formData.name}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder={formData.type === 'individual' ? 'Ex: Jean Dupont' : 'Ex: Marie Martin'}
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Commercial / Responsable
                </label>
                <select
                  name="sales_rep"
                  value={formData.sales_rep}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  <option value="">Aucun responsable assigné</option>
                  {employees.map((emp) => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} {emp.position ? `- ${emp.position}` : ''}
                    </option>
                  ))}
                </select>
                {employees.length === 0 && (
                  <p className="text-xs text-gray-500 mt-1">
                    Aucun salarié disponible. Ajoutez des salariés dans le module RH.
                  </p>
                )}
              </div>
            </div>

            {formData.type === 'company' && (
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-dark mb-2">
                    Nom de l'entreprise
                  </label>
                  <input
                    type="text"
                    name="company_name"
                    value={formData.company_name}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Ex: ABC Corporation"
                  />
                </div>

                <div>
                  <label className="block text-sm font-semibold text-dark mb-2">
                    Personne de contact
                  </label>
                  <input
                    type="text"
                    name="contact_person"
                    value={formData.contact_person}
                    onChange={handleChange}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Ex: Marie Martin"
                  />
                </div>
              </div>
            )}

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Adresse
                </label>
                <input
                  type="text"
                  name="address"
                  value={formData.address}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="123 Rue de la Paix"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Boîte Postale
                </label>
                <input
                  type="text"
                  name="po_box"
                  value={formData.po_box}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="BP 1247"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Pays <span className="text-red-500">*</span>
                </label>
                <select
                  name="country"
                  value={formData.country}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {countries.map((country) => (
                    <option key={country} value={country}>
                      {country}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Ville {formData.type === 'company' && <span className="text-red-500">*</span>}
                </label>
                {CITIES_BY_COUNTRY[formData.country] ? (
                  <select
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    required={formData.type === 'company'}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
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
                    name="city"
                    value={formData.city}
                    onChange={handleChange}
                    required={formData.type === 'company'}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="Entrez le nom de la ville"
                  />
                )}
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Code postal
                </label>
                <input
                  type="text"
                  name="postal_code"
                  value={formData.postal_code}
                  onChange={handleChange}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="Ex: 20000"
                />
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Email <span className="text-red-500">*</span>
                </label>
                <input
                  type="email"
                  name="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  placeholder="exemple@email.com"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Téléphone {formData.type === 'company' && <span className="text-red-500">*</span>}
                </label>
                <div className="flex gap-2">
                  <select
                    name="phone_country_code"
                    value={formData.phone_country_code}
                    onChange={handleChange}
                    className="w-32 px-3 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 text-sm"
                  >
                    {countryCodes.map((country) => (
                      <option key={country.country} value={country.code}>
                        {country.flag} {country.code}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    name="phone"
                    value={formData.phone}
                    onChange={handleChange}
                    required={formData.type === 'company'}
                    className="flex-1 px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                    placeholder="6 00 00 00 00"
                  />
                </div>
              </div>
            </div>

            <div className="grid md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-dark mb-2">
                  Devise {formData.type === 'company' && <span className="text-red-500">*</span>}
                </label>
                <select
                  name="currency"
                  value={formData.currency}
                  onChange={handleChange}
                  required={formData.type === 'company'}
                  className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                >
                  {currencies.map((curr) => (
                    <option key={curr.code} value={curr.code}>
                      {curr.name}
                    </option>
                  ))}
                </select>
              </div>

              {formData.type === 'company' && (
                <div>
                  <label className="block text-sm font-semibold text-dark mb-2">
                    Type d'entité légale <span className="text-red-500">*</span>
                  </label>
                  <select
                    name="legal_entity_type"
                    value={formData.legal_entity_type}
                    onChange={handleChange}
                    required={formData.type === 'company'}
                    className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                  >
                    <option value="">Sélectionnez un type</option>
                    {legalEntityTypes.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                </div>
              )}
            </div>

            {formData.type === 'company' && (
              <>
                <div className={`grid ${shouldShowField(formData.country, 'ice') ? 'md:grid-cols-2' : 'md:grid-cols-1'} gap-4`}>
                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      {getFieldLabel(formData.country, 'registration')}
                    </label>
                    <input
                      type="text"
                      name="rccm"
                      value={formData.rccm}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder={`Ex: ${getFieldLabel(formData.country, 'registration', true)}`}
                    />
                  </div>

                  {shouldShowField(formData.country, 'ice') && (
                    <div>
                      <label className="block text-sm font-semibold text-dark mb-2">
                        {getFieldLabel(formData.country, 'ice')}
                      </label>
                      <input
                        type="text"
                        name="ice"
                        value={formData.ice}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder={`Ex: ${getFieldLabel(formData.country, 'ice', true)}`}
                        maxLength={15}
                      />
                    </div>
                  )}
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  {shouldShowField(formData.country, 'vat') && (
                    <div>
                      <label className="block text-sm font-semibold text-dark mb-2">
                        {getFieldLabel(formData.country, 'vat')}
                      </label>
                      <input
                        type="text"
                        name="vat_number"
                        value={formData.vat_number}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder={`Ex: ${getFieldLabel(formData.country, 'vat', true)}`}
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      Effectifs
                    </label>
                    <input
                      type="number"
                      name="effectifs"
                      value={formData.effectifs}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="Ex: 50"
                      min="0"
                    />
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      Site web
                    </label>
                    <input
                      type="url"
                      name="website"
                      value={formData.website}
                      onChange={handleChange}
                      className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                      placeholder="https://exemple.com"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-semibold text-dark mb-2">
                      Logo de l'entreprise (URL)
                    </label>
                    <div className="space-y-3">
                      <input
                        type="url"
                        name="logo_url"
                        value={formData.logo_url}
                        onChange={handleChange}
                        className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20"
                        placeholder="https://exemple.com/logo.png"
                      />
                      {formData.logo_url && (
                        <div className="flex items-center gap-3">
                          <img
                            src={formData.logo_url}
                            alt="Logo"
                            className="w-16 h-16 object-contain border border-gray-200 rounded-lg"
                            onError={(e) => {
                              e.currentTarget.style.display = 'none';
                            }}
                          />
                        </div>
                      )}
                      <p className="text-xs text-gray-500">
                        Entrez l'URL publique d'un logo (JPG, PNG, SVG)
                      </p>
                    </div>
                  </div>
                </div>
              </>
            )}

            <div>
              <label className="block text-sm font-semibold text-dark mb-2">
                Notes
              </label>
              <textarea
                name="notes"
                value={formData.notes}
                onChange={handleChange}
                rows={4}
                className="w-full px-4 py-2 border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20 resize-none"
                placeholder="Informations supplémentaires..."
              />
            </div>
          </div>

          <div className="flex gap-3 mt-6 pt-6 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-2 border border-gray-200 rounded-lg hover:bg-gray-50 transition-colors font-semibold"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-1 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold flex items-center justify-center gap-2"
            >
              {loading ? (
                <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <Save size={20} />
                  {client ? 'Mettre à jour' : 'Enregistrer'}
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
