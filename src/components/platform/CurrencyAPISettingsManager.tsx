import React, { useState, useEffect } from 'react';
import { Database, RefreshCw, Save, Eye, EyeOff, CheckCircle, XCircle, AlertTriangle, TrendingUp, Settings } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface CurrencyAPIProvider {
  id: string;
  provider: string;
  api_key: string | null;
  api_url: string;
  is_active: boolean;
  monthly_limit: number | null;
  requests_count: number;
  last_reset_date: string;
  rate_limit_per_hour: number | null;
  settings: {
    description: string;
    requires_key: boolean;
    supports_all_currencies: boolean;
    response_format: string;
    key_parameter?: string;
    authentication?: string;
    supported_currencies?: string[];
  };
  created_at: string;
  updated_at: string;
}

interface PlatformSettings {
  use_separate_rates: boolean;
  default_rate_type: 'buy' | 'sell' | 'mid';
}

export default function CurrencyAPISettingsManager() {
  const [providers, setProviders] = useState<CurrencyAPIProvider[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showApiKeys, setShowApiKeys] = useState<{ [key: string]: boolean }>({});
  const [editingProvider, setEditingProvider] = useState<string | null>(null);
  const [platformSettings, setPlatformSettings] = useState<PlatformSettings>({
    use_separate_rates: false,
    default_rate_type: 'mid',
  });
  const [savingSettings, setSavingSettings] = useState(false);
  const [formData, setFormData] = useState<{
    api_key: string;
    monthly_limit: number;
    rate_limit_per_hour: number;
  }>({
    api_key: '',
    monthly_limit: 1500,
    rate_limit_per_hour: 100,
  });

  useEffect(() => {
    fetchProviders();
    fetchPlatformSettings();
  }, []);

  const fetchProviders = async () => {
    try {
      const { data, error } = await supabase
        .from('currency_api_settings')
        .select('*')
        .order('is_active', { ascending: false });

      if (error) {
        throw error;
      }

      setProviders(data || []);
    } catch (error: any) {
      alert(`Erreur lors du chargement des fournisseurs: ${error.message || 'Erreur inconnue'}`);
    } finally {
      setLoading(false);
    }
  };

  const fetchPlatformSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('use_separate_rates, default_rate_type')
        .single();

      if (error) throw error;

      if (data) {
        setPlatformSettings({
          use_separate_rates: data.use_separate_rates || false,
          default_rate_type: data.default_rate_type || 'mid',
        });
      }
    } catch (error: any) {
    }
  };

  const savePlatformSettings = async () => {
    setSavingSettings(true);
    try {
      const { data: currentSettings, error: fetchError } = await supabase
        .from('platform_settings')
        .select('id')
        .single();

      if (fetchError) throw fetchError;

      const { error } = await supabase
        .from('platform_settings')
        .update({
          use_separate_rates: platformSettings.use_separate_rates,
          default_rate_type: platformSettings.default_rate_type,
        })
        .eq('id', currentSettings.id);

      if (error) throw error;

      alert('Paramètres enregistrés avec succès');
    } catch (error: any) {
      alert('Erreur lors de l\'enregistrement des paramètres: ' + error.message);
    } finally {
      setSavingSettings(false);
    }
  };

  const toggleActive = async (id: string, currentActive: boolean, requiresKey: boolean, hasApiKey: boolean) => {
    if (!currentActive && requiresKey && !hasApiKey) {
      alert('Veuillez d\'abord configurer la clé API pour ce fournisseur');
      return;
    }

    try {
      const { error } = await supabase
        .from('currency_api_settings')
        .update({ is_active: !currentActive })
        .eq('id', id);

      if (error) throw error;

      setProviders(providers.map(p =>
        p.id === id ? { ...p, is_active: !currentActive } : p
      ));
    } catch (error: any) {
      alert('Erreur lors de la mise à jour');
    }
  };

  const startEditing = (provider: CurrencyAPIProvider) => {
    setEditingProvider(provider.id);
    setFormData({
      api_key: provider.api_key || '',
      monthly_limit: provider.monthly_limit || 1500,
      rate_limit_per_hour: provider.rate_limit_per_hour || 100,
    });
  };

  const cancelEditing = () => {
    setEditingProvider(null);
    setFormData({
      api_key: '',
      monthly_limit: 1500,
      rate_limit_per_hour: 100,
    });
  };

  const saveProvider = async (id: string) => {
    setSaving(true);
    try {
      const { error } = await supabase
        .from('currency_api_settings')
        .update({
          api_key: formData.api_key || null,
          monthly_limit: formData.monthly_limit,
          rate_limit_per_hour: formData.rate_limit_per_hour,
        })
        .eq('id', id);

      if (error) throw error;

      await fetchProviders();
      setEditingProvider(null);
      alert('Configuration enregistrée avec succès');
    } catch (error: any) {
      alert('Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const resetCounter = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir réinitialiser le compteur de requêtes ?')) return;

    try {
      const { error } = await supabase
        .from('currency_api_settings')
        .update({
          requests_count: 0,
          last_reset_date: new Date().toISOString().split('T')[0],
        })
        .eq('id', id);

      if (error) throw error;

      await fetchProviders();
      alert('Compteur réinitialisé avec succès');
    } catch (error: any) {
      alert('Erreur lors de la réinitialisation');
    }
  };

  const getProviderIcon = (provider: string) => {
    const icons: { [key: string]: string } = {
      exchangerateapi: '🔄',
      openexchangerates: '💱',
      frankfurter: '🏦',
      xe: '💵',
      wise: '🌍',
      oanda: '📊',
    };
    return icons[provider] || '💰';
  };

  const getProviderName = (provider: string) => {
    const names: { [key: string]: string } = {
      exchangerateapi: 'Exchange Rate API',
      openexchangerates: 'Open Exchange Rates',
      frankfurter: 'Frankfurter',
      xe: 'XE Currency Data',
      wise: 'Wise (TransferWise)',
      oanda: 'OANDA Rates',
    };
    return names[provider] || provider;
  };

  const getUsagePercentage = (count: number, limit: number | null) => {
    if (!limit) return 0;
    return Math.min((count / limit) * 100, 100);
  };

  const getUsageColor = (percentage: number) => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 70) return 'text-orange-600';
    return 'text-green-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="flex items-center space-x-2 text-gray-600">
          <RefreshCw className="h-5 w-5 animate-spin" />
          <span>Chargement des fournisseurs...</span>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="mb-6">
          <h2 className="text-xl font-semibold text-gray-900 mb-1">Paramètres de Conversion</h2>
          <p className="text-sm text-gray-600">
            Configurez l'utilisation des taux d'achat et de vente
          </p>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div className="flex-1">
                <div className="flex items-center space-x-2 mb-1">
                  <h4 className="font-medium text-gray-900">Utiliser les taux d'achat/vente</h4>
                  <label className="relative inline-flex items-center cursor-pointer">
                    <input
                      type="checkbox"
                      checked={platformSettings.use_separate_rates}
                      onChange={(e) => setPlatformSettings({
                        ...platformSettings,
                        use_separate_rates: e.target.checked
                      })}
                      className="sr-only peer"
                    />
                    <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full rtl:peer-checked:after:-translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                  </label>
                </div>
                <p className="text-sm text-gray-600">
                  Lorsqu'activé, le système utilisera automatiquement les taux d'achat pour les dépenses
                  et les taux de vente pour les recettes. Si désactivé, le taux moyen du marché sera utilisé.
                </p>
              </div>
            </div>

            {platformSettings.use_separate_rates && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type de taux par défaut
                </label>
                <select
                  value={platformSettings.default_rate_type}
                  onChange={(e) => setPlatformSettings({
                    ...platformSettings,
                    default_rate_type: e.target.value as 'buy' | 'sell' | 'mid'
                  })}
                  className="w-full md:w-1/2 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="buy">Taux d'achat (pour dépenses)</option>
                  <option value="sell">Taux de vente (pour recettes)</option>
                  <option value="mid">Taux moyen (neutre)</option>
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  Ce taux sera utilisé par défaut si aucun type n'est spécifié
                </p>
              </div>
            )}

            <button
              onClick={savePlatformSettings}
              disabled={savingSettings}
              className="flex items-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
            >
              <Save className="h-4 w-4" />
              <span>{savingSettings ? 'Enregistrement...' : 'Enregistrer les paramètres'}</span>
            </button>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-xl font-semibold text-gray-900">API de Conversion de Devises</h2>
            <p className="text-sm text-gray-600 mt-1">
              Gérez les fournisseurs d'API pour la conversion automatique des devises
            </p>
          </div>
          <button
            onClick={fetchProviders}
            className="flex items-center space-x-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
          >
            <RefreshCw className="h-4 w-4" />
            <span>Actualiser</span>
          </button>
        </div>

        {providers.length === 0 ? (
          <div className="text-center py-12 bg-gray-50 rounded-lg border-2 border-dashed border-gray-300">
            <Database className="h-12 w-12 text-gray-400 mx-auto mb-3" />
            <p className="text-gray-600 font-medium">Aucun fournisseur d'API disponible</p>
            <p className="text-gray-500 text-sm mt-1">Les fournisseurs d'API seront chargés automatiquement</p>
          </div>
        ) : (
          <div className="grid gap-4">
            {providers.map((provider) => {
            const isEditing = editingProvider === provider.id;
            const usagePercentage = getUsagePercentage(provider.requests_count, provider.monthly_limit);

            return (
              <div
                key={provider.id}
                className={`border rounded-lg p-6 transition-all ${
                  provider.is_active
                    ? 'border-green-200 bg-green-50'
                    : 'border-gray-200 bg-white'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-start space-x-3 flex-1">
                    <span className="text-3xl">{getProviderIcon(provider.provider)}</span>
                    <div className="flex-1">
                      <div className="flex items-center space-x-3">
                        <h3 className="text-lg font-semibold text-gray-900">
                          {getProviderName(provider.provider)}
                        </h3>
                        {provider.is_active && (
                          <span className="px-2 py-1 bg-green-100 text-green-800 text-xs font-medium rounded-full flex items-center">
                            <CheckCircle className="h-3 w-3 mr-1" />
                            Actif
                          </span>
                        )}
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {provider.settings.description}
                      </p>
                      <div className="flex flex-wrap gap-2 mt-2">
                        {provider.settings.requires_key ? (
                          <span className="px-2 py-1 bg-orange-100 text-orange-800 text-xs rounded-full">
                            Clé API requise
                          </span>
                        ) : (
                          <span className="px-2 py-1 bg-blue-100 text-blue-800 text-xs rounded-full">
                            Gratuit sans clé
                          </span>
                        )}
                        {provider.settings.supports_all_currencies && (
                          <span className="px-2 py-1 bg-purple-100 text-purple-800 text-xs rounded-full">
                            Toutes devises
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => toggleActive(
                      provider.id,
                      provider.is_active,
                      provider.settings.requires_key,
                      !!provider.api_key
                    )}
                    className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                      provider.is_active
                        ? 'bg-red-100 text-red-700 hover:bg-red-200'
                        : 'bg-green-100 text-green-700 hover:bg-green-200'
                    }`}
                  >
                    {provider.is_active ? 'Désactiver' : 'Activer'}
                  </button>
                </div>

                {provider.monthly_limit && (
                  <div className="mb-4">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600">Utilisation mensuelle</span>
                      <span className={`font-medium ${getUsageColor(usagePercentage)}`}>
                        {provider.requests_count} / {provider.monthly_limit} requêtes ({usagePercentage.toFixed(1)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className={`h-2 rounded-full transition-all ${
                          usagePercentage >= 90
                            ? 'bg-red-500'
                            : usagePercentage >= 70
                            ? 'bg-orange-500'
                            : 'bg-green-500'
                        }`}
                        style={{ width: `${usagePercentage}%` }}
                      />
                    </div>
                    {usagePercentage >= 90 && (
                      <div className="flex items-center space-x-2 mt-2 text-red-600 text-sm">
                        <AlertTriangle className="h-4 w-4" />
                        <span>Attention: Limite presque atteinte</span>
                      </div>
                    )}
                  </div>
                )}

                {isEditing ? (
                  <div className="space-y-4 p-4 bg-gray-50 rounded-lg">
                    {provider.settings.requires_key && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Clé API {provider.settings.key_parameter && `(${provider.settings.key_parameter})`}
                        </label>
                        <div className="relative">
                          <input
                            type={showApiKeys[provider.id] ? 'text' : 'password'}
                            value={formData.api_key}
                            onChange={(e) => setFormData({ ...formData, api_key: e.target.value })}
                            placeholder="Entrez votre clé API"
                            className="w-full pl-3 pr-10 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                          />
                          <button
                            type="button"
                            onClick={() => setShowApiKeys({
                              ...showApiKeys,
                              [provider.id]: !showApiKeys[provider.id]
                            })}
                            className="absolute right-2 top-1/2 -translate-y-1/2 text-gray-500 hover:text-gray-700"
                          >
                            {showApiKeys[provider.id] ? (
                              <EyeOff className="h-4 w-4" />
                            ) : (
                              <Eye className="h-4 w-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    )}

                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Limite mensuelle
                        </label>
                        <input
                          type="number"
                          value={formData.monthly_limit}
                          onChange={(e) => setFormData({ ...formData, monthly_limit: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Limite par heure
                        </label>
                        <input
                          type="number"
                          value={formData.rate_limit_per_hour}
                          onChange={(e) => setFormData({ ...formData, rate_limit_per_hour: parseInt(e.target.value) })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                        />
                      </div>
                    </div>

                    <div className="flex space-x-2">
                      <button
                        onClick={() => saveProvider(provider.id)}
                        disabled={saving}
                        className="flex-1 flex items-center justify-center space-x-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
                      >
                        <Save className="h-4 w-4" />
                        <span>{saving ? 'Enregistrement...' : 'Enregistrer'}</span>
                      </button>
                      <button
                        onClick={cancelEditing}
                        disabled={saving}
                        className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300 transition-colors disabled:opacity-50"
                      >
                        Annuler
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="flex items-center space-x-2">
                    <button
                      onClick={() => startEditing(provider)}
                      className="flex items-center space-x-2 px-4 py-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                    >
                      <Settings className="h-4 w-4" />
                      <span>Configurer</span>
                    </button>
                    {provider.monthly_limit && (
                      <button
                        onClick={() => resetCounter(provider.id)}
                        className="flex items-center space-x-2 px-4 py-2 text-orange-600 hover:bg-orange-50 rounded-lg transition-colors"
                      >
                        <RefreshCw className="h-4 w-4" />
                        <span>Réinitialiser le compteur</span>
                      </button>
                    )}
                  </div>
                )}

                <div className="mt-4 pt-4 border-t border-gray-200">
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <span className="text-gray-600">URL de l'API:</span>
                      <p className="text-gray-900 font-mono text-xs mt-1 break-all">{provider.api_url}</p>
                    </div>
                    <div>
                      <span className="text-gray-600">Dernier reset:</span>
                      <p className="text-gray-900 mt-1">
                        {new Date(provider.last_reset_date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            );
            })}
          </div>
        )}

        <div className="mt-6 p-4 bg-blue-50 border border-blue-200 rounded-lg">
          <div className="flex items-start space-x-3">
            <TrendingUp className="h-5 w-5 text-blue-600 mt-0.5" />
            <div>
              <h4 className="font-medium text-blue-900">Recommandations</h4>
              <ul className="mt-2 space-y-1 text-sm text-blue-800">
                <li>• Exchange Rate API est activé par défaut (gratuit, sans clé)</li>
                <li>• Pour des besoins professionnels, considérez XE ou OANDA</li>
                <li>• Wise offre les taux de change réels utilisés pour les transferts</li>
                <li>• Surveillez l'utilisation pour éviter de dépasser les limites</li>
              </ul>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
