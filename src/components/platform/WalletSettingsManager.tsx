import React, { useState, useEffect } from 'react';
import { Wallet, Apple, Chrome, Key, Shield, Save, AlertCircle, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface WalletSettings {
  id: string;
  apple_team_id: string;
  apple_pass_type_id: string;
  apple_certificate: string;
  google_issuer_id: string;
  google_api_key: string;
  is_apple_enabled: boolean;
  is_google_enabled: boolean;
}

export default function WalletSettingsManager() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [settings, setSettings] = useState<WalletSettings>({
    id: '',
    apple_team_id: '',
    apple_pass_type_id: '',
    apple_certificate: '',
    google_issuer_id: '',
    google_api_key: '',
    is_apple_enabled: false,
    is_google_enabled: false,
  });
  const [showAppleCertificate, setShowAppleCertificate] = useState(false);
  const [showGoogleKey, setShowGoogleKey] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);

  useEffect(() => {
    loadSettings();
  }, []);

  const loadSettings = async () => {
    try {
      setLoading(true);

      const { data, error } = await supabase
        .from('wallet_settings')
        .select('*')
        .single();

      if (error) throw error;

      if (data) {
        setSettings(data as WalletSettings);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    try {
      setSaving(true);
      setSaveSuccess(false);

      const { error } = await supabase
        .from('wallet_settings')
        .update({
          apple_team_id: settings.apple_team_id,
          apple_pass_type_id: settings.apple_pass_type_id,
          apple_certificate: settings.apple_certificate,
          google_issuer_id: settings.google_issuer_id,
          google_api_key: settings.google_api_key,
          is_apple_enabled: settings.is_apple_enabled,
          is_google_enabled: settings.is_google_enabled,
        })
        .eq('id', settings.id);

      if (error) throw error;

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3000);
    } catch (error: any) {
      alert('Erreur lors de la sauvegarde: ' + error.message);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Wallet className="w-5 h-5 text-blue-600" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-gray-900">Configuration des Wallets</h3>
              <p className="text-sm text-gray-600">Configurez Apple Wallet et Google Wallet pour les cartes de visite virtuelles</p>
            </div>
          </div>
        </div>

        <div className="p-6 space-y-8">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start space-x-3">
              <AlertCircle className="w-5 h-5 text-blue-600 flex-shrink-0 mt-0.5" />
              <div className="text-sm text-blue-800">
                <p className="font-medium mb-1">Information importante</p>
                <p>Les cartes de visite virtuelles permettent à vos utilisateurs d'ajouter leurs coordonnées professionnelles directement dans Apple Wallet ou Google Wallet. Configurez les paramètres ci-dessous pour activer ces fonctionnalités.</p>
              </div>
            </div>
          </div>

          <div className="space-y-6">
            <div className="border border-gray-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Apple className="w-6 h-6" />
                  <h4 className="text-lg font-semibold text-gray-900">Apple Wallet</h4>
                </div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.is_apple_enabled}
                    onChange={(e) => setSettings({ ...settings, is_apple_enabled: e.target.checked })}
                    className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Activé</span>
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Team ID
                  </label>
                  <input
                    type="text"
                    value={settings.apple_team_id}
                    onChange={(e) => setSettings({ ...settings, apple_team_id: e.target.value })}
                    placeholder="Ex: 9JA89QQLNQ"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Trouvez votre Team ID dans votre compte Apple Developer
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Pass Type ID
                  </label>
                  <input
                    type="text"
                    value={settings.apple_pass_type_id}
                    onChange={(e) => setSettings({ ...settings, apple_pass_type_id: e.target.value })}
                    placeholder="Ex: pass.com.votreentreprise.businesscard"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Créez un Pass Type ID dans votre compte Apple Developer
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Certificat Apple (.p12)
                  </label>
                  <div className="relative">
                    <input
                      type={showAppleCertificate ? 'text' : 'password'}
                      value={settings.apple_certificate}
                      onChange={(e) => setSettings({ ...settings, apple_certificate: e.target.value })}
                      placeholder="Certificat en base64..."
                      className="w-full px-4 py-2 pr-24 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <button
                      type="button"
                      onClick={() => setShowAppleCertificate(!showAppleCertificate)}
                      className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 text-xs text-blue-600 hover:bg-blue-50 rounded"
                    >
                      {showAppleCertificate ? 'Masquer' : 'Afficher'}
                    </button>
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Encodez votre certificat .p12 en base64 et collez-le ici
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h5 className="text-sm font-semibold text-gray-900 mb-2">Comment obtenir les informations Apple Wallet ?</h5>
                <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
                  <li>Connectez-vous à <a href="https://developer.apple.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Apple Developer</a></li>
                  <li>Créez un Pass Type ID dans la section "Certificates, Identifiers & Profiles"</li>
                  <li>Générez un certificat pour ce Pass Type ID</li>
                  <li>Téléchargez le certificat et convertissez-le en base64</li>
                  <li>Copiez votre Team ID depuis Account → Membership</li>
                </ol>
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3">
                  <Chrome className="w-6 h-6 text-green-600" />
                  <h4 className="text-lg font-semibold text-gray-900">Google Wallet</h4>
                </div>
                <label className="flex items-center space-x-2 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={settings.is_google_enabled}
                    onChange={(e) => setSettings({ ...settings, is_google_enabled: e.target.checked })}
                    className="w-5 h-5 text-green-600 rounded focus:ring-2 focus:ring-green-500"
                  />
                  <span className="text-sm font-medium text-gray-700">Activé</span>
                </label>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Issuer ID
                  </label>
                  <input
                    type="text"
                    value={settings.google_issuer_id}
                    onChange={(e) => setSettings({ ...settings, google_issuer_id: e.target.value })}
                    placeholder="Ex: 3388000000000000000"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                  />
                  <p className="mt-1 text-xs text-gray-500">
                    Trouvez votre Issuer ID dans Google Pay & Wallet Console
                  </p>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Service Account JSON
                  </label>
                  <div className="relative">
                    <textarea
                      value={settings.google_api_key}
                      onChange={(e) => setSettings({ ...settings, google_api_key: e.target.value })}
                      placeholder='{"type":"service_account","project_id":"...","private_key":"..."}'
                      rows={6}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent font-mono text-xs"
                    />
                  </div>
                  <p className="mt-1 text-xs text-gray-500">
                    Collez le contenu complet du fichier Service Account JSON téléchargé depuis Google Cloud Console
                  </p>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <h5 className="text-sm font-semibold text-gray-900 mb-2">Comment obtenir les informations Google Wallet ?</h5>
                <ol className="text-sm text-gray-600 space-y-1 list-decimal list-inside">
                  <li>Créez un projet dans <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Cloud Console</a></li>
                  <li>Activez l'API "Google Wallet API" dans votre projet</li>
                  <li>Allez dans "APIs & Services" → "Credentials"</li>
                  <li>Créez un "Service Account" avec le rôle "Service Account Token Creator"</li>
                  <li>Créez une clé JSON pour ce Service Account et téléchargez-la</li>
                  <li>Connectez-vous à <a href="https://pay.google.com/business/console" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Google Pay & Wallet Console</a></li>
                  <li>Créez un compte émetteur et notez votre Issuer ID (format: 3388000000XXXXXXXXX)</li>
                  <li>Collez le contenu complet du fichier JSON téléchargé dans le champ ci-dessus</li>
                </ol>
                <div className="mt-3 p-3 bg-yellow-50 border border-yellow-200 rounded">
                  <p className="text-xs text-yellow-800">
                    <strong>Important:</strong> Consultez le fichier GOOGLE-WALLET-SETUP-GUIDE.md pour un guide détaillé étape par étape.
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <div className="flex items-center space-x-2">
              <Shield className="w-5 h-5 text-gray-400" />
              <span className="text-sm text-gray-600">Les informations sensibles sont cryptées dans la base de données</span>
            </div>
            <div className="flex items-center space-x-3">
              {saveSuccess && (
                <div className="flex items-center space-x-2 text-green-600">
                  <CheckCircle className="w-5 h-5" />
                  <span className="text-sm font-medium">Sauvegardé avec succès</span>
                </div>
              )}
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center space-x-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                <Save className="w-5 h-5" />
                <span>{saving ? 'Sauvegarde...' : 'Sauvegarder'}</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
        <div className="flex items-start space-x-3">
          <AlertCircle className="w-5 h-5 text-yellow-600 flex-shrink-0 mt-0.5" />
          <div className="text-sm text-yellow-800">
            <p className="font-medium mb-1">Note de sécurité</p>
            <p>Les certificats et clés API doivent être conservés en toute sécurité. Ne les partagez jamais publiquement. En production, il est recommandé d'utiliser un système de gestion des secrets (comme HashiCorp Vault ou AWS Secrets Manager).</p>
          </div>
        </div>
      </div>
    </div>
  );
}
