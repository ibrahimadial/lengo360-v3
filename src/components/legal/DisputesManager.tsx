import { useState, useEffect } from 'react';
import { AlertTriangle, CheckCircle, DollarSign, Eye, Plus, Scale, Search, Trash2, X, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface DisputesManagerProps {
  initialStatus?: string;
}

export default function DisputesManager({ initialStatus }: DisputesManagerProps) {
  const { currency } = useCompanyCurrency();
  const [disputes, setDisputes] = useState<any[]>([]);
  const [filteredDisputes, setFilteredDisputes] = useState<any[]>([]);
  const [lawFirms, setLawFirms] = useState<any[]>([]);
  const [consultants, setConsultants] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus || 'all');
  const [showForm, setShowForm] = useState(false);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userRole, setUserRole] = useState<string>('');
  const [isSuperAdmin, setIsSuperAdmin] = useState(false);
  const [deletionRequests, setDeletionRequests] = useState<any[]>([]);
  const [showDeletionRequestsModal, setShowDeletionRequestsModal] = useState(false);
  const [formData, setFormData] = useState({
    reference: '',
    title: '',
    description: '',
    dispute_type: 'commercial',
    status: 'new',
    opposing_party: '',
    amount_claimed: '',
    amount_awarded: '',
    currency: 'GNF',
    start_date: new Date().toISOString().split('T')[0],
    hearing_date: '',
    resolution_date: '',
    court_name: '',
    case_number: '',
    law_firm_id: '',
    consultant_id: '',
    notes: ''
  });

  useEffect(() => {
    fetchCurrentUser();
    fetchDisputes();
    fetchDeletionRequests();
  }, []);

  useEffect(() => {
    setStatusFilter(initialStatus || 'all');
  }, [initialStatus]);

  useEffect(() => {
    filterDisputes();
  }, [disputes, searchTerm, statusFilter]);

  const fetchCurrentUser = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('*, role:roles(name)')
        .eq('id', user.id)
        .maybeSingle();

      if (profile) {
        setCurrentUser(profile);
        const roleName = profile.role?.name || '';
        setUserRole(roleName);
        setIsSuperAdmin(roleName === 'Super Admin' || roleName === 'Super Administrateur');
      }
    } catch (error: any) {
    }
  };

  const fetchDeletionRequests = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('dispute_deletion_requests')
        .select(`
          *,
          dispute:disputes(reference, title),
          requester:profiles!dispute_deletion_requests_requested_by_fkey(first_name, last_name)
        `)
        .eq('company_id', profile.company_id)
        .eq('status', 'pending')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDeletionRequests(data || []);
    } catch (error: any) {
    }
  };

  const fetchDisputes = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [disputesResult, firmsResult, consultantsResult] = await Promise.all([
        supabase
          .from('disputes')
          .select(`
            *,
            law_firm:law_firms(name),
            consultant:legal_consultants(first_name, last_name)
          `)
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('law_firms')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .order('name'),
        supabase
          .from('legal_consultants')
          .select('id, first_name, last_name')
          .eq('company_id', profile.company_id)
          .order('last_name')
      ]);

      if (disputesResult.error) throw disputesResult.error;
      setDisputes(disputesResult.data || []);
      setLawFirms(firmsResult.data || []);
      setConsultants(consultantsResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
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

      const disputeData = {
        ...formData,
        amount_claimed: formData.amount_claimed ? parseFloat(formData.amount_claimed) : null,
        amount_awarded: formData.amount_awarded ? parseFloat(formData.amount_awarded) : null,
        hearing_date: formData.hearing_date || null,
        resolution_date: formData.resolution_date || null,
        law_firm_id: formData.law_firm_id || null,
        consultant_id: formData.consultant_id || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      const { error } = await supabase
        .from('disputes')
        .insert([disputeData]);

      if (error) throw error;

      setShowForm(false);
      setFormData({
        reference: '',
        title: '',
        description: '',
        dispute_type: 'commercial',
        status: 'new',
        opposing_party: '',
        amount_claimed: '',
        amount_awarded: '',
        currency: 'GNF',
        start_date: new Date().toISOString().split('T')[0],
        hearing_date: '',
        resolution_date: '',
        court_name: '',
        case_number: '',
        law_firm_id: '',
        consultant_id: '',
        notes: ''
      });
      await fetchDisputes();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDeleteDispute = async (disputeId: string, disputeTitle: string) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le litige "${disputeTitle}" ?`)) {
      return;
    }

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) throw new Error('Entreprise non trouvée');

      if (isSuperAdmin) {
        // Super Admin peut supprimer directement
        const { error: deleteError } = await supabase
          .from('disputes')
          .delete()
          .eq('id', disputeId);

        if (deleteError) throw deleteError;

        // Notifier le Responsable juridique et le DG
        const { data: profiles } = await supabase
          .from('profiles')
          .select('id, role:roles(name)')
          .eq('company_id', profile.company_id);

        if (profiles) {
          const notifications = profiles
            .filter(p => p.id && p.id !== user.id && p.role?.name && ['Responsable juridique', 'DG', 'Directeur Général'].includes(p.role.name))
            .map(p => ({
              user_id: p.id,
              title: 'Litige supprimé par un administrateur',
              message: `Le litige "${disputeTitle}" a été supprimé par un administrateur.`,
              type: 'info',
              company_id: profile.company_id,
              metadata: { dispute_id: disputeId }
            }));

          if (notifications.length > 0) {
            await supabase.from('notifications').insert(notifications);
          }
        }

        alert('Litige supprimé avec succès');
        fetchDisputes();
      } else {
        // Utilisateur normal crée une demande de suppression
        const { error: requestError } = await supabase
          .from('dispute_deletion_requests')
          .insert([{
            dispute_id: disputeId,
            company_id: profile.company_id,
            requested_by: user.id,
            status: 'pending'
          }]);

        if (requestError) throw requestError;

        alert('Demande de suppression envoyée. Elle nécessite l\'approbation du Responsable juridique et du DG.');
        fetchDeletionRequests();
      }
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleApproveDeletion = async (requestId: string, disputeId: string, isLegalManager: boolean) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const updateData: any = {};

      if (isLegalManager) {
        updateData.legal_manager_approved = true;
        updateData.legal_manager_approved_by = user.id;
        updateData.legal_manager_approved_at = new Date().toISOString();
      } else {
        updateData.dg_approved = true;
        updateData.dg_approved_by = user.id;
        updateData.dg_approved_at = new Date().toISOString();
      }

      const { error } = await supabase
        .from('dispute_deletion_requests')
        .update(updateData)
        .eq('id', requestId);

      if (error) throw error;

      alert('Validation enregistrée');
      fetchDeletionRequests();
      fetchDisputes();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleRejectDeletion = async (requestId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir rejeter cette demande de suppression ?')) {
      return;
    }

    try {
      const { error } = await supabase
        .from('dispute_deletion_requests')
        .update({ status: 'rejected' })
        .eq('id', requestId);

      if (error) throw error;

      alert('Demande de suppression rejetée');
      fetchDeletionRequests();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const filterDisputes = () => {
    let filtered = disputes;

    if (searchTerm) {
      filtered = filtered.filter(d =>
        d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.reference.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(d => d.status === statusFilter);
    }

    setFilteredDisputes(filtered.slice(0, 10));
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      new: 'bg-blue-100 text-blue-700',
      in_progress: 'bg-yellow-100 text-yellow-700',
      settled: 'bg-green-100 text-green-700',
      won: 'bg-green-500 text-white',
      lost: 'bg-red-500 text-white',
      closed: 'bg-gray-100 text-gray-700'
    };
    return colors[status] || colors.new;
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      new: 'Nouveau',
      in_progress: 'En cours',
      settled: 'Réglé',
      won: 'Gagné',
      lost: 'Perdu',
      closed: 'Fermé'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      commercial: 'Commercial',
      labor: 'Travail',
      contractual: 'Contractuel',
      intellectual_property: 'Propriété intellectuelle',
      other: 'Autre'
    };
    return labels[type] || type;
  };

  const stats = {
    total: disputes.length,
    inProgress: disputes.filter(d => d.status === 'in_progress').length,
    won: disputes.filter(d => d.status === 'won').length,
    totalClaimed: disputes.reduce((sum, d) => sum + parseFloat(d.amount_claimed || 0), 0)
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Litiges</h2>
          <p className="text-gray-600 mt-1">10 derniers litiges</p>
        </div>
        <div className="flex gap-3">
          {deletionRequests.length > 0 && (userRole === 'Responsable juridique' || userRole === 'DG' || userRole === 'Directeur Général') && (
            <button
              onClick={() => setShowDeletionRequestsModal(true)}
              className="px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg flex items-center gap-2 font-medium relative"
            >
              <AlertTriangle size={20} />
              Demandes de suppression
              <span className="absolute -top-2 -right-2 bg-red-500 text-white text-xs font-bold rounded-full w-6 h-6 flex items-center justify-center">
                {deletionRequests.length}
              </span>
            </button>
          )}
          <button
            onClick={() => setShowForm(!showForm)}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
          >
            <Plus size={20} />
            Nouveau Litige
          </button>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">Nouveau Litige</h3>
            <button onClick={() => setShowForm(false)} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
                  placeholder="LIT-2024-001"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de litige <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.dispute_type}
                  onChange={(e) => setFormData({ ...formData, dispute_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="commercial">Commercial</option>
                  <option value="labor">Travail</option>
                  <option value="contractual">Contractuel</option>
                  <option value="intellectual_property">Propriété intellectuelle</option>
                  <option value="other">Autre</option>
                </select>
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

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Partie adverse <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.opposing_party}
                  onChange={(e) => setFormData({ ...formData, opposing_party: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="new">Nouveau</option>
                  <option value="in_progress">En cours</option>
                  <option value="settled">Réglé</option>
                  <option value="won">Gagné</option>
                  <option value="lost">Perdu</option>
                  <option value="closed">Fermé</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant réclamé</label>
                <input
                  type="number"
                  value={formData.amount_claimed}
                  onChange={(e) => setFormData({ ...formData, amount_claimed: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Montant obtenu</label>
                <input
                  type="number"
                  value={formData.amount_awarded}
                  onChange={(e) => setFormData({ ...formData, amount_awarded: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date de début <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date d'audience</label>
                <input
                  type="date"
                  value={formData.hearing_date}
                  onChange={(e) => setFormData({ ...formData, hearing_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de résolution</label>
                <input
                  type="date"
                  value={formData.resolution_date}
                  onChange={(e) => setFormData({ ...formData, resolution_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Tribunal</label>
                <input
                  type="text"
                  value={formData.court_name}
                  onChange={(e) => setFormData({ ...formData, court_name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Numéro d'affaire</label>
                <input
                  type="text"
                  value={formData.case_number}
                  onChange={(e) => setFormData({ ...formData, case_number: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Cabinet juridique</label>
                <select
                  value={formData.law_firm_id}
                  onChange={(e) => setFormData({ ...formData, law_firm_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun</option>
                  {lawFirms.map(f => (
                    <option key={f.id} value={f.id}>{f.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Avocat</label>
                <select
                  value={formData.consultant_id}
                  onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun</option>
                  {consultants.map(c => (
                    <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                  ))}
                </select>
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
              <textarea
                value={formData.notes}
                onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                Enregistrer
              </button>
              <button
                type="button"
                onClick={() => setShowForm(false)}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Scale size={24} />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-white/90">Total Litiges</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <AlertTriangle size={24} />
            <span className="text-3xl font-bold">{stats.inProgress}</span>
          </div>
          <p className="text-white/90">En Cours</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <Scale size={24} />
            <span className="text-3xl font-bold">{stats.won}</span>
          </div>
          <p className="text-white/90">Gagnés</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <DollarSign size={24} />
            <span className="text-2xl font-bold">{(stats.totalClaimed / 1000000).toFixed(1)}M</span>
          </div>
          <p className="text-white/90">Montant Réclamé</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un litige..."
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
            <option value="new">Nouveau</option>
            <option value="in_progress">En cours</option>
            <option value="settled">Réglé</option>
            <option value="won">Gagné</option>
            <option value="lost">Perdu</option>
            <option value="closed">Fermé</option>
          </select>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-200">
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Référence</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Titre</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Type</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Statut</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Partie adverse</th>
                <th className="px-6 py-4 text-right text-sm font-semibold text-gray-900">Montant réclamé</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Date de début</th>
                <th className="px-6 py-4 text-left text-sm font-semibold text-gray-900">Audience</th>
                <th className="px-6 py-4 text-center text-sm font-semibold text-gray-900">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredDisputes.map((dispute) => (
                <tr key={dispute.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-2">
                      <Eye size={16} className="text-gray-400" />
                      <span className="text-sm font-medium text-gray-900">{dispute.reference}</span>
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm font-medium text-gray-900">{dispute.title}</div>
                    {dispute.description && (
                      <div className="text-xs text-gray-500 mt-1 truncate max-w-xs">{dispute.description}</div>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">{getTypeLabel(dispute.dispute_type)}</span>
                  </td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex px-3 py-1 text-xs rounded-full font-medium ${getStatusColor(dispute.status)}`}>
                      {getStatusLabel(dispute.status)}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    <div className="text-sm text-gray-900">{dispute.opposing_party || 'N/A'}</div>
                    {dispute.court_name && (
                      <div className="text-xs text-gray-500 mt-1">{dispute.court_name}</div>
                    )}
                  </td>
                  <td className="px-6 py-4 text-right">
                    {dispute.amount_claimed ? (
                      <div>
                        <div className="text-sm font-semibold text-red-600">
                          {parseFloat(dispute.amount_claimed).toLocaleString('fr-FR')} {dispute.currency}
                        </div>
                        {dispute.amount_awarded && (
                          <div className="text-xs text-green-600 mt-1">
                            Obtenu: {parseFloat(dispute.amount_awarded).toLocaleString('fr-FR')}
                          </div>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4">
                    <span className="text-sm text-gray-600">
                      {new Date(dispute.start_date).toLocaleDateString('fr-FR')}
                    </span>
                  </td>
                  <td className="px-6 py-4">
                    {dispute.hearing_date ? (
                      <div>
                        <div className="text-sm text-gray-900">
                          {new Date(dispute.hearing_date).toLocaleDateString('fr-FR')}
                        </div>
                        {dispute.case_number && (
                          <div className="text-xs text-gray-500 mt-1">{dispute.case_number}</div>
                        )}
                      </div>
                    ) : (
                      <span className="text-sm text-gray-400">-</span>
                    )}
                  </td>
                  <td className="px-6 py-4 text-center">
                    <button
                      onClick={() => handleDeleteDispute(dispute.id, dispute.title)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                      title="Supprimer le litige"
                    >
                      <Trash2 size={18} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {filteredDisputes.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Scale size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun litige trouvé</h3>
          <p className="text-gray-600">Aucun litige enregistré</p>
        </div>
      )}

      {showDeletionRequestsModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200 flex justify-between items-center">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Demandes de suppression de litiges</h3>
                <p className="text-sm text-gray-600 mt-1">{deletionRequests.length} demande(s) en attente</p>
              </div>
              <button
                onClick={() => setShowDeletionRequestsModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                {deletionRequests.map((request) => (
                  <div key={request.id} className="bg-white border border-gray-200 rounded-xl p-6">
                    <div className="flex justify-between items-start mb-4">
                      <div>
                        <h4 className="text-lg font-bold text-gray-900">{request.dispute?.title}</h4>
                        <p className="text-sm text-gray-600">Référence: {request.dispute?.reference}</p>
                        <p className="text-sm text-gray-500 mt-2">
                          Demandé par: {request.requester?.first_name} {request.requester?.last_name}
                        </p>
                        <p className="text-xs text-gray-400 mt-1">
                          Le {new Date(request.created_at).toLocaleDateString('fr-FR')} à {new Date(request.created_at).toLocaleTimeString('fr-FR')}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-2 gap-4 mb-4">
                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          {request.legal_manager_approved ? (
                            <CheckCircle size={20} className="text-green-600" />
                          ) : (
                            <XCircle size={20} className="text-gray-400" />
                          )}
                          <span className="font-medium text-gray-900">Responsable juridique</span>
                        </div>
                        {request.legal_manager_approved ? (
                          <p className="text-sm text-green-600">
                            Approuvé le {new Date(request.legal_manager_approved_at).toLocaleDateString('fr-FR')}
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500">En attente de validation</p>
                        )}
                      </div>

                      <div className="bg-gray-50 p-4 rounded-lg">
                        <div className="flex items-center gap-2 mb-2">
                          {request.dg_approved ? (
                            <CheckCircle size={20} className="text-green-600" />
                          ) : (
                            <XCircle size={20} className="text-gray-400" />
                          )}
                          <span className="font-medium text-gray-900">Directeur Général</span>
                        </div>
                        {request.dg_approved ? (
                          <p className="text-sm text-green-600">
                            Approuvé le {new Date(request.dg_approved_at).toLocaleDateString('fr-FR')}
                          </p>
                        ) : (
                          <p className="text-sm text-gray-500">En attente de validation</p>
                        )}
                      </div>
                    </div>

                    {(userRole === 'Responsable juridique' || userRole === 'DG' || userRole === 'Directeur Général') && (
                      <div className="flex gap-3">
                        {userRole === 'Responsable juridique' && !request.legal_manager_approved && (
                          <button
                            onClick={() => handleApproveDeletion(request.id, request.dispute_id, true)}
                            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                          >
                            <CheckCircle size={18} />
                            Approuver (Responsable juridique)
                          </button>
                        )}

                        {(userRole === 'DG' || userRole === 'Directeur Général') && !request.dg_approved && (
                          <button
                            onClick={() => handleApproveDeletion(request.id, request.dispute_id, false)}
                            className="flex-1 px-4 py-2 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center justify-center gap-2"
                          >
                            <CheckCircle size={18} />
                            Approuver (DG)
                          </button>
                        )}

                        <button
                          onClick={() => handleRejectDeletion(request.id)}
                          className="px-4 py-2 bg-red-600 hover:bg-red-700 text-white rounded-lg font-medium flex items-center gap-2"
                        >
                          <XCircle size={18} />
                          Rejeter
                        </button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex justify-end">
              <button
                onClick={() => setShowDeletionRequestsModal(false)}
                className="px-6 py-2 bg-gray-600 hover:bg-gray-700 text-white rounded-lg font-medium"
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
