import { useState, useEffect } from 'react';
import { Link, Mail, MessageSquare, Calendar, Database, Zap, Check, X, Save, Loader, Settings as SettingsIcon, BookOpen, Workflow, ArrowUpDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Integration {
  id: string;
  integration_type: string;
  name: string;
  description: string;
  icon_name: string;
  color: string;
  is_available: boolean;
  is_beta: boolean;
  features: string[];
  sort_order: number;
}

export default function IntegrationsSettingsManager() {
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState<string | null>(null);
  const [success, setSuccess] = useState<string>('');

  useEffect(() => {
    loadIntegrations();
  }, []);

  const loadIntegrations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('platform_integrations')
        .select('*')
        .order('sort_order');

      if (error) throw error;

      if (data) {
        setIntegrations(data);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const toggleAvailability = async (id: string, currentStatus: boolean) => {
    setSaving(id);
    try {
      const { error } = await supabase
        .from('platform_integrations')
        .update({ is_available: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      setIntegrations(integrations.map(i =>
        i.id === id ? { ...i, is_available: !currentStatus } : i
      ));

      setSuccess('Statut mis à jour avec succès');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
    } finally {
      setSaving(null);
    }
  };

  const toggleBeta = async (id: string, currentStatus: boolean) => {
    setSaving(id);
    try {
      const { error } = await supabase
        .from('platform_integrations')
        .update({ is_beta: !currentStatus })
        .eq('id', id);

      if (error) throw error;

      setIntegrations(integrations.map(i =>
        i.id === id ? { ...i, is_beta: !currentStatus } : i
      ));

      setSuccess('Statut bêta mis à jour avec succès');
      setTimeout(() => setSuccess(''), 3000);
    } catch (error) {
    } finally {
      setSaving(null);
    }
  };

  const getIcon = (iconName: string) => {
    const iconMap: { [key: string]: any } = {
      'Mail': Mail,
      'MessageSquare': MessageSquare,
      'Calendar': Calendar,
      'Database': Database,
      'Zap': Zap,
      'Link': Link,
      'BookOpen': BookOpen,
      'Workflow': Workflow,
      'ArrowUpDown': ArrowUpDown
    };
    const Icon = iconMap[iconName] || Link;
    return <Icon size={24} className="text-white" />;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <Loader size={32} className="animate-spin text-blue-600" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Gestion des Intégrations</h2>
        <p className="text-gray-600 mt-1">Gérez la disponibilité des intégrations pour toutes les entreprises</p>
      </div>

      {success && (
        <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-center gap-3">
          <Check size={20} className="text-green-600 flex-shrink-0" />
          <p className="text-sm text-green-800">{success}</p>
        </div>
      )}

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <SettingsIcon size={24} className="text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Configuration des intégrations</h3>
            <p className="text-gray-700 mb-2">
              Activez ou désactivez les intégrations pour toutes les entreprises de la plateforme.
            </p>
            <ul className="text-sm text-gray-700 space-y-1">
              <li>• Les intégrations désactivées n'apparaîtront pas dans le CRM des entreprises</li>
              <li>• Les intégrations en bêta seront marquées avec un badge spécial</li>
              <li>• L'intégration "Import/Export" est toujours active par défaut</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {integrations.map((integration) => (
          <div
            key={integration.id}
            className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow"
          >
            <div className="flex items-start justify-between mb-4">
              <div className={`w-12 h-12 ${integration.color} rounded-lg flex items-center justify-center`}>
                {getIcon(integration.icon_name)}
              </div>
              <div className="flex flex-col gap-2 items-end">
                {integration.is_available ? (
                  <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full flex items-center gap-1">
                    <Check size={14} />
                    Disponible
                  </span>
                ) : (
                  <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
                    Non disponible
                  </span>
                )}
                {integration.is_beta && (
                  <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">
                    Bêta
                  </span>
                )}
              </div>
            </div>

            <h3 className="text-lg font-bold text-gray-900 mb-2">{integration.name}</h3>
            <p className="text-sm text-gray-600 mb-4">{integration.description}</p>

            <div className="space-y-2 mb-4">
              {Array.isArray(integration.features) && integration.features.map((feature, idx) => (
                <div key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                  <Check size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                  <span>{feature}</span>
                </div>
              ))}
            </div>

            <div className="pt-4 border-t border-gray-200 space-y-3">
              {integration.integration_type !== 'database' && (
                <>
                  <button
                    onClick={() => toggleAvailability(integration.id, integration.is_available)}
                    disabled={saving === integration.id}
                    className={`w-full py-2 rounded-lg font-medium transition-colors flex items-center justify-center gap-2 ${
                      integration.is_available
                        ? 'bg-red-50 text-red-700 hover:bg-red-100 border border-red-200'
                        : 'bg-green-600 text-white hover:bg-green-700'
                    } disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    {saving === integration.id ? (
                      <>
                        <Loader size={16} className="animate-spin" />
                        <span>Mise à jour...</span>
                      </>
                    ) : integration.is_available ? (
                      <>
                        <X size={16} />
                        <span>Désactiver</span>
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        <span>Activer</span>
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => toggleBeta(integration.id, integration.is_beta)}
                    disabled={saving === integration.id}
                    className="w-full py-2 bg-gray-100 text-gray-700 rounded-lg font-medium hover:bg-gray-200 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {integration.is_beta ? (
                      <>
                        <X size={16} />
                        <span>Retirer le statut bêta</span>
                      </>
                    ) : (
                      <>
                        <Check size={16} />
                        <span>Marquer comme bêta</span>
                      </>
                    )}
                  </button>
                </>
              )}

              {integration.integration_type === 'database' && (
                <div className="text-center py-2 text-sm text-gray-500">
                  Toujours actif par défaut
                </div>
              )}
            </div>
          </div>
        ))}
      </div>

      <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4">Statistiques d'utilisation</h3>
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Total</p>
            <p className="text-2xl font-bold text-gray-900">{integrations.length}</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">Disponibles</p>
            <p className="text-2xl font-bold text-green-600">
              {integrations.filter(i => i.is_available).length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">En développement</p>
            <p className="text-2xl font-bold text-gray-600">
              {integrations.filter(i => !i.is_available).length}
            </p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <p className="text-sm text-gray-600 mb-1">En bêta</p>
            <p className="text-2xl font-bold text-yellow-600">
              {integrations.filter(i => i.is_beta).length}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
