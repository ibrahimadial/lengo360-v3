import { useState, useEffect } from 'react';
import { Bot, Save, RefreshCw, DollarSign, Zap, Lock, Settings, TrendingUp, Eye, EyeOff, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface AIModel {
  id: string;
  name: string;
  provider: string;
  context_length: number;
  pricing: {
    prompt: number;
    completion: number;
  };
}

interface AISettings {
  id: string;
  api_provider: string;
  api_key: string;
  default_model: string;
  available_models: AIModel[];
  system_prompt: string;
  temperature: number;
  max_tokens: number;
  rate_limit_per_company: number;
  is_active: boolean;
  active_provider: string;
  zai_api_key: string;
  zai_model: string;
}

interface UsageStats {
  totalRequests: number;
  totalTokens: number;
  totalCost: number;
  activeCompanies: number;
}

const ZAI_MODELS = [
  { id: 'glm-4-plus', name: 'GLM-4-Plus', description: 'Modèle flagship le plus performant' },
  { id: 'glm-4.6', name: 'GLM-4.6', description: 'Version flagship pour applications agent (texte seulement)' },
  { id: 'glm-4.6v', name: 'GLM-4.6V', description: '⭐ Vision flagship - Analyse images, documents et reçus' },
  { id: 'glm-4.5v', name: 'GLM-4.5V', description: 'Vision multimodale avec outils natifs' },
  { id: 'glm-4-0520', name: 'GLM-4-0520', description: 'Version stable et optimisée' },
  { id: 'glm-4-flash', name: 'GLM-4-Flash', description: 'Ultra-rapide et efficace' },
  { id: 'glm-4-flashx', name: 'GLM-4-FlashX', description: 'Version encore plus rapide' },
  { id: 'glm-4-air', name: 'GLM-4-Air', description: 'Léger et équilibré' },
  { id: 'glm-4-airx', name: 'GLM-4-AirX', description: 'Version air optimisée' },
  { id: 'glm-4v-plus', name: 'GLM-4V-Plus', description: 'Vision avancée (legacy)' },
];

export default function AISettingsManager() {
  const [settings, setSettings] = useState<AISettings | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [showApiKey, setShowApiKey] = useState(false);
  const [showZaiApiKey, setShowZaiApiKey] = useState(false);
  const [activeTab, setActiveTab] = useState<'openrouter' | 'zai'>('openrouter');
  const [usageStats, setUsageStats] = useState<UsageStats>({
    totalRequests: 0,
    totalTokens: 0,
    totalCost: 0,
    activeCompanies: 0,
  });
  const [syncingModels, setSyncingModels] = useState(false);

  useEffect(() => {
    loadSettings();
    loadUsageStats();
  }, []);

  useEffect(() => {
    if (settings?.active_provider) {
      setActiveTab(settings.active_provider as 'openrouter' | 'zai');
    }
  }, [settings?.active_provider]);

  const loadSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('ai_settings')
        .select('*')
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const loadUsageStats = async () => {
    try {
      const today = new Date();
      today.setDate(today.getDate() - 30);

      const { data, error } = await supabase
        .from('ai_usage_logs')
        .select('*')
        .gte('created_at', today.toISOString());

      if (error) throw error;

      if (data) {
        const totalRequests = data.length;
        const totalTokens = data.reduce((sum, item) => sum + (item.tokens_used || 0), 0);
        const totalCost = data.reduce((sum, item) => sum + (item.cost || 0), 0);
        const activeCompanies = new Set(data.map(item => item.company_id)).size;

        setUsageStats({
          totalRequests,
          totalTokens,
          totalCost,
          activeCompanies,
        });
      }
    } catch (error) {
          }
  };

  const handleSave = async () => {
    if (!settings) return;

    setSaving(true);
    try {
      const { error } = await supabase
        .from('ai_settings')
        .update({
          api_provider: settings.api_provider,
          api_key: settings.api_key,
          default_model: settings.default_model,
          available_models: settings.available_models,
          system_prompt: settings.system_prompt,
          temperature: settings.temperature,
          max_tokens: settings.max_tokens,
          rate_limit_per_company: settings.rate_limit_per_company,
          is_active: settings.is_active,
          active_provider: settings.active_provider,
          zai_api_key: settings.zai_api_key,
          zai_model: settings.zai_model,
        })
        .eq('id', settings.id);

      if (error) throw error;
      alert('Paramètres AI sauvegardés avec succès');
    } catch (error) {
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSaving(false);
    }
  };

  const syncModelsFromOpenRouter = async () => {
    if (!settings?.api_key) {
      alert('Veuillez d\'abord ajouter votre clé API OpenRouter');
      return;
    }

    setSyncingModels(true);
    try {
      const response = await fetch('https://openrouter.ai/api/v1/models', {
        headers: {
          'Authorization': `Bearer ${settings.api_key}`,
        },
      });

      if (!response.ok) throw new Error('Erreur lors de la récupération des modèles');

      const data = await response.json();
      const models: AIModel[] = data.data
        .filter((model: any) =>
          model.pricing?.prompt !== undefined &&
          model.context_length > 0
        )
        .map((model: any) => ({
          id: model.id,
          name: model.name,
          provider: model.id.split('/')[0] || 'Unknown',
          context_length: model.context_length,
          pricing: {
            prompt: parseFloat(model.pricing.prompt) || 0,
            completion: parseFloat(model.pricing.completion) || 0,
          },
        }))
        .sort((a: AIModel, b: AIModel) => {
          if (a.pricing.prompt === 0 && b.pricing.prompt !== 0) return -1;
          if (a.pricing.prompt !== 0 && b.pricing.prompt === 0) return 1;
          return a.pricing.prompt - b.pricing.prompt;
        });

      setSettings({
        ...settings,
        available_models: models,
        default_model: models[0]?.id || settings.default_model,
      });

      alert(`${models.length} modèles synchronisés avec succès!`);
    } catch (error) {
      alert('Erreur lors de la synchronisation des modèles');
    } finally {
      setSyncingModels(false);
    }
  };

  const addModel = () => {
    if (!settings) return;

    const newModel: AIModel = {
      id: '',
      name: 'Nouveau Modèle',
      provider: 'OpenRouter',
      context_length: 8000,
      pricing: { prompt: 0, completion: 0 },
    };

    setSettings({
      ...settings,
      available_models: [...settings.available_models, newModel],
    });
  };

  const removeModel = (index: number) => {
    if (!settings) return;

    const updatedModels = settings.available_models.filter((_, i) => i !== index);
    setSettings({
      ...settings,
      available_models: updatedModels,
    });
  };

  const updateModel = (index: number, field: keyof AIModel, value: any) => {
    if (!settings) return;

    const updatedModels = [...settings.available_models];
    if (field === 'pricing') {
      updatedModels[index] = {
        ...updatedModels[index],
        pricing: value,
      };
    } else {
      updatedModels[index] = {
        ...updatedModels[index],
        [field]: value,
      };
    }

    setSettings({
      ...settings,
      available_models: updatedModels,
    });
  };

  const handleProviderToggle = (provider: 'openrouter' | 'zai') => {
    if (!settings) return;
    setSettings({
      ...settings,
      active_provider: provider,
    });
    setActiveTab(provider);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <RefreshCw className="animate-spin mx-auto mb-4 text-blue-600" size={32} />
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <Bot className="mx-auto mb-4 text-gray-400" size={48} />
        <p className="text-gray-600">Aucun paramètre AI trouvé</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Bot className="text-blue-600" size={32} />
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Configuration Yiri AI</h2>
            <p className="text-gray-600">Gérer les paramètres de l'assistant intelligent</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
        >
          <Save size={20} />
          {saving ? 'Sauvegarde...' : 'Sauvegarder'}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Zap className="text-blue-600" size={24} />
            <span className="text-sm font-medium text-blue-900">Requêtes (30j)</span>
          </div>
          <p className="text-3xl font-bold text-blue-900">{usageStats.totalRequests.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <TrendingUp className="text-green-600" size={24} />
            <span className="text-sm font-medium text-green-900">Tokens utilisés</span>
          </div>
          <p className="text-3xl font-bold text-green-900">{usageStats.totalTokens.toLocaleString()}</p>
        </div>

        <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <DollarSign className="text-purple-600" size={24} />
            <span className="text-sm font-medium text-purple-900">Coût total</span>
          </div>
          <p className="text-3xl font-bold text-purple-900">${usageStats.totalCost.toFixed(2)}</p>
        </div>

        <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6">
          <div className="flex items-center gap-3 mb-2">
            <Bot className="text-orange-600" size={24} />
            <span className="text-sm font-medium text-orange-900">Entreprises actives</span>
          </div>
          <p className="text-3xl font-bold text-orange-900">{usageStats.activeCompanies}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-6">
          <Settings className="text-gray-700" size={24} />
          <h3 className="text-xl font-bold text-gray-900">Paramètres Généraux</h3>
        </div>

        <div className="space-y-6">
          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.is_active}
                onChange={(e) => setSettings({ ...settings, is_active: e.target.checked })}
                className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">
                Service AI actif
              </span>
            </label>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Température
              </label>
              <input
                type="number"
                min="0"
                max="2"
                step="0.1"
                value={settings.temperature}
                onChange={(e) => setSettings({ ...settings, temperature: parseFloat(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
              <p className="mt-1 text-xs text-gray-500">0.0 - 2.0</p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Max Tokens
              </label>
              <input
                type="number"
                min="100"
                max="32000"
                step="100"
                value={settings.max_tokens}
                onChange={(e) => setSettings({ ...settings, max_tokens: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Limite par entreprise/jour
              </label>
              <input
                type="number"
                min="10"
                max="10000"
                step="10"
                value={settings.rate_limit_per_company}
                onChange={(e) => setSettings({ ...settings, rate_limit_per_company: parseInt(e.target.value) })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Prompt Système
            </label>
            <textarea
              value={settings.system_prompt}
              onChange={(e) => setSettings({ ...settings, system_prompt: e.target.value })}
              rows={6}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              placeholder="Instructions pour l'assistant AI..."
            />
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex gap-1 p-1">
            <button
              onClick={() => handleProviderToggle('openrouter')}
              className={`flex-1 px-6 py-3 rounded-lg font-medium transition-colors ${
                settings.active_provider === 'openrouter'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              OpenRouter
              {settings.active_provider === 'openrouter' && (
                <span className="ml-2 text-xs bg-green-400 text-green-900 px-2 py-1 rounded-full">Actif</span>
              )}
            </button>
            <button
              onClick={() => handleProviderToggle('zai')}
              className={`flex-1 px-6 py-3 rounded-lg font-medium transition-colors ${
                settings.active_provider === 'zai'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-600 hover:bg-gray-100'
              }`}
            >
              Z.ai
              {settings.active_provider === 'zai' && (
                <span className="ml-2 text-xs bg-green-400 text-green-900 px-2 py-1 rounded-full">Actif</span>
              )}
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'openrouter' && (
            <div className="space-y-6">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-bold text-gray-900">Configuration OpenRouter</h3>
                <button
                  onClick={syncModelsFromOpenRouter}
                  disabled={syncingModels || !settings?.api_key}
                  className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50"
                >
                  <Download size={20} />
                  {syncingModels ? 'Sync...' : 'Sync Modèles'}
                </button>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé API OpenRouter
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type={showApiKey ? 'text' : 'password'}
                    value={settings.api_key}
                    onChange={(e) => setSettings({ ...settings, api_key: e.target.value })}
                    className="w-full pl-10 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="sk-or-v1-..."
                  />
                  <button
                    type="button"
                    onClick={() => setShowApiKey(!showApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Obtenez votre clé sur{' '}
                  <a
                    href="https://openrouter.ai/keys"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    openrouter.ai/keys
                  </a>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Modèle par défaut
                </label>
                <select
                  value={settings.default_model}
                  onChange={(e) => setSettings({ ...settings, default_model: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {settings.available_models.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} - {model.provider} (${model.pricing.prompt}/1K)
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-4">
                  <h4 className="font-medium text-gray-900">Modèles disponibles ({settings.available_models.length})</h4>
                  <button
                    onClick={addModel}
                    className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 text-sm"
                  >
                    + Ajouter
                  </button>
                </div>
                <div className="space-y-2 max-h-64 overflow-y-auto">
                  {settings.available_models.map((model, index) => (
                    <div key={index} className="bg-white rounded-lg p-3 flex items-center justify-between">
                      <div>
                        <p className="font-medium text-sm text-gray-900">{model.name}</p>
                        <p className="text-xs text-gray-500">{model.id}</p>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs text-gray-600">
                          ${model.pricing.prompt}/1K
                        </span>
                        <button
                          onClick={() => removeModel(index)}
                          className="text-red-600 hover:text-red-700 text-sm"
                        >
                          Suppr.
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'zai' && (
            <div className="space-y-6">
              <h3 className="text-lg font-bold text-gray-900 mb-4">Configuration Z.ai</h3>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé API Z.ai
                </label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type={showZaiApiKey ? 'text' : 'password'}
                    value={settings.zai_api_key || ''}
                    onChange={(e) => setSettings({ ...settings, zai_api_key: e.target.value })}
                    className="w-full pl-10 pr-12 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Votre clé API Z.ai"
                  />
                  <button
                    type="button"
                    onClick={() => setShowZaiApiKey(!showZaiApiKey)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
                  >
                    {showZaiApiKey ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="mt-1 text-xs text-gray-500">
                  Obtenez votre clé sur{' '}
                  <a
                    href="https://z.ai/"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-blue-600 hover:underline"
                  >
                    z.ai
                  </a>
                </p>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Modèle Z.ai
                </label>
                <select
                  value={settings.zai_model || 'glm-4-flash'}
                  onChange={(e) => setSettings({ ...settings, zai_model: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {ZAI_MODELS.map((model) => (
                    <option key={model.id} value={model.id}>
                      {model.name} - {model.description}
                    </option>
                  ))}
                </select>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-sm text-blue-900">
                  <strong>Note:</strong> Z.ai propose des modèles gratuits et performants basés sur GLM-4.
                  Parfait pour démarrer sans coût initial.
                </p>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
