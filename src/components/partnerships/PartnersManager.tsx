import { useState, useEffect } from 'react';
import { Plus, Users, Search, Building2, Globe, Phone, Mail, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { ALL_COUNTRIES } from '../../utils/countries';

const getCountryFlag = (countryCode: string): string => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

export default function PartnersManager() {
  const [partners, setPartners] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [filteredPartners, setFilteredPartners] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [typeFilter, setTypeFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingPartner, setEditingPartner] = useState<any>(null);
  const [formData, setFormData] = useState({
    customer_id: '',
    partner_type: 'strategic',
    company_name: '',
    contact_person: '',
    email: '',
    phone: '',
    phone_code: '+224',
    website: '',
    address: '',
    city: '',
    country: 'Guinée',
    industry: '',
    status: 'prospecting',
    partnership_start_date: '',
    partnership_end_date: '',
    description: '',
    notes: ''
  });

  useEffect(() => {
    fetchPartners();
  }, []);

  useEffect(() => {
    filterPartners();
  }, [partners, searchTerm, statusFilter, typeFilter]);

  const fetchPartners = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [partnersResult, customersResult] = await Promise.all([
        supabase
          .from('partners')
          .select('*')
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('customers')
          .select('id, company_name, email, phone, address, city')
          .eq('company_id', profile.company_id)
          .order('company_name')
      ]);

      if (partnersResult.error) throw partnersResult.error;
      setPartners(partnersResult.data || []);
      setCustomers(customersResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterPartners = () => {
    let filtered = partners;

    if (searchTerm) {
      filtered = filtered.filter(p =>
        p.company_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.contact_person && p.contact_person.toLowerCase().includes(searchTerm.toLowerCase())) ||
        (p.industry && p.industry.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(p => p.status === statusFilter);
    }

    if (typeFilter !== 'all') {
      filtered = filtered.filter(p => p.partner_type === typeFilter);
    }

    setFilteredPartners(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) throw new Error('Entreprise non trouvée');

      const selectedCustomer = customers.find(c => c.id === formData.customer_id);

      const fullPhone = formData.phone ? `${formData.phone_code}${formData.phone}` : '';

      const partnerData = {
        ...formData,
        company_name: selectedCustomer?.company_name || formData.company_name,
        email: selectedCustomer?.email || formData.email,
        phone: selectedCustomer?.phone || fullPhone,
        address: selectedCustomer?.address || formData.address,
        city: selectedCustomer?.city || formData.city,
        partnership_start_date: formData.partnership_start_date || null,
        partnership_end_date: formData.partnership_end_date || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      delete (partnerData as any).customer_id;
      delete (partnerData as any).phone_code;

      if (editingPartner) {
        const { error } = await supabase
          .from('partners')
          .update(partnerData)
          .eq('id', editingPartner.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('partners')
          .insert([partnerData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingPartner(null);
      resetForm();
      await fetchPartners();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (partner: any) => {
    setEditingPartner(partner);

    let phoneCode = '+224';
    let phoneNumber = partner.phone || '';

    if (partner.phone) {
      const matchingCountry = ALL_COUNTRIES.find(c => partner.phone.startsWith(c.phone_prefix));
      if (matchingCountry) {
        phoneCode = matchingCountry.phone_prefix;
        phoneNumber = partner.phone.substring(matchingCountry.phone_prefix.length);
      }
    }

    setFormData({
      customer_id: '',
      partner_type: partner.partner_type,
      company_name: partner.company_name,
      contact_person: partner.contact_person || '',
      email: partner.email || '',
      phone: phoneNumber,
      phone_code: phoneCode,
      website: partner.website || '',
      address: partner.address || '',
      city: partner.city || '',
      country: partner.country || 'Guinée',
      industry: partner.industry || '',
      status: partner.status,
      partnership_start_date: partner.partnership_start_date || '',
      partnership_end_date: partner.partnership_end_date || '',
      description: partner.description || '',
      notes: partner.notes || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce partenaire ?')) return;

    try {
      const { error } = await supabase
        .from('partners')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchPartners();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      customer_id: '',
      partner_type: 'strategic',
      company_name: '',
      contact_person: '',
      email: '',
      phone: '',
      phone_code: '+224',
      website: '',
      address: '',
      city: '',
      country: 'Guinée',
      industry: '',
      status: 'prospecting',
      partnership_start_date: '',
      partnership_end_date: '',
      description: '',
      notes: ''
    });
  };

  const handleCustomerChange = (customerId: string) => {
    setFormData({ ...formData, customer_id: customerId });
    const selectedCustomer = customers.find(c => c.id === customerId);
    if (selectedCustomer) {
      let phoneCode = '+224';
      let phoneNumber = selectedCustomer.phone || '';

      if (selectedCustomer.phone) {
        const matchingCountry = ALL_COUNTRIES.find(c => selectedCustomer.phone.startsWith(c.phone_prefix));
        if (matchingCountry) {
          phoneCode = matchingCountry.phone_prefix;
          phoneNumber = selectedCustomer.phone.substring(matchingCountry.phone_prefix.length);
        }
      }

      setFormData({
        ...formData,
        customer_id: customerId,
        company_name: selectedCustomer.company_name,
        email: selectedCustomer.email || '',
        phone: phoneNumber,
        phone_code: phoneCode,
        address: selectedCustomer.address || '',
        city: selectedCustomer.city || ''
      });
    }
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      prospecting: 'bg-yellow-100 text-yellow-700',
      negotiation: 'bg-blue-100 text-blue-700',
      active: 'bg-green-100 text-green-700',
      suspended: 'bg-orange-100 text-orange-700',
      terminated: 'bg-gray-100 text-gray-700'
    };
    return colors[status] || colors.prospecting;
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      prospecting: 'Prospection',
      negotiation: 'Négociation',
      active: 'Actif',
      suspended: 'Suspendu',
      terminated: 'Terminé'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      strategic: 'Stratégique',
      commercial: 'Commercial',
      technical: 'Technique',
      financial: 'Financier',
      distribution: 'Distribution'
    };
    return labels[type] || type;
  };

  const stats = {
    total: partners.length,
    active: partners.filter(p => p.status === 'active').length,
    negotiation: partners.filter(p => p.status === 'negotiation').length,
    prospecting: partners.filter(p => p.status === 'prospecting').length
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Partenaires</h2>
          <p className="text-gray-600 mt-1">{filteredPartners.length} partenaires</p>
        </div>
        <button
          onClick={() => {
            setEditingPartner(null);
            resetForm();
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouveau Partenaire
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Users size={24} />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-white/90">Total Partenaires</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Building2 size={24} />
            <span className="text-3xl font-bold">{stats.active}</span>
          </div>
          <p className="text-white/90">Actifs</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Users size={24} />
            <span className="text-3xl font-bold">{stats.negotiation}</span>
          </div>
          <p className="text-white/90">En Négociation</p>
        </div>

        <div className="bg-gradient-to-br from-yellow-500 to-yellow-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Building2 size={24} />
            <span className="text-3xl font-bold">{stats.prospecting}</span>
          </div>
          <p className="text-white/90">Prospection</p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">
              {editingPartner ? 'Modifier le partenaire' : 'Nouveau partenaire'}
            </h3>
            <button onClick={() => { setShowForm(false); setEditingPartner(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Nom de l'entreprise <span className="text-red-500">*</span>
                </label>
                <select
                  required={!editingPartner}
                  value={formData.customer_id}
                  onChange={(e) => handleCustomerChange(e.target.value)}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  disabled={editingPartner !== null}
                >
                  <option value="">Sélectionner une entreprise</option>
                  {customers.map(c => (
                    <option key={c.id} value={c.id}>{c.company_name}</option>
                  ))}
                </select>
                {editingPartner && (
                  <p className="text-xs text-gray-500 mt-1">L'entreprise ne peut pas être modifiée lors de l'édition</p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de partenariat <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.partner_type}
                  onChange={(e) => setFormData({ ...formData, partner_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="strategic">Stratégique</option>
                  <option value="commercial">Commercial</option>
                  <option value="technical">Technique</option>
                  <option value="financial">Financier</option>
                  <option value="distribution">Distribution</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Personne de contact</label>
                <input
                  type="text"
                  value={formData.contact_person}
                  onChange={(e) => setFormData({ ...formData, contact_person: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Téléphone</label>
                <div className="flex gap-2">
                  <select
                    value={formData.phone_code}
                    onChange={(e) => setFormData({ ...formData, phone_code: e.target.value })}
                    className="w-32 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    {ALL_COUNTRIES.map((country) => (
                      <option key={country.code} value={country.phone_prefix}>
                        {getCountryFlag(country.code)} {country.phone_prefix}
                      </option>
                    ))}
                  </select>
                  <input
                    type="tel"
                    value={formData.phone}
                    onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="123456789"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Site web</label>
                <input
                  type="url"
                  value={formData.website}
                  onChange={(e) => setFormData({ ...formData, website: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="https://"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Secteur d'activité</label>
                <select
                  value={formData.industry}
                  onChange={(e) => setFormData({ ...formData, industry: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionner un secteur</option>
                  <option value="Agriculture">Agriculture</option>
                  <option value="Agroalimentaire">Agroalimentaire</option>
                  <option value="Banque et Finance">Banque et Finance</option>
                  <option value="BTP et Construction">BTP et Construction</option>
                  <option value="Commerce et Distribution">Commerce et Distribution</option>
                  <option value="Conseil et Services aux entreprises">Conseil et Services aux entreprises</option>
                  <option value="Éducation et Formation">Éducation et Formation</option>
                  <option value="Énergie et Mines">Énergie et Mines</option>
                  <option value="Hôtellerie et Restauration">Hôtellerie et Restauration</option>
                  <option value="Immobilier">Immobilier</option>
                  <option value="Import-Export">Import-Export</option>
                  <option value="Industrie et Manufacture">Industrie et Manufacture</option>
                  <option value="Logistique et Transport">Logistique et Transport</option>
                  <option value="Média et Communication">Média et Communication</option>
                  <option value="Santé et Pharmaceutique">Santé et Pharmaceutique</option>
                  <option value="Technologies de l'Information">Technologies de l'Information</option>
                  <option value="Télécommunications">Télécommunications</option>
                  <option value="Textile et Habillement">Textile et Habillement</option>
                  <option value="Tourisme et Loisirs">Tourisme et Loisirs</option>
                  <option value="Autre">Autre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="prospecting">Prospection</option>
                  <option value="negotiation">Négociation</option>
                  <option value="active">Actif</option>
                  <option value="suspended">Suspendu</option>
                  <option value="terminated">Terminé</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Ville</label>
                <input
                  type="text"
                  value={formData.city}
                  onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Pays</label>
                <select
                  value={formData.country}
                  onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {ALL_COUNTRIES.map((country) => (
                    <option key={country.code} value={country.name}>
                      {getCountryFlag(country.code)} {country.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
                <input
                  type="date"
                  value={formData.partnership_start_date}
                  onChange={(e) => setFormData({ ...formData, partnership_start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin prévue</label>
                <input
                  type="date"
                  value={formData.partnership_end_date}
                  onChange={(e) => setFormData({ ...formData, partnership_end_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Adresse</label>
                <input
                  type="text"
                  value={formData.address}
                  onChange={(e) => setFormData({ ...formData, address: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                {editingPartner ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditingPartner(null); }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un partenaire..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les types</option>
            <option value="strategic">Stratégique</option>
            <option value="commercial">Commercial</option>
            <option value="technical">Technique</option>
            <option value="financial">Financier</option>
            <option value="distribution">Distribution</option>
          </select>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="prospecting">Prospection</option>
            <option value="negotiation">Négociation</option>
            <option value="active">Actif</option>
            <option value="suspended">Suspendu</option>
            <option value="terminated">Terminé</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredPartners.map((partner) => (
          <div key={partner.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <Building2 size={24} className="text-blue-600" />
                  <h3 className="text-xl font-bold text-gray-900">{partner.company_name}</h3>
                  <span className={`px-3 py-1 text-sm rounded-full font-medium ${getStatusColor(partner.status)}`}>
                    {getStatusLabel(partner.status)}
                  </span>
                  <span className="px-3 py-1 text-sm rounded-full font-medium bg-blue-100 text-blue-700">
                    {getTypeLabel(partner.partner_type)}
                  </span>
                </div>
                {partner.industry && (
                  <p className="text-gray-600 mb-2">{partner.industry}</p>
                )}
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(partner)}
                  className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(partner.id)}
                  className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  Supprimer
                </button>
              </div>
            </div>

            {partner.description && (
              <p className="text-gray-700 mb-4">{partner.description}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
              {partner.contact_person && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Users size={16} />
                  <span>{partner.contact_person}</span>
                </div>
              )}
              {partner.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Mail size={16} />
                  <a href={`mailto:${partner.email}`} className="hover:text-blue-600">{partner.email}</a>
                </div>
              )}
              {partner.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Phone size={16} />
                  <a href={`tel:${partner.phone}`} className="hover:text-blue-600">{partner.phone}</a>
                </div>
              )}
              {partner.website && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Globe size={16} />
                  <a href={partner.website} target="_blank" rel="noopener noreferrer" className="hover:text-blue-600">
                    Site web
                  </a>
                </div>
              )}
              {partner.city && (
                <div className="text-sm text-gray-600">
                  {partner.city}, {partner.country}
                </div>
              )}
            </div>

            {(partner.partnership_start_date || partner.partnership_end_date) && (
              <div className="border-t border-gray-200 pt-4 text-sm text-gray-600">
                {partner.partnership_start_date && (
                  <span>Début: {new Date(partner.partnership_start_date).toLocaleDateString('fr-FR')}</span>
                )}
                {partner.partnership_start_date && partner.partnership_end_date && <span> • </span>}
                {partner.partnership_end_date && (
                  <span>Fin prévue: {new Date(partner.partnership_end_date).toLocaleDateString('fr-FR')}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredPartners.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Users size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun partenaire trouvé</h3>
          <p className="text-gray-600">Commencez par ajouter votre premier partenaire</p>
        </div>
      )}
    </div>
  );
}
