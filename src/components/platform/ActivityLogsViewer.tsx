import { useState, useEffect } from 'react';
import { Activity, Search, Filter, Download, Calendar, AlertCircle, Info, AlertTriangle, XCircle, Building2, User, RefreshCw, Eye } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ActivityLog {
  id: string;
  admin_id: string | null;
  admin_name?: string;
  action: string;
  entity_type: string | null;
  entity_id: string | null;
  company_id: string | null;
  company_name?: string;
  details: any;
  severity: 'info' | 'warning' | 'error' | 'critical';
  ip_address: string | null;
  user_agent: string | null;
  created_at: string;
}

export default function ActivityLogsViewer() {
  const [logs, setLogs] = useState<ActivityLog[]>([]);
  const [filteredLogs, setFilteredLogs] = useState<ActivityLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSeverity, setFilterSeverity] = useState<string>('all');
  const [filterAction, setFilterAction] = useState<string>('all');
  const [filterEntityType, setFilterEntityType] = useState<string>('all');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [selectedLog, setSelectedLog] = useState<ActivityLog | null>(null);
  const [showDetailModal, setShowDetailModal] = useState(false);
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const itemsPerPage = 50;

  useEffect(() => {
    loadLogs();
    subscribeToLogs();
  }, [page]);

  useEffect(() => {
    filterLogs();
  }, [logs, searchTerm, filterSeverity, filterAction, filterEntityType, dateFrom, dateTo]);

  const loadLogs = async () => {
    try {
      setLoading(true);

      const from = (page - 1) * itemsPerPage;
      const to = from + itemsPerPage - 1;

      const { data: logsData, error: logsError, count } = await supabase
        .from('platform_activity_logs')
        .select('*', { count: 'exact' })
        .order('created_at', { ascending: false })
        .range(from, to);

      if (logsError) throw logsError;

      const adminIds = [...new Set(logsData?.map(log => log.admin_id).filter(Boolean) || [])];
      const companyIds = [...new Set(logsData?.map(log => log.company_id).filter(Boolean) || [])];

      let adminsMap: { [key: string]: string } = {};
      let companiesMap: { [key: string]: string } = {};

      if (adminIds.length > 0) {
        const { data: adminsData } = await supabase
          .from('platform_admins')
          .select('id, full_name')
          .in('id', adminIds);

        if (adminsData) {
          adminsData.forEach(admin => {
            adminsMap[admin.id] = admin.full_name || 'Admin';
          });
        }
      }

      if (companyIds.length > 0) {
        const { data: companiesData } = await supabase
          .from('companies')
          .select('id, name')
          .in('id', companyIds);

        if (companiesData) {
          companiesData.forEach(c => {
            companiesMap[c.id] = c.name;
          });
        }
      }

      const mapped = (logsData || []).map(log => ({
        ...log,
        admin_name: log.admin_id ? adminsMap[log.admin_id] || null : null,
        company_name: log.company_id ? companiesMap[log.company_id] || null : null
      }));

      setLogs(mapped);
      setTotalPages(Math.ceil((count || 0) / itemsPerPage));
    } catch (error) {
    } finally {
      setLoading(false);
      setIsRefreshing(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadLogs();
  };

  const subscribeToLogs = () => {
    const channel = supabase
      .channel('activity_logs_changes')
      .on(
        'postgres_changes',
        {
          event: 'INSERT',
          schema: 'public',
          table: 'platform_activity_logs'
        },
        () => {
          if (page === 1) {
            loadLogs();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  };

  const filterLogs = () => {
    let filtered = logs;

    if (searchTerm) {
      filtered = filtered.filter(log =>
        log.action.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.admin_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.company_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
        log.entity_type?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (filterSeverity !== 'all') {
      filtered = filtered.filter(log => log.severity === filterSeverity);
    }

    if (filterAction !== 'all') {
      filtered = filtered.filter(log => log.action === filterAction);
    }

    if (filterEntityType !== 'all') {
      filtered = filtered.filter(log => log.entity_type === filterEntityType);
    }

    if (dateFrom) {
      filtered = filtered.filter(log =>
        new Date(log.created_at) >= new Date(dateFrom)
      );
    }

    if (dateTo) {
      filtered = filtered.filter(log =>
        new Date(log.created_at) <= new Date(dateTo + 'T23:59:59')
      );
    }

    setFilteredLogs(filtered);
  };

  const handleExportCSV = () => {
    const headers = ['Date', 'Admin', 'Entreprise', 'Action', 'Type', 'Sévérité', 'Détails'];
    const rows = filteredLogs.map(log => [
      new Date(log.created_at).toLocaleString('fr-FR'),
      log.admin_name || 'Système',
      log.company_name || 'N/A',
      getActionLabel(log.action),
      log.entity_type || 'N/A',
      getSeverityLabel(log.severity),
      JSON.stringify(log.details)
    ]);

    const csvContent = [
      headers.join(','),
      ...rows.map(row => row.map(cell => `"${cell}"`).join(','))
    ].join('\n');

    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `activity_logs_${new Date().toISOString()}.csv`;
    link.click();
  };

  const getActionLabel = (action: string): string => {
    const labels: { [key: string]: string } = {
      'subscription_created': 'Abonnement créé',
      'subscription_status_changed': 'Statut d\'abonnement modifié',
      'ticket_created': 'Ticket créé',
      'ticket_status_changed': 'Statut de ticket modifié',
      'company_created': 'Entreprise créée',
      'company_renamed': 'Entreprise renommée',
      'admin_login': 'Connexion admin',
      'admin_logout': 'Déconnexion admin',
      'settings_updated': 'Paramètres modifiés'
    };
    return labels[action] || action;
  };

  const getSeverityLabel = (severity: string): string => {
    const labels: { [key: string]: string } = {
      'info': 'Information',
      'warning': 'Avertissement',
      'error': 'Erreur',
      'critical': 'Critique'
    };
    return labels[severity] || severity;
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'info':
        return <Info size={18} className="text-blue-600" />;
      case 'warning':
        return <AlertTriangle size={18} className="text-yellow-600" />;
      case 'error':
        return <AlertCircle size={18} className="text-orange-600" />;
      case 'critical':
        return <XCircle size={18} className="text-red-600" />;
      default:
        return <Info size={18} className="text-gray-600" />;
    }
  };

  const getSeverityBadge = (severity: string) => {
    const styles: { [key: string]: string } = {
      'info': 'bg-blue-100 text-blue-800',
      'warning': 'bg-yellow-100 text-yellow-800',
      'error': 'bg-orange-100 text-orange-800',
      'critical': 'bg-red-100 text-red-800'
    };
    return (
      <span className={`px-3 py-1 rounded-full text-xs font-semibold ${styles[severity]}`}>
        {getSeverityLabel(severity)}
      </span>
    );
  };

  const uniqueActions = Array.from(new Set(logs.map(log => log.action)));
  const uniqueEntityTypes = Array.from(new Set(logs.map(log => log.entity_type).filter(Boolean)));

  if (loading && logs.length === 0) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement des journaux...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Journaux d'Activité</h2>
          <p className="text-gray-600 mt-1">Suivi complet de toutes les activités de la plateforme</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={handleRefresh}
            disabled={isRefreshing}
            className="flex items-center gap-2 bg-gray-100 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={20} className={`transition-transform duration-500 ${isRefreshing ? 'animate-spin' : ''}`} />
            Actualiser
          </button>
          <button
            onClick={handleExportCSV}
            disabled={filteredLogs.length === 0}
            className="flex items-center gap-2 bg-green-600 text-white px-4 py-2 rounded-lg hover:bg-green-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
          >
            <Download size={20} />
            Exporter CSV
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="space-y-3">
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="lg:col-span-2">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type="text"
                    placeholder="Rechercher..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <select
                value={filterSeverity}
                onChange={(e) => setFilterSeverity(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Toutes les sévérités</option>
                <option value="info">Information</option>
                <option value="warning">Avertissement</option>
                <option value="error">Erreur</option>
                <option value="critical">Critique</option>
              </select>

              <select
                value={filterAction}
                onChange={(e) => setFilterAction(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Toutes les actions</option>
                {uniqueActions.map(action => (
                  <option key={action} value={action}>{getActionLabel(action)}</option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
              <select
                value={filterEntityType}
                onChange={(e) => setFilterEntityType(e.target.value)}
                className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="all">Tous les types</option>
                {uniqueEntityTypes.map(type => (
                  <option key={type} value={type as string}>{type}</option>
                ))}
              </select>

              <input
                type="date"
                value={dateFrom}
                onChange={(e) => setDateFrom(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Date début"
              />

              <input
                type="date"
                value={dateTo}
                onChange={(e) => setDateTo(e.target.value)}
                className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Date fin"
              />
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Sévérité</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date & Heure</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Admin</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Entreprise</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Action</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Type</th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Actions</th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredLogs.length > 0 ? (
                filteredLogs.map((log) => (
                  <tr key={log.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        {getSeverityIcon(log.severity)}
                        {getSeverityBadge(log.severity)}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(log.created_at).toLocaleDateString('fr-FR')}
                      </div>
                      <div className="text-sm text-gray-500">
                        {new Date(log.created_at).toLocaleTimeString('fr-FR')}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <User size={16} className="text-gray-400" />
                        <span className="text-sm text-gray-900">
                          {log.admin_name || 'Système'}
                        </span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {log.company_name ? (
                        <div className="flex items-center gap-2">
                          <Building2 size={16} className="text-gray-400" />
                          <span className="text-sm text-gray-900">{log.company_name}</span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-500">N/A</span>
                      )}
                    </td>
                    <td className="px-6 py-4">
                      <span className="text-sm text-gray-900">{getActionLabel(log.action)}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600">{log.entity_type || 'N/A'}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <button
                        onClick={() => {
                          setSelectedLog(log);
                          setShowDetailModal(true);
                        }}
                        className="text-blue-600 hover:text-blue-800"
                      >
                        <Eye size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              ) : (
                <tr>
                  <td colSpan={7} className="px-6 py-12 text-center text-gray-500">
                    Aucun journal d'activité trouvé
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="p-4 border-t border-gray-200 flex items-center justify-between">
            <button
              onClick={() => setPage(Math.max(1, page - 1))}
              disabled={page === 1}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Précédent
            </button>
            <span className="text-sm text-gray-600">
              Page {page} sur {totalPages}
            </span>
            <button
              onClick={() => setPage(Math.min(totalPages, page + 1))}
              disabled={page === totalPages}
              className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Suivant
            </button>
          </div>
        )}
      </div>

      {showDetailModal && selectedLog && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50" onClick={() => setShowDetailModal(false)}>
          <div className="bg-white rounded-xl shadow-xl max-w-2xl w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-bold text-gray-900">Détails de l'activité</h3>
              <button
                onClick={() => setShowDetailModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Sévérité</label>
                  <div className="flex items-center gap-2">
                    {getSeverityIcon(selectedLog.severity)}
                    {getSeverityBadge(selectedLog.severity)}
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Date & Heure</label>
                  <p className="text-sm text-gray-900">
                    {new Date(selectedLog.created_at).toLocaleString('fr-FR')}
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Administrateur</label>
                  <p className="text-sm text-gray-900">{selectedLog.admin_name || 'Système'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Entreprise</label>
                  <p className="text-sm text-gray-900">{selectedLog.company_name || 'N/A'}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Action</label>
                  <p className="text-sm text-gray-900">{getActionLabel(selectedLog.action)}</p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Type d'entité</label>
                  <p className="text-sm text-gray-900">{selectedLog.entity_type || 'N/A'}</p>
                </div>
              </div>

              {selectedLog.ip_address && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Adresse IP</label>
                  <p className="text-sm text-gray-900 font-mono">{selectedLog.ip_address}</p>
                </div>
              )}

              {selectedLog.user_agent && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Navigateur</label>
                  <p className="text-sm text-gray-900">{selectedLog.user_agent}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Détails</label>
                <pre className="bg-gray-50 rounded-lg p-4 text-xs text-gray-900 overflow-x-auto border border-gray-200">
                  {JSON.stringify(selectedLog.details, null, 2)}
                </pre>
              </div>
            </div>

            <div className="mt-6 flex justify-end">
              <button
                onClick={() => setShowDetailModal(false)}
                className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors"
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
