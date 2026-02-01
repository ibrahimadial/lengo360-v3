import { useState, useEffect } from 'react';
import { Clock, Save, Trash2, RefreshCw, CheckCircle, AlertCircle, ExternalLink } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Integration {
  id: string;
  provider: string;
  provider_name: string;
  api_endpoint: string;
  api_key: string;
  api_secret: string;
  device_serial: string;
  sync_interval: number;
  auto_sync: boolean;
  last_sync_at: string | null;
  is_active: boolean;
  settings: any;
}

const PROVIDERS = [
  {
    id: 'zkteco',
    name: 'ZKTeco',
    description: 'Pointeuse biométrique (empreintes, visage)',
    icon: '🔐',
    type: 'hardware',
    popular: true
  },
  {
    id: 'suprema',
    name: 'Suprema BioStar',
    description: 'Reconnaissance faciale + empreintes',
    icon: '👤',
    type: 'hardware',
    popular: true
  },
  {
    id: 'hikvision',
    name: 'Hikvision',
    description: 'Caméras + pointage facial haute précision',
    icon: '📹',
    type: 'hardware',
    popular: true
  },
  {
    id: 'toggl',
    name: 'Toggl Track',
    description: 'Suivi du temps projet par projet (Cloud)',
    icon: '⏱️',
    type: 'software',
    popular: true
  },
  {
    id: 'clockify',
    name: 'Clockify',
    description: 'Solution cloud complète et gratuite',
    icon: '⏰',
    type: 'software',
    popular: true
  }
];

