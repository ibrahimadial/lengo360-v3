import { useState, useEffect } from 'react';
import { Search, Building2, Users, Calendar, Eye, Ban, CheckCircle, Filter, Trash2 } from 'lucide-react';
import { usePersistedState } from '../../hooks/usePersistedState';

interface Company {
  id: string;
  name: string;
  email: string;
  phone: string;
  address: string;
  business_type: string;
  created_at: string;
  user_count?: number;
  subscription_status?: string;
  subscription_plan_name?: string;
  subscription_billing_cycle?: string;
  logo_url?: string;
  modules_count?: number;
  has_products?: boolean;
  has_invoices?: boolean;
}

export default function CompaniesManager() {
  const [companies, setCompanies] = useState<Company[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [selectedCompany, setSelectedCompany] = usePersistedState<Company | null>('platform_selected_company', null);
  const [showDetails, setShowDetails] = usePersistedState<boolean>('platform_show_company_details', false);

  useEffect(() => {
    loadCompanies();
  }, []);

  const loadCompanies = async () => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        return;
      }

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'list'
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        return;
      }

      setCompanies(data.companies || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const updateCompanyStatus = async (companyId: string, newStatus: string) => {
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) return;

      const admin = JSON.parse(adminData);
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'update_status',
          company_id: companyId,
          new_status: newStatus
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert('Erreur lors de la mise à jour du statut');
        return;
      }

      alert('Statut mis à jour avec succès');
      setShowDetails(false);
      loadCompanies();
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const deleteCompany = async (companyId: string, companyName: string) => {
    if (!confirm(`Voulez-vous vraiment supprimer l'entreprise "${companyName}" ?\n\nATTENTION: Cette action supprimera également tous les utilisateurs, données et fichiers associés à cette entreprise. Cette action est IRRÉVERSIBLE.`)) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session administrateur non trouvée');
        return;
      }

      const admin = JSON.parse(adminData);

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-companies`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({
          admin_id: admin.id,
          action: 'delete',
          company_id: companyId
        }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        alert(`Erreur lors de la suppression de l'entreprise:\n${data.error || data.details || 'Erreur inconnue'}`);
        return;
      }

      alert('Entreprise supprimée avec succès');
      setShowDetails(false);
      loadCompanies();
    } catch (error: any) {
      alert(`Erreur lors de la suppression de l'entreprise:\n${error.message || 'Erreur inconnue'}`);
    }
  };

  const filteredCompanies = companies.filter(company => {
    const matchesSearch = company.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                          company.email?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || company.subscription_status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  const getStatusBadge = (status: string) => {
    const badges = {
      'active': { label: 'Actif', class: 'bg-green-100 text-green-800' },
      'trial': { label: 'Essai', class: 'bg-blue-100 text-blue-800' },
      'suspended': { label: 'Suspendu', class: 'bg-orange-100 text-orange-800' },
      'cancelled': { label: 'Annulé', class: 'bg-red-100 text-red-800' },
      'expired': { label: 'Expiré', class: 'bg-red-100 text-red-800' },
      'none': { label: 'Aucun', class: 'bg-gray-100 text-gray-800' }
    };
    return badges[status as keyof typeof badges] || badges.none;
  };

  const calculateProgress = (company: Company): number => {
    let progress = 0;
    const criteria = [
      { check: !!company.name, weight: 10 },
      { check: !!company.email, weight: 10 },
      { check: !!company.phone, weight: 10 },
      { check: !!company.address, weight: 10 },
      { check: !!company.logo_url, weight: 15 },
      { check: (company.user_count || 0) > 0, weight: 15 },
      { check: company.subscription_status === 'active' || company.subscription_status === 'trial', weight: 20 },
      { check: (company.modules_count || 0) > 0, weight: 10 }
    ];

    criteria.forEach(criterion => {
      if (criterion.check) {
        progress += criterion.weight;
      }
    });

    return Math.min(progress, 100);
  };

  const getProgressColor = (progress: number): string => {
    if (progress >= 80) return 'bg-green-500';
    if (progress >= 50) return 'bg-yellow-500';
    if (progress >= 30) return 'bg-orange-500';
    return 'bg-red-500';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une entreprise..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">Actifs</option>
          <option value="trial">En essai</option>
          <option value="suspended">Suspendus</option>
          <option value="cancelled">Annulés</option>
          <option value="expired">Expirés</option>
        </select>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Entreprise
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Type d'activité
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Utilisateurs
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Progression
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-left text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Inscription
                </th>
                <th className="px-6 py-3 text-right text-xs font-bold text-gray-700 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200">
              {filteredCompanies.map((company) => {
                const statusBadge = getStatusBadge(company.subscription_status || 'none');
                const progress = calculateProgress(company);
                const progressColor = getProgressColor(progress);
                return (
                  <tr key={company.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4">
                      <div>
                        <p className="font-semibold text-gray-900">{company.name}</p>
                        <p className="text-sm text-gray-500">{company.email}</p>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-600 capitalize">
                        {company.business_type === 'both' ? 'Produits & Services' :
                         company.business_type === 'products' ? 'Produits' :
                         company.business_type === 'services' ? 'Services' : '-'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2">
                        <Users size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">{company.user_count || 0}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="w-full">
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-xs font-medium text-gray-700">{progress}%</span>
                        </div>
                        <div className="w-full bg-gray-200 rounded-full h-2">
                          <div
                            className={`${progressColor} h-2 rounded-full transition-all duration-300`}
                            style={{ width: `${progress}%` }}
                          ></div>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${statusBadge.class}`}>
                        {statusBadge.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-2 text-sm text-gray-600">
                        <Calendar size={16} className="text-gray-400" />
                        {new Date(company.created_at).toLocaleDateString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 text-right">
                      <button
                        onClick={() => {
                          setSelectedCompany(company);
                          setShowDetails(true);
                        }}
                        className="inline-flex items-center gap-1 px-3 py-1.5 text-sm font-medium text-primary hover:bg-primary/10 rounded-lg transition-colors"
                      >
                        <Eye size={16} />
                        Voir
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {filteredCompanies.length === 0 && (
          <div className="text-center py-12">
            <Building2 className="mx-auto text-gray-400 mb-3" size={48} />
            <p className="text-gray-600">Aucune entreprise trouvée</p>
          </div>
        )}
      </div>

      {showDetails && selectedCompany && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Détails de l'entreprise</h3>
              <button
                onClick={() => {
                  setShowDetails(false);
                }}
                className="text-gray-500 hover:text-gray-700"
              >
                ×
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div>
                <h4 className="text-sm font-bold text-gray-700 uppercase mb-3">Informations générales</h4>
                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm text-gray-600">Nom</p>
                    <p className="font-semibold text-gray-900">{selectedCompany.name}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Email</p>
                    <p className="font-semibold text-gray-900">{selectedCompany.email || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Téléphone</p>
                    <p className="font-semibold text-gray-900">{selectedCompany.phone || '-'}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Type d'activité</p>
                    <p className="font-semibold text-gray-900 capitalize">
                      {selectedCompany.business_type === 'both' ? 'Produits & Services' :
                       selectedCompany.business_type === 'products' ? 'Produits' :
                       selectedCompany.business_type === 'services' ? 'Services' : '-'}
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Nombre d'utilisateurs</p>
                    <p className="font-semibold text-gray-900">{selectedCompany.user_count || 0}</p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Plan d'abonnement</p>
                    <p className="font-semibold text-gray-900">
                      {selectedCompany.subscription_plan_name || 'Aucun'}
                      {selectedCompany.subscription_billing_cycle &&
                        <span className="text-xs text-gray-500 ml-1">({selectedCompany.subscription_billing_cycle === 'monthly' ? 'Mensuel' : 'Annuel'})</span>
                      }
                    </p>
                  </div>
                  <div>
                    <p className="text-sm text-gray-600">Statut de l'abonnement</p>
                    <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${
                      selectedCompany.subscription_status === 'active' ? 'bg-green-100 text-green-800' :
                      selectedCompany.subscription_status === 'trial' ? 'bg-blue-100 text-blue-800' :
                      selectedCompany.subscription_status === 'suspended' ? 'bg-orange-100 text-orange-800' :
                      selectedCompany.subscription_status === 'cancelled' ? 'bg-red-100 text-red-800' :
                      selectedCompany.subscription_status === 'expired' ? 'bg-red-100 text-red-800' :
                      'bg-gray-100 text-gray-800'
                    }`}>
                      {selectedCompany.subscription_status === 'active' ? 'Actif' :
                       selectedCompany.subscription_status === 'trial' ? 'Essai' :
                       selectedCompany.subscription_status === 'suspended' ? 'Suspendu' :
                       selectedCompany.subscription_status === 'cancelled' ? 'Annulé' :
                       selectedCompany.subscription_status === 'expired' ? 'Expiré' : 'Aucun'}
                    </span>
                  </div>
                  <div className="col-span-2">
                    <p className="text-sm text-gray-600">Adresse</p>
                    <p className="font-semibold text-gray-900">{selectedCompany.address || '-'}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-3">
                <div className="flex gap-3">
                  <button
                    onClick={() => updateCompanyStatus(selectedCompany.id, 'suspended')}
                    className="flex-1 px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <Ban size={18} />
                    Suspendre
                  </button>
                  <button
                    onClick={() => updateCompanyStatus(selectedCompany.id, 'active')}
                    className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2"
                  >
                    <CheckCircle size={18} />
                    Activer
                  </button>
                </div>
                <button
                  onClick={() => deleteCompany(selectedCompany.id, selectedCompany.name)}
                  className="w-full px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors flex items-center justify-center gap-2 font-semibold"
                >
                  <Trash2 size={18} />
                  Supprimer définitivement
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
