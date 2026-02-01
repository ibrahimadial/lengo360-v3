import { useState, useEffect } from 'react';
import { Plus, Target, Search, TrendingUp, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function PartnershipOpportunitiesManager() {
  const { currency } = useCompanyCurrency();
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [filteredOpportunities, setFilteredOpportunities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingOpportunity, setEditingOpportunity] = useState<any>(null);
  const [formData, setFormData] = useState({
    partner_id: '',
    reference: '',
    title: '',
    description: '',
    opportunity_type: 'collaboration',
    estimated_value: '',
    currency: currency,
    probability: '50',
    status: 'identified',
    expected_close_date: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterOpportunities();
  }, [opportunities, searchTerm, statusFilter]);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [opportunitiesResult, partnersResult] = await Promise.all([
        supabase
          .from('partnership_opportunities')
          .select(`
            *,
            partner:partners(company_name)
          `)
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('partners')
          .select('id, company_name')
          .eq('company_id', profile.company_id)
          .order('company_name')
      ]);

      if (opportunitiesResult.error) throw opportunitiesResult.error;
      setOpportunities(opportunitiesResult.data || []);
      setPartners(partnersResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterOpportunities = () => {
    let filtered = opportunities;

    if (searchTerm) {
      filtered = filtered.filter(o =>
        o.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        o.reference.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(o => o.status === statusFilter);
    }

    setFilteredOpportunities(filtered);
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

      const opportunityData = {
        ...formData,
        partner_id: formData.partner_id || null,
        estimated_value: formData.estimated_value ? parseFloat(formData.estimated_value) : null,
        probability: parseInt(formData.probability),
        expected_close_date: formData.expected_close_date || null,
        company_id: profile.company_id,
        responsible_person: user.id,
        created_by: user.id
      };

      if (editingOpportunity) {
        const { error } = await supabase
          .from('partnership_opportunities')
          .update(opportunityData)
          .eq('id', editingOpportunity.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('partnership_opportunities')
          .insert([opportunityData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingOpportunity(null);
      resetForm();
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (opportunity: any) => {
    setEditingOpportunity(opportunity);
    setFormData({
      partner_id: opportunity.partner_id || '',
      reference: opportunity.reference,
      title: opportunity.title,
      description: opportunity.description || '',
      opportunity_type: opportunity.opportunity_type,
      estimated_value: opportunity.estimated_value || '',
      currency: opportunity.currency,
      probability: opportunity.probability.toString(),
      status: opportunity.status,
      expected_close_date: opportunity.expected_close_date || '',
      notes: opportunity.notes || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette opportunité ?')) return;

    try {
      const { error } = await supabase
        .from('partnership_opportunities')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      partner_id: '',
      reference: '',
      title: '',
      description: '',
      opportunity_type: 'collaboration',
      estimated_value: '',
      currency: currency,
      probability: '50',
      status: 'identified',
      expected_close_date: '',
      notes: ''
    });
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      identified: 'bg-gray-100 text-gray-700',
      evaluation: 'bg-blue-100 text-blue-700',
      proposal: 'bg-yellow-100 text-yellow-700',
      negotiation: 'bg-orange-100 text-orange-700',
      approved: 'bg-green-100 text-green-700',
      rejected: 'bg-red-100 text-red-700',
      implemented: 'bg-purple-100 text-purple-700'
    };
    return colors[status] || colors.identified;
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      identified: 'Identifiée',
      evaluation: 'En évaluation',
      proposal: 'Proposition envoyée',
      negotiation: 'Négociation',
      approved: 'Approuvée',
      rejected: 'Rejetée',
      implemented: 'Mise en œuvre'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      joint_venture: 'Coentreprise',
      distribution: 'Distribution',
      technology_transfer: 'Transfert de technologie',
      investment: 'Investissement',
      collaboration: 'Collaboration'
    };
    return labels[type] || type;
  };

  const getProbabilityColor = (prob: number) => {
    if (prob >= 75) return 'text-green-600';
    if (prob >= 50) return 'text-yellow-600';
    if (prob >= 25) return 'text-orange-600';
    return 'text-red-600';
  };

  const stats = {
    total: opportunities.length,
    active: opportunities.filter(o => ['evaluation', 'proposal', 'negotiation'].includes(o.status)).length,
    approved: opportunities.filter(o => o.status === 'approved').length,
    totalValue: opportunities.filter(o => o.estimated_value && o.status !== 'rejected').reduce((sum, o) => sum + parseFloat(o.estimated_value || 0), 0)
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Opportunités de Partenariat</h2>
          <p className="text-gray-600 mt-1">{filteredOpportunities.length} opportunités</p>
        </div>
        <button
          onClick={() => {
            setEditingOpportunity(null);
            resetForm();
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouvelle Opportunité
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Target size={24} />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-white/90">Total Opportunités</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp size={24} />
            <span className="text-3xl font-bold">{stats.active}</span>
          </div>
          <p className="text-white/90">En Cours</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Target size={24} />
            <span className="text-3xl font-bold">{stats.approved}</span>
          </div>
          <p className="text-white/90">Approuvées</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <TrendingUp size={24} />
            <span className="text-2xl font-bold">{(stats.totalValue / 1000000).toFixed(1)}M</span>
          </div>
          <p className="text-white/90">Valeur Potentielle</p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">
              {editingOpportunity ? 'Modifier l\'opportunité' : 'Nouvelle opportunité'}
            </h3>
            <button onClick={() => { setShowForm(false); setEditingOpportunity(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Partenaire</label>
                <select
                  value={formData.partner_id}
                  onChange={(e) => setFormData({ ...formData, partner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun (opportunité générale)</option>
                  {partners.map(p => (
                    <option key={p.id} value={p.id}>{p.company_name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Référence <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.reference}
                  onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="OPP-2024-001"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d'opportunité <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.opportunity_type}
                  onChange={(e) => setFormData({ ...formData, opportunity_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="collaboration">Collaboration</option>
                  <option value="joint_venture">Coentreprise</option>
                  <option value="distribution">Distribution</option>
                  <option value="technology_transfer">Transfert de technologie</option>
                  <option value="investment">Investissement</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="identified">Identifiée</option>
                  <option value="evaluation">En évaluation</option>
                  <option value="proposal">Proposition envoyée</option>
                  <option value="negotiation">Négociation</option>
                  <option value="approved">Approuvée</option>
                  <option value="rejected">Rejetée</option>
                  <option value="implemented">Mise en œuvre</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valeur estimée</label>
                <input
                  type="number"
                  value={formData.estimated_value}
                  onChange={(e) => setFormData({ ...formData, estimated_value: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Devise</label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value={currency}>{currency}</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Probabilité de succès (%) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  max="100"
                  value={formData.probability}
                  onChange={(e) => setFormData({ ...formData, probability: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de clôture prévue</label>
                <input
                  type="date"
                  value={formData.expected_close_date}
                  onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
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
                {editingOpportunity ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditingOpportunity(null); }}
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
              placeholder="Rechercher une opportunité..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="identified">Identifiée</option>
            <option value="evaluation">En évaluation</option>
            <option value="proposal">Proposition envoyée</option>
            <option value="negotiation">Négociation</option>
            <option value="approved">Approuvée</option>
            <option value="rejected">Rejetée</option>
            <option value="implemented">Mise en œuvre</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredOpportunities.map((opportunity) => (
          <div key={opportunity.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-gray-900">{opportunity.title}</h3>
                  <span className={`px-3 py-1 text-sm rounded-full font-medium ${getStatusColor(opportunity.status)}`}>
                    {getStatusLabel(opportunity.status)}
                  </span>
                  <span className="px-3 py-1 text-sm rounded-full font-medium bg-blue-100 text-blue-700">
                    {getTypeLabel(opportunity.opportunity_type)}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="font-medium">{opportunity.reference}</span>
                  {opportunity.partner && (
                    <>
                      <span>•</span>
                      <span>{opportunity.partner.company_name}</span>
                    </>
                  )}
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => handleEdit(opportunity)}
                  className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(opportunity.id)}
                  className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  Supprimer
                </button>
              </div>
            </div>

            {opportunity.description && (
              <p className="text-gray-700 mb-4">{opportunity.description}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {opportunity.estimated_value && (
                <div className="text-sm">
                  <span className="text-gray-600">Valeur estimée: </span>
                  <span className="font-bold text-green-600">
                    {parseFloat(opportunity.estimated_value).toLocaleString('fr-FR')} {opportunity.currency}
                  </span>
                </div>
              )}
              <div className="text-sm">
                <span className="text-gray-600">Probabilité: </span>
                <span className={`font-bold ${getProbabilityColor(opportunity.probability)}`}>
                  {opportunity.probability}%
                </span>
              </div>
              {opportunity.expected_close_date && (
                <div className="text-sm">
                  <span className="text-gray-600">Clôture prévue: </span>
                  <span className="font-medium">{new Date(opportunity.expected_close_date).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      {filteredOpportunities.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Target size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune opportunité trouvée</h3>
          <p className="text-gray-600">Commencez par identifier votre première opportunité</p>
        </div>
      )}
    </div>
  );
}
