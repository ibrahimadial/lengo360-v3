import { useState, useEffect } from 'react';
import { Plus, DollarSign, TrendingUp, Eye, Edit2, Trash2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import ModificationHistory from '../common/ModificationHistory';

export default function OpportunitiesManager() {
  const { currency } = useCompanyCurrency();
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [filterStage, setFilterStage] = useState('all');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [viewingOpp, setViewingOpp] = useState<any | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    contact_id: '',
    description: '',
    value: '',
    stage: 'prospecting',
    probability: 10,
    expected_close_date: '',
    source: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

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

      const [oppsResult, contactsResult] = await Promise.all([
        supabase
          .from('crm_opportunities')
          .select('*, contact:crm_contacts!inner(*)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .order('created_at', { ascending: false }),
        supabase
          .from('crm_contacts')
          .select('id, first_name, last_name, organization')
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform')
          .order('first_name')
      ]);

      setOpportunities(oppsResult.data || []);
      setContacts(contactsResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (editingId) {
        const { error } = await supabase
          .from('crm_opportunities')
          .update({
            name: formData.name,
            title: formData.name,
            contact_id: formData.contact_id || null,
            description: formData.description,
            value: parseFloat(formData.value),
            stage: formData.stage,
            probability: formData.probability,
            expected_close_date: formData.expected_close_date || null,
            source: formData.source,
            updated_by: user.id
          })
          .eq('id', editingId);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('crm_opportunities')
          .insert([{
            name: formData.name,
            title: formData.name,
            contact_id: formData.contact_id || null,
            description: formData.description,
            value: parseFloat(formData.value),
            stage: formData.stage,
            probability: formData.probability,
            expected_close_date: formData.expected_close_date || null,
            source: formData.source,
            company_id: profile.company_id,
            created_by: employee?.id || null
          }]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingId(null);
      setFormData({
        name: '',
        contact_id: '',
        description: '',
        value: '',
        stage: 'prospecting',
        probability: 10,
        expected_close_date: '',
        source: ''
      });
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (opp: any) => {
    setFormData({
      name: opp.name,
      contact_id: opp.contact_id || '',
      description: opp.description || '',
      value: opp.value?.toString() || '',
      stage: opp.stage,
      probability: opp.probability,
      expected_close_date: opp.expected_close_date || '',
      source: opp.source || ''
    });
    setEditingId(opp.id);
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette opportunité ?')) return;

    try {
      const { error } = await supabase
        .from('crm_opportunities')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const updateStage = async (id: string, stage: string) => {
    try {
      const probability: any = {
        prospecting: 10,
        qualification: 25,
        proposal: 50,
        negotiation: 75,
        closed_won: 100,
        closed_lost: 0
      };

      const { error } = await supabase
        .from('crm_opportunities')
        .update({ stage, probability: probability[stage] })
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
    }
  };

  const getStageColor = (stage: string) => {
    const colors: any = {
      prospecting: 'bg-gray-100 text-gray-700',
      qualification: 'bg-blue-100 text-blue-700',
      proposal: 'bg-yellow-100 text-yellow-700',
      negotiation: 'bg-orange-100 text-orange-700',
      closed_won: 'bg-green-100 text-green-700',
      closed_lost: 'bg-red-100 text-red-700'
    };
    return colors[stage] || colors.prospecting;
  };

  const getStageLabel = (stage: string) => {
    const labels: any = {
      prospecting: 'Prospection',
      qualification: 'Qualification',
      proposal: 'Proposition',
      negotiation: 'Négociation',
      closed_won: 'Gagné',
      closed_lost: 'Perdu'
    };
    return labels[stage] || stage;
  };

  const filteredOpportunities = filterStage === 'all'
    ? opportunities
    : opportunities.filter(opp => opp.stage === filterStage);

  const totalValue = filteredOpportunities.reduce((sum, opp) => sum + (parseFloat(opp.value) || 0), 0);
  const weightedValue = filteredOpportunities.reduce((sum, opp) =>
    sum + (parseFloat(opp.value) || 0) * (opp.probability / 100), 0
  );

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Pipeline des Opportunités</h2>
          <p className="text-gray-600 mt-1">{filteredOpportunities.length} opportunités actives</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouvelle Opportunité
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign size={24} />
            <span className="text-sm opacity-90">Valeur Totale</span>
          </div>
          <p className="text-3xl font-bold">{totalValue.toLocaleString('fr-FR')} {currency}</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp size={24} />
            <span className="text-sm opacity-90">Valeur Pondérée</span>
          </div>
          <p className="text-3xl font-bold">{weightedValue.toLocaleString('fr-FR')} {currency}</p>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp size={24} />
            <span className="text-sm opacity-90">Taux de Conversion</span>
          </div>
          <p className="text-3xl font-bold">
            {opportunities.length > 0
              ? Math.round((opportunities.filter(o => o.stage === 'closed_won').length / opportunities.length) * 100)
              : 0}%
          </p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">
            {editingId ? 'Modifier l\'opportunité' : 'Nouvelle Opportunité'}
          </h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Contact</label>
                <select
                  value={formData.contact_id}
                  onChange={(e) => setFormData({ ...formData, contact_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                >
                  <option value="">Sélectionner un contact</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name} {c.organization && `(${c.organization})`}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valeur ({currency}) *</label>
                <input
                  type="number"
                  required
                  value={formData.value}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de clôture prévue</label>
                <input
                  type="date"
                  value={formData.expected_close_date}
                  onChange={(e) => setFormData({ ...formData, expected_close_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Source</label>
                <input
                  type="text"
                  value={formData.source}
                  onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                  placeholder="Référence, Site web, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex gap-4">
              <button
                type="submit"
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                {editingId ? 'Enregistrer' : 'Créer l\'opportunité'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingId(null);
                  setFormData({
                    name: '',
                    contact_id: '',
                    description: '',
                    value: '',
                    stage: 'prospecting',
                    probability: 10,
                    expected_close_date: '',
                    source: ''
                  });
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <select
          value={filterStage}
          onChange={(e) => setFilterStage(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
        >
          <option value="all">Toutes les étapes</option>
          <option value="prospecting">Prospection</option>
          <option value="qualification">Qualification</option>
          <option value="proposal">Proposition</option>
          <option value="negotiation">Négociation</option>
          <option value="closed_won">Gagné</option>
          <option value="closed_lost">Perdu</option>
        </select>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Nom</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Contact</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Valeur</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Étape</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Probabilité</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date de clôture</th>
                <th className="px-6 py-3 text-center text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredOpportunities.map((opp) => (
                <tr key={opp.id} className="hover:bg-gray-50">
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="font-medium text-gray-900">{opp.name}</div>
                    {opp.source && <div className="text-sm text-gray-500">{opp.source}</div>}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    {opp.contact ? (
                      <div className="text-sm text-gray-900">
                        {opp.contact.first_name} {opp.contact.last_name}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-semibold text-blue-600">
                      {parseFloat(opp.value || 0).toLocaleString('fr-FR')} {currency}
                    </div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <span className={`px-3 py-1 text-xs rounded-full ${getStageColor(opp.stage)}`}>
                      {getStageLabel(opp.stage)}
                    </span>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm text-gray-900">{opp.probability}%</div>
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                    {opp.expected_close_date ? new Date(opp.expected_close_date).toLocaleDateString('fr-FR') : '-'}
                  </td>
                  <td className="px-6 py-4 whitespace-nowrap text-center">
                    <div className="flex items-center justify-center gap-2">
                      <button
                        onClick={() => setViewingOpp(opp)}
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                        title="Voir"
                      >
                        <Eye size={18} />
                      </button>
                      <button
                        onClick={() => handleEdit(opp)}
                        className="p-2 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                        title="Modifier"
                      >
                        <Edit2 size={18} />
                      </button>
                      <button
                        onClick={() => handleDelete(opp.id)}
                        className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                        title="Supprimer"
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredOpportunities.length === 0 && (
          <div className="text-center py-12 text-gray-500">
            Aucune opportunité trouvée
          </div>
        )}
      </div>

      {viewingOpp && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Détails de l'opportunité</h3>
              <button
                onClick={() => setViewingOpp(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>
            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-2xl font-bold text-gray-900 mb-2">{viewingOpp.name}</h4>
                <span className={`px-3 py-1 text-sm rounded-full ${getStageColor(viewingOpp.stage)}`}>
                  {getStageLabel(viewingOpp.stage)}
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Valeur</label>
                  <p className="text-2xl font-bold text-blue-600">
                    {parseFloat(viewingOpp.value || 0).toLocaleString('fr-FR')} {currency}
                  </p>
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Probabilité</label>
                  <p className="text-lg font-semibold text-gray-900">{viewingOpp.probability}%</p>
                </div>
              </div>

              {viewingOpp.contact && (
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Contact</label>
                  <p className="text-gray-900">
                    {viewingOpp.contact.first_name} {viewingOpp.contact.last_name}
                  </p>
                  {viewingOpp.contact.organization && (
                    <p className="text-sm text-gray-600">{viewingOpp.contact.organization}</p>
                  )}
                </div>
              )}

              {viewingOpp.description && (
                <div>
                  <label className="block text-sm font-medium text-gray-500 mb-1">Description</label>
                  <p className="text-gray-900">{viewingOpp.description}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {viewingOpp.expected_close_date && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Date de clôture prévue</label>
                    <p className="text-gray-900">
                      {new Date(viewingOpp.expected_close_date).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                )}
                {viewingOpp.source && (
                  <div>
                    <label className="block text-sm font-medium text-gray-500 mb-1">Source</label>
                    <p className="text-gray-900">{viewingOpp.source}</p>
                  </div>
                )}
              </div>

              {/* Historique des modifications */}
              <div className="mt-6">
                <ModificationHistory
                  tableName="crm_opportunities"
                  recordId={viewingOpp.id}
                  showCompact={true}
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-500 mb-2">Changer l'étape</label>
                <div className="flex flex-wrap gap-2">
                  {['prospecting', 'qualification', 'proposal', 'negotiation', 'closed_won', 'closed_lost'].map(stage => (
                    <button
                      key={stage}
                      onClick={() => {
                        updateStage(viewingOpp.id, stage);
                        setViewingOpp({ ...viewingOpp, stage });
                      }}
                      className={`px-3 py-1 text-sm rounded ${
                        viewingOpp.stage === stage
                          ? 'bg-blue-600 text-white'
                          : 'bg-gray-100 hover:bg-gray-200 text-gray-700'
                      }`}
                    >
                      {getStageLabel(stage)}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
