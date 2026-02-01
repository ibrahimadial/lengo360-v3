import { useState, useEffect } from 'react';
import { Shield, Activity, AlertTriangle, CheckCircle, XCircle, Eye, Lock, Unlock, Trash2, Plus, Clock, User, Globe, Terminal } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SecurityEvent {
  id: string;
  admin_id: string | null;
  event_type: string;
  severity: 'info' | 'warning' | 'critical';
  ip_address: string | null;
  user_agent: string | null;
  resource: string | null;
  action: string | null;
  details: any;
  created_at: string;
  admin_username?: string;
}

interface ActiveSession {
  id: string;
  admin_id: string;
  session_token: string;
  ip_address: string;
  user_agent: string | null;
  expires_at: string;
  last_activity: string;
  created_at: string;
  admin_username?: string;
}

interface IPWhitelist {
  id: string;
  ip_address: string;
  description: string | null;
  is_active: boolean;
  created_at: string;
}

interface FailedAttempt {
  id: string;
  username: string;
  ip_address: string;
  attempt_type: string;
  reason: string | null;
  created_at: string;
}

export default function PortalSecurityManager() {
  const [activeTab, setActiveTab] = useState<'events' | 'sessions' | 'whitelist' | 'failed'>('events');
  const [securityEvents, setSecurityEvents] = useState<SecurityEvent[]>([]);
  const [activeSessions, setActiveSessions] = useState<ActiveSession[]>([]);
  const [ipWhitelist, setIpWhitelist] = useState<IPWhitelist[]>([]);
  const [failedAttempts, setFailedAttempts] = useState<FailedAttempt[]>([]);
  const [loading, setLoading] = useState(true);
  const [severityFilter, setSeverityFilter] = useState<string>('all');
  const [showAddIP, setShowAddIP] = useState(false);
  const [newIP, setNewIP] = useState({ ip: '', description: '' });

  useEffect(() => {
    loadData();

    const eventSubscription = supabase
      .channel('portal_security_events')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'portal_security_events' }, loadSecurityEvents)
      .subscribe();

    const sessionSubscription = supabase
      .channel('portal_admin_sessions')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'portal_admin_sessions' }, loadActiveSessions)
      .subscribe();

    return () => {
      eventSubscription.unsubscribe();
      sessionSubscription.unsubscribe();
    };
  }, []);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([
      loadSecurityEvents(),
      loadActiveSessions(),
      loadIPWhitelist(),
      loadFailedAttempts()
    ]);
    setLoading(false);
  };

  const loadSecurityEvents = async () => {
    const { data, error } = await supabase
      .from('portal_security_events')
      .select(`
        *,
        platform_admin_credentials!portal_security_events_admin_id_fkey(username)
      `)
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && data) {
      setSecurityEvents(data.map(event => ({
        ...event,
        admin_username: event.platform_admin_credentials?.username
      })));
    }
  };

  const loadActiveSessions = async () => {
    const { data, error } = await supabase
      .from('portal_admin_sessions')
      .select(`
        *,
        platform_admin_credentials(username)
      `)
      .eq('is_active', true)
      .gte('expires_at', new Date().toISOString())
      .order('last_activity', { ascending: false });

    if (!error && data) {
      setActiveSessions(data.map(session => ({
        ...session,
        admin_username: session.platform_admin_credentials?.username
      })));
    }
  };

  const loadIPWhitelist = async () => {
    const { data, error } = await supabase
      .from('portal_ip_whitelist')
      .select('*')
      .order('created_at', { ascending: false });

    if (!error && data) {
      setIpWhitelist(data);
    }
  };

  const loadFailedAttempts = async () => {
    const { data, error } = await supabase
      .from('portal_failed_attempts')
      .select('*')
      .gte('created_at', new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString())
      .order('created_at', { ascending: false })
      .limit(100);

    if (!error && data) {
      setFailedAttempts(data);
    }
  };

  const revokeSession = async (sessionId: string) => {
    const { error } = await supabase
      .from('portal_admin_sessions')
      .update({ is_active: false })
      .eq('id', sessionId);

    if (!error) {
      await loadActiveSessions();
    }
  };

  const addIPToWhitelist = async () => {
    if (!newIP.ip) return;

    const { error } = await supabase
      .from('portal_ip_whitelist')
      .insert({
        ip_address: newIP.ip,
        description: newIP.description || null
      });

    if (!error) {
      setShowAddIP(false);
      setNewIP({ ip: '', description: '' });
      await loadIPWhitelist();
    }
  };

  const toggleIPWhitelist = async (id: string, currentStatus: boolean) => {
    const { error } = await supabase
      .from('portal_ip_whitelist')
      .update({ is_active: !currentStatus })
      .eq('id', id);

    if (!error) {
      await loadIPWhitelist();
    }
  };

  const deleteIPFromWhitelist = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette IP de la whitelist ?')) return;

    const { error } = await supabase
      .from('portal_ip_whitelist')
      .delete()
      .eq('id', id);

    if (!error) {
      await loadIPWhitelist();
    }
  };

  const getSeverityColor = (severity: string) => {
    switch (severity) {
      case 'critical': return 'text-red-600 bg-red-50';
      case 'warning': return 'text-orange-600 bg-orange-50';
      default: return 'text-blue-600 bg-blue-50';
    }
  };

  const getSeverityIcon = (severity: string) => {
    switch (severity) {
      case 'critical': return <XCircle className="w-5 h-5" />;
      case 'warning': return <AlertTriangle className="w-5 h-5" />;
      default: return <CheckCircle className="w-5 h-5" />;
    }
  };

  const filteredEvents = severityFilter === 'all'
    ? securityEvents
    : securityEvents.filter(e => e.severity === severityFilter);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Shield className="w-8 h-8 text-blue-600" />
            Sécurité du Portail
          </h2>
          <p className="text-gray-600 mt-1">Gestion avancée de la sécurité et monitoring</p>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Sessions Actives</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{activeSessions.length}</p>
            </div>
            <Activity className="w-8 h-8 text-green-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Événements Critiques (24h)</p>
              <p className="text-2xl font-bold text-red-600 mt-1">
                {securityEvents.filter(e => e.severity === 'critical' &&
                  new Date(e.created_at) > new Date(Date.now() - 24 * 60 * 60 * 1000)).length}
              </p>
            </div>
            <AlertTriangle className="w-8 h-8 text-red-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Tentatives Échouées (24h)</p>
              <p className="text-2xl font-bold text-orange-600 mt-1">{failedAttempts.length}</p>
            </div>
            <XCircle className="w-8 h-8 text-orange-600" />
          </div>
        </div>

        <div className="bg-white rounded-lg shadow p-6">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">IPs Whitelistées</p>
              <p className="text-2xl font-bold text-blue-600 mt-1">
                {ipWhitelist.filter(ip => ip.is_active).length}
              </p>
            </div>
            <Globe className="w-8 h-8 text-blue-600" />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow">
        <div className="border-b border-gray-200">
          <div className="flex space-x-4 px-6">
            <button
              onClick={() => setActiveTab('events')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'events'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Activity className="w-4 h-4 inline mr-2" />
              Événements de Sécurité
            </button>
            <button
              onClick={() => setActiveTab('sessions')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'sessions'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <User className="w-4 h-4 inline mr-2" />
              Sessions Actives
            </button>
            <button
              onClick={() => setActiveTab('whitelist')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'whitelist'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <Globe className="w-4 h-4 inline mr-2" />
              IP Whitelist
            </button>
            <button
              onClick={() => setActiveTab('failed')}
              className={`py-4 px-2 border-b-2 font-medium text-sm ${
                activeTab === 'failed'
                  ? 'border-blue-500 text-blue-600'
                  : 'border-transparent text-gray-500 hover:text-gray-700 hover:border-gray-300'
              }`}
            >
              <XCircle className="w-4 h-4 inline mr-2" />
              Tentatives Échouées
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'events' && (
            <div className="space-y-4">
              <div className="flex items-center gap-4">
                <select
                  value={severityFilter}
                  onChange={(e) => setSeverityFilter(e.target.value)}
                  className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="all">Tous les événements</option>
                  <option value="info">Info</option>
                  <option value="warning">Avertissement</option>
                  <option value="critical">Critique</option>
                </select>
              </div>

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Sévérité</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Admin</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ressource</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {filteredEvents.map((event) => (
                      <tr key={event.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${getSeverityColor(event.severity)}`}>
                            {getSeverityIcon(event.severity)}
                            {event.severity}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">{event.event_type}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.admin_username || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.resource || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{event.ip_address || 'N/A'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(event.created_at).toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'sessions' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Admin</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dernière Activité</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Expire</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {activeSessions.map((session) => (
                      <tr key={session.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {session.admin_username}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{session.ip_address}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(session.last_activity).toLocaleString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(session.expires_at).toLocaleString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm">
                          <button
                            onClick={() => revokeSession(session.id)}
                            className="text-red-600 hover:text-red-800"
                            title="Révoquer la session"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'whitelist' && (
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <p className="text-sm text-gray-600">
                  Gérez les adresses IP autorisées à accéder au portail administrateur
                </p>
                <button
                  onClick={() => setShowAddIP(true)}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" />
                  Ajouter une IP
                </button>
              </div>

              {showAddIP && (
                <div className="bg-gray-50 p-4 rounded-lg border border-gray-200">
                  <h3 className="font-semibold mb-4">Ajouter une IP à la whitelist</h3>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Adresse IP (ex: 192.168.1.1)"
                      value={newIP.ip}
                      onChange={(e) => setNewIP({ ...newIP, ip: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                    <input
                      type="text"
                      placeholder="Description (optionnelle)"
                      value={newIP.description}
                      onChange={(e) => setNewIP({ ...newIP, description: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg"
                    />
                    <div className="flex gap-2">
                      <button
                        onClick={addIPToWhitelist}
                        className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                      >
                        Ajouter
                      </button>
                      <button
                        onClick={() => {
                          setShowAddIP(false);
                          setNewIP({ ip: '', description: '' });
                        }}
                        className="px-4 py-2 bg-gray-300 text-gray-700 rounded-lg hover:bg-gray-400"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Description</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Statut</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Ajoutée le</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {ipWhitelist.map((ip) => (
                      <tr key={ip.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {ip.ip_address}
                        </td>
                        <td className="px-6 py-4 text-sm text-gray-600">{ip.description || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`inline-flex items-center gap-1 px-2 py-1 rounded-full text-xs font-medium ${
                            ip.is_active ? 'bg-green-50 text-green-700' : 'bg-gray-100 text-gray-600'
                          }`}>
                            {ip.is_active ? <Lock className="w-3 h-3" /> : <Unlock className="w-3 h-3" />}
                            {ip.is_active ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(ip.created_at).toLocaleDateString('fr-FR')}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm space-x-2">
                          <button
                            onClick={() => toggleIPWhitelist(ip.id, ip.is_active)}
                            className="text-blue-600 hover:text-blue-800"
                            title={ip.is_active ? 'Désactiver' : 'Activer'}
                          >
                            {ip.is_active ? <Unlock className="w-4 h-4" /> : <Lock className="w-4 h-4" />}
                          </button>
                          <button
                            onClick={() => deleteIPFromWhitelist(ip.id)}
                            className="text-red-600 hover:text-red-800"
                            title="Supprimer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'failed' && (
            <div className="space-y-4">
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-gray-200">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Utilisateur</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">IP</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Type</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Raison</th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {failedAttempts.map((attempt) => (
                      <tr key={attempt.id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">
                          {attempt.username}
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{attempt.ip_address}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">{attempt.attempt_type}</td>
                        <td className="px-6 py-4 text-sm text-gray-600">{attempt.reason || '-'}</td>
                        <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-600">
                          {new Date(attempt.created_at).toLocaleString('fr-FR')}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
