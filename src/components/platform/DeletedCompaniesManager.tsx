import { useState, useEffect } from 'react';
import { Search, Building2, Calendar, RotateCcw, Trash2, AlertCircle, Users, FileText, FileCheck, Mail, Phone } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface DeletedCompany {
  id: string;
  original_company_id: string;
  company_data: {
    name: string;
    email: string;
    phone: string;
    business_type: string;
  };
  deleted_at: string;
  deletion_reason: string;
  related_users_count: number;
  related_data_summary: {
    users_count: number;
    customers_count: number;
    invoices_count: number;
    quotes_count: number;
  };
  can_restore: boolean;
  restored_at: string | null;
}

export default function DeletedCompaniesManager() {
  const [deletedCompanies, setDeletedCompanies] = useState<DeletedCompany[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showOnlyRestorable, setShowOnlyRestorable] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedCompanies, setSelectedCompanies] = useState<string[]>([]);
  const itemsPerPage = 5;

  useEffect(() => {
    loadDeletedCompanies();
  }, [showOnlyRestorable]);

  const loadDeletedCompanies = async () => {
    try {
      let query = supabase
        .from('deleted_companies')
        .select('*')
        .order('deleted_at', { ascending: false });

      if (showOnlyRestorable) {
        query = query.eq('can_restore', true).is('restored_at', null);
      }

      const { data, error } = await query;

      if (error) throw error;
      setDeletedCompanies(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const restoreCompany = async (archiveId: string, companyName: string) => {
    if (!confirm(`Voulez-vous vraiment restaurer l'entreprise "${companyName}" ?\n\nCela recréera l'entreprise dans le système.`)) {
      return;
    }

    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        alert('Session administrateur non trouvée');
        return;
      }

      const admin = JSON.parse(adminData);

      const { data, error } = await supabase
        .rpc('restore_company_from_archive', {
          p_archive_id: archiveId,
          p_restored_by: admin.user_id
        });

      if (error) throw error;

      if (data?.success) {
        alert('Entreprise restaurée avec succès !');
        loadDeletedCompanies();
      } else {
        alert(`Erreur: ${data?.error || 'Impossible de restaurer l\'entreprise'}`);
      }
    } catch (error: any) {
      alert(`Erreur lors de la restauration:\n${error.message}`);
    }
  };

  const permanentlyDeleteCompany = async (archiveId: string, companyName: string) => {
    if (!confirm(`⚠️ ATTENTION : Cette action est irréversible !\n\nVoulez-vous vraiment supprimer définitivement l'entreprise "${companyName}" ?\n\nToutes les données archivées seront supprimées de manière permanente.`)) {
      return;
    }

    if (!confirm(`Êtes-vous absolument certain(e) ?\n\nDernière confirmation pour supprimer définitivement "${companyName}".`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('deleted_companies')
        .delete()
        .eq('id', archiveId);

      if (error) throw error;

      alert('Entreprise supprimée définitivement avec succès !');
      loadDeletedCompanies();
    } catch (error: any) {
      alert(`Erreur lors de la suppression définitive:\n${error.message}`);
    }
  };

  const filteredCompanies = deletedCompanies.filter(company => {
    const name = company.company_data?.name || '';
    const email = company.company_data?.email || '';
    return name.toLowerCase().includes(searchTerm.toLowerCase()) ||
           email.toLowerCase().includes(searchTerm.toLowerCase());
  });

  const totalPages = Math.ceil(filteredCompanies.length / itemsPerPage);
  const startIndex = (currentPage - 1) * itemsPerPage;
  const endIndex = startIndex + itemsPerPage;
  const paginatedCompanies = filteredCompanies.slice(startIndex, endIndex);

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const toggleSelectCompany = (companyId: string) => {
    setSelectedCompanies(prev =>
      prev.includes(companyId)
        ? prev.filter(id => id !== companyId)
        : [...prev, companyId]
    );
  };

  const toggleSelectAll = () => {
    if (selectedCompanies.length === paginatedCompanies.length) {
      setSelectedCompanies([]);
    } else {
      setSelectedCompanies(paginatedCompanies.map(c => c.id));
    }
  };

  const deleteSelectedCompanies = async () => {
    if (selectedCompanies.length === 0) {
      alert('Veuillez sélectionner au moins une entreprise');
      return;
    }

    if (!confirm(`⚠️ ATTENTION : Cette action est irréversible !\n\nVoulez-vous vraiment supprimer définitivement ${selectedCompanies.length} entreprise(s) ?\n\nToutes les données archivées seront supprimées de manière permanente.`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('deleted_companies')
        .delete()
        .in('id', selectedCompanies);

      if (error) throw error;

      alert(`${selectedCompanies.length} entreprise(s) supprimée(s) définitivement avec succès !`);
      setSelectedCompanies([]);
      loadDeletedCompanies();
    } catch (error: any) {
      alert(`Erreur lors de la suppression :\n${error.message}`);
    }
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
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 flex items-start gap-3">
        <AlertCircle className="text-yellow-600 flex-shrink-0 mt-1" size={20} />
        <div>
          <h3 className="font-medium text-yellow-900">Entreprises supprimées</h3>
          <p className="text-sm text-yellow-700 mt-1">
            Cette section contient les entreprises qui ont été supprimées. Vous pouvez les restaurer si nécessaire.
          </p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4 justify-between">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Rechercher une entreprise supprimée..."
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary focus:border-transparent"
          />
        </div>
        <div className="flex gap-2">
          <label className="flex items-center gap-2 bg-white px-4 py-2 border border-gray-300 rounded-lg cursor-pointer">
            <input
              type="checkbox"
              checked={showOnlyRestorable}
              onChange={(e) => setShowOnlyRestorable(e.target.checked)}
              className="rounded text-primary focus:ring-primary"
            />
            <span className="text-sm text-gray-700">Restaurables uniquement</span>
          </label>
          {selectedCompanies.length > 0 && (
            <button
              onClick={deleteSelectedCompanies}
              className="inline-flex items-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
            >
              <Trash2 size={16} />
              Supprimer ({selectedCompanies.length})
            </button>
          )}
        </div>
      </div>

      {filteredCompanies.length === 0 ? (
        <div className="text-center py-16 bg-white rounded-xl shadow-sm border border-gray-100">
          <div className="inline-flex items-center justify-center w-20 h-20 rounded-full bg-gray-100 mb-4">
            <Trash2 className="text-gray-400" size={40} />
          </div>
          <h3 className="text-xl font-semibold text-gray-900 mb-2">Aucune entreprise supprimée</h3>
          <p className="text-gray-600 max-w-md mx-auto">Il n'y a aucune entreprise supprimée dans le système.</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead>
                <tr className="bg-gradient-to-r from-gray-50 to-gray-100">
                  <th className="px-6 py-4 text-left">
                    <input
                      type="checkbox"
                      checked={selectedCompanies.length === paginatedCompanies.length && paginatedCompanies.length > 0}
                      onChange={toggleSelectAll}
                      className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                    />
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Entreprise
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Contact
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Type
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Statistiques
                  </th>
                  <th className="px-6 py-4 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Date suppression
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-6 py-4 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {paginatedCompanies.map((company, index) => (
                  <tr
                    key={company.id}
                    className={`transition-all duration-150 ${
                      selectedCompanies.includes(company.id)
                        ? 'bg-blue-50 hover:bg-blue-100'
                        : index % 2 === 0
                        ? 'bg-white hover:bg-gray-50'
                        : 'bg-gray-50/50 hover:bg-gray-100'
                    }`}
                  >
                    <td className="px-6 py-4 whitespace-nowrap">
                      <input
                        type="checkbox"
                        checked={selectedCompanies.includes(company.id)}
                        onChange={() => toggleSelectCompany(company.id)}
                        className="w-4 h-4 rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                      />
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center gap-3">
                        <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                          company.restored_at
                            ? 'bg-green-100'
                            : company.can_restore
                            ? 'bg-blue-100'
                            : 'bg-gray-100'
                        }`}>
                          <Building2 className={
                            company.restored_at
                              ? 'text-green-600'
                              : company.can_restore
                              ? 'text-blue-600'
                              : 'text-gray-500'
                          } size={20} />
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-gray-900 truncate">
                            {company.company_data?.name || 'N/A'}
                          </p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="space-y-1">
                        {company.company_data?.email && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-600">
                            <Mail size={12} className="text-gray-400 flex-shrink-0" />
                            <span className="truncate max-w-[200px]">{company.company_data.email}</span>
                          </div>
                        )}
                        {company.company_data?.phone && (
                          <div className="flex items-center gap-1.5 text-xs text-gray-600">
                            <Phone size={12} className="text-gray-400 flex-shrink-0" />
                            <span>{company.company_data.phone}</span>
                          </div>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="inline-flex items-center px-2.5 py-1 rounded-md text-xs font-medium bg-gray-100 text-gray-700">
                        {company.company_data?.business_type || 'N/A'}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-center gap-4">
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                            <Users size={12} />
                            <span>Users</span>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">{company.related_users_count || 0}</p>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                            <Users size={12} />
                            <span>Clients</span>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">{company.related_data_summary?.customers_count || 0}</p>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                            <FileText size={12} />
                            <span>Factures</span>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">{company.related_data_summary?.invoices_count || 0}</p>
                        </div>
                        <div className="text-center">
                          <div className="flex items-center gap-1 text-xs text-gray-500 mb-0.5">
                            <FileCheck size={12} />
                            <span>Devis</span>
                          </div>
                          <p className="text-sm font-semibold text-gray-900">{company.related_data_summary?.quotes_count || 0}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2 text-sm text-gray-900">
                        <Calendar className="text-gray-400" size={14} />
                        <span>
                          {new Date(company.deleted_at).toLocaleDateString('fr-FR', {
                            day: '2-digit',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-center">
                      {company.restored_at ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-green-100 text-green-700">
                          Restaurée
                        </span>
                      ) : company.can_restore ? (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-100 text-blue-700">
                          Restaurable
                        </span>
                      ) : (
                        <span className="inline-flex items-center px-2.5 py-1 rounded-full text-xs font-semibold bg-gray-100 text-gray-700">
                          Archivée
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center justify-center gap-2">
                        {company.can_restore && !company.restored_at && (
                          <button
                            onClick={() => restoreCompany(company.id, company.company_data?.name)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white text-xs font-medium rounded-lg hover:bg-green-700 transition-colors"
                            title="Restaurer l'entreprise"
                          >
                            <RotateCcw size={14} />
                            Restaurer
                          </button>
                        )}
                        {!company.restored_at && (
                          <button
                            onClick={() => permanentlyDeleteCompany(company.id, company.company_data?.name)}
                            className="inline-flex items-center justify-center w-8 h-8 text-red-600 hover:bg-red-600 hover:text-white rounded-lg transition-colors"
                            title="Supprimer définitivement"
                          >
                            <Trash2 size={16} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {totalPages > 1 && (
            <div className="border-t border-gray-200 bg-gray-50 px-6 py-4">
              <div className="flex flex-col sm:flex-row items-center justify-between gap-4">
                <div className="text-sm text-gray-700">
                  Affichage de{' '}
                  <span className="font-semibold text-gray-900">{startIndex + 1}</span>
                  {' '}-{' '}
                  <span className="font-semibold text-gray-900">{Math.min(endIndex, filteredCompanies.length)}</span>
                  {' '}sur{' '}
                  <span className="font-semibold text-gray-900">{filteredCompanies.length}</span>
                  {' '}résultats
                </div>

                <nav className="flex items-center gap-2">
                  <button
                    onClick={() => handlePageChange(currentPage - 1)}
                    disabled={currentPage === 1}
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Précédent
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: Math.min(totalPages, 5) }, (_, i) => {
                      let pageNum;
                      if (totalPages <= 5) {
                        pageNum = i + 1;
                      } else if (currentPage <= 3) {
                        pageNum = i + 1;
                      } else if (currentPage >= totalPages - 2) {
                        pageNum = totalPages - 4 + i;
                      } else {
                        pageNum = currentPage - 2 + i;
                      }
                      return (
                        <button
                          key={pageNum}
                          onClick={() => handlePageChange(pageNum)}
                          className={`inline-flex items-center justify-center w-10 h-10 text-sm font-medium rounded-lg transition-colors ${
                            currentPage === pageNum
                              ? 'bg-blue-600 text-white'
                              : 'text-gray-700 bg-white border border-gray-300 hover:bg-gray-50'
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    })}
                  </div>

                  <button
                    onClick={() => handlePageChange(currentPage + 1)}
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
                  >
                    Suivant
                  </button>
                </nav>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
