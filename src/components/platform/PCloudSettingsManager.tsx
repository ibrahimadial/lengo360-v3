import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { Cloud, Save, AlertCircle, CheckCircle, Database, HardDrive, Settings, Upload, Download, Trash2 } from 'lucide-react';

interface PCloudSettings {
  id: string;
  api_key: string;
  access_token: string | null;
  datacenter: 'api' | 'eapi';
  root_folder_id: number | null;
  enabled: boolean;
  auto_create_folders: boolean;
  folder_structure: any;
  max_file_size_mb: number;
  allowed_file_types: string[];
  created_at: string;
  updated_at: string;
}

interface StorageStats {
  totalCompanies: number;
  totalFiles: number;
  totalSizeBytes: number;
  averageSizePerCompany: number;
}

export default function PCloudSettingsManager() {
  const [settings, setSettings] = useState<PCloudSettings | null>(null);
  const [storageStats, setStorageStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [testingConnection, setTestingConnection] = useState(false);

  useEffect(() => {
    fetchSettings();
    fetchStorageStats();
  }, []);

  const fetchSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('pcloud_settings')
        .select('*')
        .single();

      if (error) throw error;
      setSettings(data);
    } catch (error) {
            setMessage({ type: 'error', text: 'Erreur lors du chargement des paramètres' });
    } finally {
      setLoading(false);
    }
  };

  const fetchStorageStats = async () => {
    try {
      // Get total companies using pCloud
      const { count: companiesCount } = await supabase
        .from('company_storage_usage')
        .select('*', { count: 'exact', head: true });

      // Get total files and size
      const { data: storageData } = await supabase
        .from('company_storage_usage')
        .select('total_files, total_size_bytes');

      let totalFiles = 0;
      let totalSize = 0;

      if (storageData) {
        totalFiles = storageData.reduce((sum, item) => sum + (item.total_files || 0), 0);
        totalSize = storageData.reduce((sum, item) => sum + (item.total_size_bytes || 0), 0);
      }

      setStorageStats({
        totalCompanies: companiesCount || 0,
        totalFiles,
        totalSizeBytes: totalSize,
        averageSizePerCompany: companiesCount ? totalSize / companiesCount : 0
      });
    } catch (error) {
          }
  };

  const handleSave = async () => {
    if (!settings) return;

    setSaving(true);
    setMessage(null);

    try {
      const { error } = await supabase
        .from('pcloud_settings')
        .update({
          api_key: settings.api_key,
          access_token: settings.access_token,
          datacenter: settings.datacenter,
          root_folder_id: settings.root_folder_id,
          enabled: settings.enabled,
          auto_create_folders: settings.auto_create_folders,
          max_file_size_mb: settings.max_file_size_mb,
          allowed_file_types: settings.allowed_file_types,
          updated_at: new Date().toISOString()
        })
        .eq('id', settings.id);

      if (error) throw error;

      setMessage({ type: 'success', text: 'Paramètres sauvegardés avec succès' });
      fetchSettings();
    } catch (error) {
            setMessage({ type: 'error', text: 'Erreur lors de la sauvegarde des paramètres' });
    } finally {
      setSaving(false);
    }
  };

  const testConnection = async () => {
    if (!settings?.api_key) {
      setMessage({ type: 'error', text: 'Veuillez entrer une API Key' });
      return;
    }

    setTestingConnection(true);
    setMessage(null);

    try {
      // Test connection by calling pCloud API
      const apiUrl = settings.datacenter === 'eapi' ? 'https://eapi.pcloud.com' : 'https://api.pcloud.com';
      const response = await fetch(`${apiUrl}/userinfo?access_token=${settings.api_key}`);
      const data = await response.json();

      if (data.result === 0) {
        setMessage({
          type: 'success',
          text: `Connexion réussie! Email: ${data.email || 'N/A'}, Quota: ${formatBytes(data.quota || 0)}`
        });
      } else {
        setMessage({ type: 'error', text: `Erreur de connexion: ${data.error || 'Inconnu'}` });
      }
    } catch (error) {
            setMessage({ type: 'error', text: 'Erreur lors du test de connexion' });
    } finally {
      setTestingConnection(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const addFileType = () => {
    if (!settings) return;
    const newType = prompt('Entrez le type de fichier (ex: pdf, doc, jpg):');
    if (newType && !settings.allowed_file_types.includes(newType.toLowerCase())) {
      setSettings({
        ...settings,
        allowed_file_types: [...settings.allowed_file_types, newType.toLowerCase()]
      });
    }
  };

  const removeFileType = (type: string) => {
    if (!settings) return;
    setSettings({
      ...settings,
      allowed_file_types: settings.allowed_file_types.filter(t => t !== type)
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!settings) {
    return (
      <div className="text-center py-12">
        <AlertCircle className="h-12 w-12 text-red-500 mx-auto mb-4" />
        <p className="text-gray-600">Impossible de charger les paramètres pCloud</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <Cloud className="h-8 w-8 text-blue-600" />
            Gestion du Stockage pCloud
          </h2>
          <p className="text-gray-600 mt-1">
            Configurez l'intégration pCloud pour le stockage des fichiers des abonnés
          </p>
        </div>
      </div>

      {/* Message */}
      {message && (
        <div className={`p-4 rounded-lg flex items-center gap-2 ${
          message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle className="h-5 w-5" />
          ) : (
            <AlertCircle className="h-5 w-5" />
          )}
          {message.text}
        </div>
      )}

      {/* Statistics */}
      {storageStats && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          <div className="bg-blue-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <Database className="h-5 w-5" />
              <span className="text-sm font-medium">Entreprises</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{storageStats.totalCompanies}</p>
          </div>

          <div className="bg-green-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <Upload className="h-5 w-5" />
              <span className="text-sm font-medium">Fichiers Total</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{storageStats.totalFiles.toLocaleString()}</p>
          </div>

          <div className="bg-purple-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <HardDrive className="h-5 w-5" />
              <span className="text-sm font-medium">Stockage Total</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatBytes(storageStats.totalSizeBytes)}</p>
          </div>

          <div className="bg-orange-50 p-4 rounded-lg">
            <div className="flex items-center gap-2 text-orange-600 mb-2">
              <Download className="h-5 w-5" />
              <span className="text-sm font-medium">Moy. / Entreprise</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatBytes(storageStats.averageSizePerCompany)}</p>
          </div>
        </div>
      )}

      {/* Settings Form */}
      <div className="bg-white rounded-lg shadow p-6 space-y-6">
        {/* Enable/Disable */}
        <div className="flex items-center justify-between p-4 bg-gray-50 rounded-lg">
          <div>
            <h3 className="font-semibold text-gray-900">Activer le stockage pCloud</h3>
            <p className="text-sm text-gray-600">
              Tous les fichiers des abonnés seront stockés sur pCloud
            </p>
          </div>
          <label className="relative inline-flex items-center cursor-pointer">
            <input
              type="checkbox"
              checked={settings.enabled}
              onChange={(e) => setSettings({ ...settings, enabled: e.target.checked })}
              className="sr-only peer"
            />
            <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
          </label>
        </div>

        {/* API Configuration */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900 flex items-center gap-2">
            <Settings className="h-5 w-5" />
            Configuration de l'API
          </h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                API Key / Access Token
              </label>
              <input
                type="password"
                value={settings.api_key}
                onChange={(e) => setSettings({ ...settings, api_key: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Votre API Key pCloud"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Datacenter
              </label>
              <select
                value={settings.datacenter}
                onChange={(e) => setSettings({ ...settings, datacenter: e.target.value as 'api' | 'eapi' })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="eapi">Europe (eapi.pcloud.com)</option>
                <option value="api">USA (api.pcloud.com)</option>
              </select>
            </div>
          </div>

          <button
            onClick={testConnection}
            disabled={testingConnection}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
          >
            {testingConnection ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Test en cours...
              </>
            ) : (
              <>
                <CheckCircle className="h-4 w-4" />
                Tester la connexion
              </>
            )}
          </button>
        </div>

        {/* File Settings */}
        <div className="space-y-4">
          <h3 className="font-semibold text-gray-900">Paramètres des Fichiers</h3>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Taille maximale (MB)
              </label>
              <input
                type="number"
                value={settings.max_file_size_mb}
                onChange={(e) => setSettings({ ...settings, max_file_size_mb: parseInt(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                min="1"
                max="1000"
              />
            </div>

            <div>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.auto_create_folders}
                  onChange={(e) => setSettings({ ...settings, auto_create_folders: e.target.checked })}
                  className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
                />
                <span className="text-sm font-medium text-gray-700">
                  Créer automatiquement les dossiers
                </span>
              </label>
              <p className="text-sm text-gray-500 mt-1">
                Structure: /pays/entreprise/module/année/mois
              </p>
            </div>
          </div>

          {/* Allowed File Types */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Types de fichiers autorisés
            </label>
            <div className="flex flex-wrap gap-2 mb-2">
              {settings.allowed_file_types.map(type => (
                <span
                  key={type}
                  className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-800 rounded-full text-sm"
                >
                  .{type}
                  <button
                    onClick={() => removeFileType(type)}
                    className="hover:text-blue-900"
                  >
                    <Trash2 className="h-3 w-3" />
                  </button>
                </span>
              ))}
            </div>
            <button
              onClick={addFileType}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              + Ajouter un type
            </button>
          </div>
        </div>

        {/* Save Button */}
        <div className="flex justify-end pt-4 border-t">
          <button
            onClick={handleSave}
            disabled={saving}
            className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center gap-2"
          >
            {saving ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                Sauvegarde...
              </>
            ) : (
              <>
                <Save className="h-4 w-4" />
                Sauvegarder les paramètres
              </>
            )}
          </button>
        </div>
      </div>

      {/* Documentation */}
      <div className="bg-blue-50 rounded-lg p-6">
        <h3 className="font-semibold text-blue-900 mb-2">Documentation pCloud</h3>
        <ul className="text-sm text-blue-800 space-y-1">
          <li>• Créez un compte sur <a href="https://www.pcloud.com" target="_blank" rel="noopener noreferrer" className="underline">pcloud.com</a></li>
          <li>• Obtenez votre API Key depuis les paramètres de votre compte</li>
          <li>• Choisissez le datacenter proche de vos utilisateurs (Europe ou USA)</li>
          <li>• Tous les fichiers uploadés par les abonnés seront stockés dans votre compte pCloud</li>
          <li>• Chaque entreprise aura son propre dossier organisé automatiquement</li>
        </ul>
      </div>
    </div>
  );
}