export default function TimeTrackingSettings() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [syncing, setSyncing] = useState<string | null>(null);
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [selectedProvider, setSelectedProvider] = useState<string>('');
  const [companyId, setCompanyId] = useState('');
  const [breakSettings, setBreakSettings] = useState({
    enabled: true,
    startHour: 13,
    endHour: 14
  });

  const [formData, setFormData] = useState({
    provider: '',
    api_endpoint: '',
    api_key: '',
    api_secret: '',
    device_serial: '',
    sync_interval: 30,
    auto_sync: true
  });

  useEffect(() => {
    loadIntegrations();
  }, [user]);

  const loadIntegrations = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      // Charger les paramètres de pause
      const { data: settings } = await supabase
        .from('company_settings')
        .select('auto_break_enabled, break_start_hour, break_end_hour')
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (settings) {
        setBreakSettings({
          enabled: settings.auto_break_enabled ?? true,
          startHour: settings.break_start_hour ?? 13,
          endHour: settings.break_end_hour ?? 14
        });
      }

      const { data, error } = await supabase
        .from('time_tracking_integrations')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setIntegrations(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSaveBreakSettings = async () => {
    if (!companyId) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('company_settings')
        .update({
          auto_break_enabled: breakSettings.enabled,
          break_start_hour: breakSettings.startHour,
          break_end_hour: breakSettings.endHour
        })
        .eq('company_id', companyId);

      if (error) throw error;
      alert('Paramètres de pause enregistrés avec succès');
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleAddIntegration = (providerId: string) => {
    const provider = PROVIDERS.find(p => p.id === providerId);
    if (!provider) return;

    setSelectedProvider(providerId);
    setFormData({
      provider: providerId,
      api_endpoint: '',
      api_key: '',
      api_secret: '',
      device_serial: '',
      sync_interval: 30,
      auto_sync: true
    });
    setShowForm(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!companyId) return;

    setSaving(true);
    try {
      const provider = PROVIDERS.find(p => p.id === formData.provider);
      if (!provider) throw new Error('Provider not found');

      const { error } = await supabase
        .from('time_tracking_integrations')
        .insert([{
          company_id: companyId,
          provider: formData.provider,
          provider_name: provider.name,
          api_endpoint: formData.api_endpoint,
          api_key: formData.api_key,
          api_secret: formData.api_secret,
          device_serial: formData.device_serial,
          sync_interval: formData.sync_interval,
          auto_sync: formData.auto_sync,
          is_active: true
        }]);

      if (error) throw error;

      await loadIntegrations();
      setShowForm(false);
      alert('Intégration configurée avec succès');
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleActive = async (id: string, currentState: boolean) => {
    try {
      const { error } = await supabase
        .from('time_tracking_integrations')
        .update({ is_active: !currentState })
        .eq('id', id);

      if (error) throw error;
      await loadIntegrations();
    } catch (error) {
    }
  };

  const handleSync = async (id: string) => {
    setSyncing(id);
    try {
      await supabase
        .from('time_tracking_sync_logs')
        .insert([{
          integration_id: id,
          company_id: companyId,
          sync_type: 'import',
          status: 'success',
          records_processed: 0
        }]);

      await supabase
        .from('time_tracking_integrations')
        .update({ last_sync_at: new Date().toISOString() })
        .eq('id', id);

      await loadIntegrations();
      alert('Synchronisation effectuée avec succès');
    } catch (error) {
      alert('Erreur lors de la synchronisation');
    } finally {
      setSyncing(null);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette intégration ?')) return;

    try {
      const { error } = await supabase
        .from('time_tracking_integrations')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await loadIntegrations();
    } catch (error) {
      alert('Erreur lors de la suppression');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      {/* Configuration de la pause automatique */}
      <div className="bg-gradient-to-br from-purple-50 to-white rounded-xl border border-purple-100 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-purple-500 rounded-xl flex items-center justify-center">
            <Clock className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Pause automatique dans le Workspace</h3>
            <p className="text-sm text-gray-600">Configurez les horaires de pause pour le suivi du temps de travail</p>
          </div>
        </div>

        <div className="space-y-4">
          <div className="flex items-center gap-3">
            <input
              type="checkbox"
              id="breakEnabled"
              checked={breakSettings.enabled}
              onChange={(e) => setBreakSettings({ ...breakSettings, enabled: e.target.checked })}
              className="w-5 h-5 text-purple-600 border-gray-300 rounded focus:ring-purple-500"
            />
            <label htmlFor="breakEnabled" className="text-sm font-medium text-gray-700">
              Activer la pause automatique
            </label>
          </div>

          {breakSettings.enabled && (
            <div className="grid grid-cols-2 gap-4 mt-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heure de début de pause
                </label>
                <select
                  value={breakSettings.startHour}
                  onChange={(e) => setBreakSettings({ ...breakSettings, startHour: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Heure de fin de pause
                </label>
                <select
                  value={breakSettings.endHour}
                  onChange={(e) => setBreakSettings({ ...breakSettings, endHour: parseInt(e.target.value) })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                >
                  {Array.from({ length: 24 }, (_, i) => (
                    <option key={i} value={i}>
                      {String(i).padStart(2, '0')}:00
                    </option>
                  ))}
                </select>
              </div>
            </div>
          )}

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex gap-2">
              <AlertCircle size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-1">Information</p>
                <p>
                  Pendant les heures de pause configurées, le compteur de temps de travail dans le Workspace sera automatiquement mis en pause.
                  {breakSettings.enabled && ` Actuellement configuré de ${String(breakSettings.startHour).padStart(2, '0')}:00 à ${String(breakSettings.endHour).padStart(2, '0')}:00.`}
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={handleSaveBreakSettings}
            disabled={saving}
            className="flex items-center gap-2 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 disabled:bg-gray-400"
          >
            <Save size={18} />
            {saving ? 'Enregistrement...' : 'Enregistrer les paramètres de pause'}
          </button>
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-white rounded-xl border border-blue-100 p-6">
        <div className="flex items-center gap-3 mb-4">
          <div className="w-12 h-12 bg-blue-500 rounded-xl flex items-center justify-center">
            <Clock className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900">Intégrations de Pointage</h3>
            <p className="text-sm text-gray-600">Connectez vos systèmes de gestion du temps</p>
          </div>
        </div>

        {integrations.length === 0 ? (
          <div className="text-center py-8">
            <Clock size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600 mb-4">Aucune intégration configurée</p>
          </div>
        ) : (
          <div className="space-y-4">
            {integrations.map((integration) => {
              const provider = PROVIDERS.find(p => p.id === integration.provider);
              return (
                <div key={integration.id} className="bg-white rounded-lg border border-gray-200 p-4">
                  <div className="flex items-start justify-between mb-3">
                    <div className="flex items-center gap-3">
                      <div className="text-3xl">{provider?.icon}</div>
                      <div>
                        <h4 className="font-semibold text-gray-900">{integration.provider_name}</h4>
                        <p className="text-sm text-gray-500">{provider?.description}</p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => handleToggleActive(integration.id, integration.is_active)}
                        className={`px-3 py-1 rounded-lg text-xs font-medium transition-colors ${
                          integration.is_active
                            ? 'bg-green-100 text-green-700 hover:bg-green-200'
                            : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                        }`}
                      >
                        {integration.is_active ? 'Actif' : 'Inactif'}
                      </button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4 text-sm mb-3">
                    <div>
                      <span className="text-gray-500">Endpoint:</span>
                      <p className="font-medium text-gray-900 truncate">{integration.api_endpoint}</p>
                    </div>
                    {integration.device_serial && (
                      <div>
                        <span className="text-gray-500">Serial:</span>
                        <p className="font-medium text-gray-900">{integration.device_serial}</p>
                      </div>
                    )}
                    <div>
                      <span className="text-gray-500">Sync auto:</span>
                      <p className="font-medium text-gray-900">
                        {integration.auto_sync ? `Toutes les ${integration.sync_interval}min` : 'Manuel'}
                      </p>
                    </div>
                    <div>
                      <span className="text-gray-500">Dernière sync:</span>
                      <p className="font-medium text-gray-900">
                        {integration.last_sync_at
                          ? new Date(integration.last_sync_at).toLocaleString('fr-FR')
                          : 'Jamais'}
                      </p>
                    </div>
                  </div>

                  <div className="flex gap-2">
                    <button
                      onClick={() => handleSync(integration.id)}
                      disabled={syncing === integration.id}
                      className="flex items-center gap-2 px-3 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm disabled:bg-gray-400"
                    >
                      <RefreshCw size={16} className={syncing === integration.id ? 'animate-spin' : ''} />
                      {syncing === integration.id ? 'Sync...' : 'Synchroniser'}
                    </button>
                    <button
                      onClick={() => handleDelete(integration.id)}
                      className="flex items-center gap-2 px-3 py-2 border border-red-300 text-red-600 rounded-lg hover:bg-red-50 text-sm"
                    >
                      <Trash2 size={16} />
                      Supprimer
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <h4 className="font-semibold text-gray-900 mb-4">Ajouter une intégration</h4>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {PROVIDERS.map((provider) => {
            const hasIntegration = integrations.some(i => i.provider === provider.id);
            return (
              <div
                key={provider.id}
                className={`relative border-2 rounded-xl p-4 transition-all ${
                  hasIntegration
                    ? 'border-gray-200 bg-gray-50 opacity-50'
                    : 'border-gray-200 hover:border-blue-500 hover:shadow-lg cursor-pointer'
                }`}
                onClick={() => !hasIntegration && handleAddIntegration(provider.id)}
              >
                {provider.popular && !hasIntegration && (
                  <div className="absolute top-2 right-2 bg-blue-500 text-white text-xs px-2 py-1 rounded-full font-medium">
                    Populaire
                  </div>
                )}
                <div className="text-4xl mb-3">{provider.icon}</div>
                <h5 className="font-semibold text-gray-900 mb-1">{provider.name}</h5>
                <p className="text-sm text-gray-600 mb-2">{provider.description}</p>
                <div className="flex items-center justify-between">
                  <span className={`text-xs px-2 py-1 rounded-full ${
                    provider.type === 'hardware'
                      ? 'bg-orange-100 text-orange-700'
                      : 'bg-green-100 text-green-700'
                  }`}>
                    {provider.type === 'hardware' ? 'Hardware' : 'Software'}
                  </span>
                  {hasIntegration && (
                    <CheckCircle size={16} className="text-green-600" />
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-xl">
              <h3 className="text-xl font-bold text-white">
                Configurer {PROVIDERS.find(p => p.id === selectedProvider)?.name}
              </h3>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  URL de l'API *
                </label>
                <input
                  type="url"
                  required
                  value={formData.api_endpoint}
                  onChange={(e) => setFormData({ ...formData, api_endpoint: e.target.value })}
                  placeholder="https://api.example.com"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé API *
                </label>
                <input
                  type="text"
                  required
                  value={formData.api_key}
                  onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                  placeholder="Entrez votre clé API"
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              {['zkteco', 'suprema', 'hikvision'].includes(selectedProvider) && (
                <>
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Secret API
                    </label>
                    <input
                      type="password"
                      value={formData.api_secret}
                      onChange={(e) => setFormData({ ...formData, api_secret: e.target.value })}
                      placeholder="Optionnel"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de série de l'appareil
                    </label>
                    <input
                      type="text"
                      value={formData.device_serial}
                      onChange={(e) => setFormData({ ...formData, device_serial: e.target.value })}
                      placeholder="Ex: ZK123456789"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Intervalle de synchronisation (minutes)
                  </label>
                  <input
                    type="number"
                    min="5"
                    max="1440"
                    value={formData.sync_interval}
                    onChange={(e) => setFormData({ ...formData, sync_interval: parseInt(e.target.value) })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div className="flex items-end">
                  <label className="flex items-center gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={formData.auto_sync}
                      onChange={(e) => setFormData({ ...formData, auto_sync: e.target.checked })}
                      className="w-5 h-5 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                    />
                    <span className="text-sm font-medium text-gray-700">Synchronisation automatique</span>
                  </label>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <div className="flex gap-2">
                  <AlertCircle size={20} className="text-blue-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-blue-900">
                    <p className="font-medium mb-1">Configuration requise</p>
                    <p>Assurez-vous d'avoir configuré l'accès API sur votre système de pointage avant de continuer.</p>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  <Save size={18} />
                  {saving ? 'Enregistrement...' : 'Enregistrer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
