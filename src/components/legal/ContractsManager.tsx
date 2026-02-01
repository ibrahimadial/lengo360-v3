import { useState, useEffect } from 'react';
import { Plus, FileText, Search, Filter, Calendar, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import ContractForm from './ContractForm';

interface ContractsManagerProps {
  initialStatus?: string;
}

export default function ContractsManager({ initialStatus }: ContractsManagerProps) {
  const [contracts, setContracts] = useState<any[]>([]);
  const [filteredContracts, setFilteredContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState(initialStatus || 'all');
  const [showForm, setShowForm] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);
  const [stats, setStats] = useState({
    total: 0,
    active: 0,
    expiringSoon: 0,
    totalValue: 0
  });

  useEffect(() => {
    fetchContracts();
  }, []);

  useEffect(() => {
    if (initialStatus) {
      setStatusFilter(initialStatus);
    }
  }, [initialStatus]);

  useEffect(() => {
    filterContracts();
    calculateStats();
  }, [contracts, searchTerm, statusFilter]);

  const fetchContracts = async () => {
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
        .from('contracts')
        .select(`
          *,
          law_firm:law_firms(name),
          consultant:legal_consultants(first_name, last_name)
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setContracts(data || []);
    } catch (error: any) {
      alert(error.message);
    } finally {
      setLoading(false);
    }
  };

  const filterContracts = () => {
    let filtered = contracts;

    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.reference.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    setFilteredContracts(filtered);
  };

  const calculateStats = () => {
    const today = new Date();
    const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);

    const active = contracts.filter(c => c.status === 'active').length;
    const expiringSoon = contracts.filter(c => {
      if (c.status !== 'active' || !c.end_date) return false;
      const endDate = new Date(c.end_date);
      return endDate <= thirtyDaysLater && endDate >= today;
    }).length;

    const totalValue = contracts
      .filter(c => c.status === 'active')
      .reduce((sum, c) => sum + parseFloat(c.amount || 0), 0);

    setStats({
      total: contracts.length,
      active,
      expiringSoon,
      totalValue
    });
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      draft: 'bg-gray-100 text-gray-700',
      active: 'bg-green-100 text-green-700',
      completed: 'bg-blue-100 text-blue-700',
      terminated: 'bg-red-100 text-red-700',
      archived: 'bg-gray-100 text-gray-500'
    };
    return colors[status] || colors.draft;
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      draft: 'Brouillon',
      active: 'En cours',
      completed: 'Terminé',
      terminated: 'Résilié',
      archived: 'Archivé'
    };
    return labels[status] || status;
  };

  const getTypeLabel = (type: string) => {
    const labels: any = {
      commercial: 'Commercial',
      employment: 'Emploi',
      service: 'Service',
      partnership: 'Partenariat',
      nda: 'NDA',
      lease: 'Bail',
      other: 'Autre'
    };
    return labels[type] || type;
  };

  const isExpiringSoon = (contract: any) => {
    if (contract.status !== 'active' || !contract.end_date) return false;
    const today = new Date();
    const endDate = new Date(contract.end_date);
    const thirtyDaysLater = new Date(today.getTime() + 30 * 24 * 60 * 60 * 1000);
    return endDate <= thirtyDaysLater && endDate >= today;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  if (showForm) {
    return (
      <ContractForm
        contract={editingContract}
        onSave={() => {
          setShowForm(false);
          setEditingContract(null);
          fetchContracts();
        }}
        onCancel={() => {
          setShowForm(false);
          setEditingContract(null);
        }}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Contrats</h2>
          <p className="text-gray-600 mt-1">{filteredContracts.length} contrats</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouveau Contrat
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-white/90">Total Contrats</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-3xl font-bold">{stats.active}</span>
          </div>
          <p className="text-white/90">Contrats Actifs</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <AlertCircle size={24} />
            <span className="text-3xl font-bold">{stats.expiringSoon}</span>
          </div>
          <p className="text-white/90">Expirent Bientôt</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-2xl font-bold">{(stats.totalValue / 1000000).toFixed(1)}M</span>
          </div>
          <p className="text-white/90">Valeur Active</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4 shadow-sm">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un contrat..."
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
            <option value="draft">Brouillon</option>
            <option value="active">En cours</option>
            <option value="completed">Terminés</option>
            <option value="terminated">Résiliés</option>
            <option value="archived">Archivés</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredContracts.map((contract) => (
          <div key={contract.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-gray-900">{contract.title}</h3>
                  <span className={`px-3 py-1 text-sm rounded-full ${getStatusColor(contract.status)}`}>
                    {getStatusLabel(contract.status)}
                  </span>
                  {isExpiringSoon(contract) && (
                    <span className="px-3 py-1 text-sm bg-orange-100 text-orange-700 rounded-full flex items-center gap-1">
                      <AlertCircle size={14} />
                      Expire bientôt
                    </span>
                  )}
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="font-medium">{contract.reference}</span>
                  <span>•</span>
                  <span>{getTypeLabel(contract.contract_type)}</span>
                  {contract.amount && (
                    <>
                      <span>•</span>
                      <span className="font-semibold text-blue-600">
                        {parseFloat(contract.amount).toLocaleString('fr-FR')} {contract.currency}
                      </span>
                    </>
                  )}
                </div>
              </div>
            </div>

            {contract.description && (
              <p className="text-gray-700 mb-4">{contract.description}</p>
            )}

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              {contract.start_date && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} />
                  <span>Début: {new Date(contract.start_date).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
              {contract.end_date && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} />
                  <span>Fin: {new Date(contract.end_date).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
              {contract.signing_date && (
                <div className="flex items-center gap-2 text-sm text-gray-600">
                  <Calendar size={16} />
                  <span>Signé: {new Date(contract.signing_date).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
            </div>

            {(contract.law_firm || contract.consultant) && (
              <div className="flex items-center gap-4 text-sm text-gray-600 border-t border-gray-200 pt-4">
                {contract.law_firm && (
                  <span>Cabinet: {contract.law_firm.name}</span>
                )}
                {contract.consultant && (
                  <span>Consultant: {contract.consultant.first_name} {contract.consultant.last_name}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredContracts.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun contrat trouvé</h3>
          <p className="text-gray-600">Commencez par créer votre premier contrat</p>
        </div>
      )}
    </div>
  );
}
