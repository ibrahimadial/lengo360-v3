import { useState, useEffect } from 'react';
import { CreditCard, Save, AlertCircle, Settings, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface PaymentSettings {
  id?: string;
  company_id: string;
  lengo_pay_enabled: boolean;
  lengo_pay_license_key: string;
  lengo_pay_website_id: string;
  lengo_pay_callback_url: string;
}

export default function PaymentSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testResults, setTestResults] = useState<any>(null);
  const [companyId, setCompanyId] = useState<string>('');
  const [showConfigModal, setShowConfigModal] = useState(false);
  const { user } = useAuth();

  const [settings, setSettings] = useState<PaymentSettings>({
    company_id: '',
    lengo_pay_enabled: false,
    lengo_pay_license_key: '',
    lengo_pay_website_id: '',
    lengo_pay_callback_url: '',
  });

  useEffect(() => {
    loadSettings();
  }, [user]);

  const loadSettings = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      const { data: existingSettings } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (existingSettings) {
        setSettings({
          company_id: existingSettings.company_id,
          lengo_pay_enabled: existingSettings.lengo_pay_enabled || false,
          lengo_pay_license_key: existingSettings.lengo_pay_license_key || '',
          lengo_pay_website_id: existingSettings.lengo_pay_website_id || '',
          lengo_pay_callback_url: existingSettings.lengo_pay_callback_url || '',
        });
      } else {
        setSettings(prev => ({ ...prev, company_id: profile.company_id }));
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleTestConnection = async () => {
    if (!settings.lengo_pay_license_key || !settings.lengo_pay_website_id) {
      alert('Veuillez d\'abord sauvegarder vos identifiants Lengo Pay');
      return;
    }

    setTesting(true);
    setTestResults(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Non authentifié');

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/test-lengo-pay`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'Content-Type': 'application/json',
        },
      });

      const result = await response.json();
      setTestResults(result);

      if (result.recommendation && result.recommendation.includes('Use format')) {
        alert(`Test réussi ! ${result.recommendation}`);
      } else {
        alert('Aucun format n\'a fonctionné. Vérifiez vos identifiants.');
      }
    } catch (error: any) {
      alert(`Erreur lors du test: ${error.message}`);
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!companyId) {
      alert('Erreur: ID de l\'entreprise non trouvé');
      return;
    }

    if (!settings.lengo_pay_license_key || !settings.lengo_pay_website_id) {
      alert('Veuillez remplir la License Key et le Website ID');
      return;
    }

    setSaving(true);
    try {
      const { data, error } = await supabase
        .from('payment_settings')
        .upsert({
          company_id: companyId,
          lengo_pay_enabled: settings.lengo_pay_enabled,
          lengo_pay_license_key: settings.lengo_pay_license_key,
          lengo_pay_website_id: settings.lengo_pay_website_id,
          lengo_pay_callback_url: settings.lengo_pay_callback_url || 'https://hqhxrjpunbazunkvvfuj.supabase.co/functions/v1/lengo-pay-webhook',
          updated_at: new Date().toISOString(),
        }, {
          onConflict: 'company_id'
        })
        .select();

      if (error) {
        throw new Error(`${error.message}${error.details ? ' - ' + error.details : ''}${error.hint ? ' (Conseil: ' + error.hint + ')' : ''}`);
      }


      await loadSettings();

      alert('Paramètres Lengo Pay sauvegardés avec succès !');
    } catch (error: any) {
      const errorMsg = error.message || error.toString() || 'Erreur inconnue';
      alert(`Erreur lors de l'enregistrement:\n\n${errorMsg}\n\nVérifiez la console pour plus de détails.`);
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
            <CreditCard className="text-green-600" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Paramètres de Paiement</h2>
            <p className="text-sm text-gray-600">Configurez Lengo Pay pour vos transactions</p>
          </div>
        </div>
        <button
          onClick={handleSave}
          disabled={saving}
          className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 flex items-center gap-2"
        >
          <Save size={16} />
          {saving ? 'Enregistrement...' : 'Enregistrer'}
        </button>
      </div>

      <div className="bg-gradient-to-br from-green-50 to-blue-50 rounded-xl border-2 border-green-200 p-8">
        <div className="flex items-start justify-between mb-6">
          <div className="flex items-center gap-4">
            <div className="w-16 h-16 bg-white rounded-lg shadow-md flex items-center justify-center">
              <CreditCard className="text-green-600" size={32} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Lengo Pay</h3>
              <p className="text-gray-600">Plateforme de paiement tout-en-un</p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <label className="relative inline-flex items-center cursor-pointer">
              <input
                type="checkbox"
                checked={settings.lengo_pay_enabled}
                onChange={(e) => setSettings({ ...settings, lengo_pay_enabled: e.target.checked })}
                className="sr-only peer"
              />
              <div className="w-14 h-7 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-green-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-green-600"></div>
            </label>
            <span className="text-sm font-semibold text-gray-700">
              {settings.lengo_pay_enabled ? 'Activé' : 'Désactivé'}
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-2">Paiements clients</h4>
            <p className="text-sm text-gray-600">Orange Money, MTN MoMo, Cartes bancaires</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-2">Versements salaires</h4>
            <p className="text-sm text-gray-600">Virements automatiques vers comptes Lengo Pay</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-2">Primes & bonus</h4>
            <p className="text-sm text-gray-600">Paiements ponctuels aux employés</p>
          </div>
          <div className="bg-white rounded-lg p-4 border border-gray-200">
            <h4 className="font-semibold text-gray-900 mb-2">Abonnements</h4>
            <p className="text-sm text-gray-600">Paiement des modules de l'application</p>
          </div>
        </div>

        <button
          onClick={() => setShowConfigModal(true)}
          className="w-full px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors flex items-center justify-center gap-2 font-semibold"
        >
          <Settings size={20} />
          Configurer l'API Lengo Pay
        </button>
      </div>

      {showConfigModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg shadow-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">Configuration Lengo Pay</h3>
              <button
                onClick={() => setShowConfigModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-white rounded-lg border border-gray-200 p-6">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Identifiants API</h4>
                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      License Key *
                    </label>
                    <input
                      type="password"
                      value={settings.lengo_pay_license_key}
                      onChange={(e) => setSettings({ ...settings, lengo_pay_license_key: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg font-mono text-sm"
                      placeholder="Votre clé de licence Lengo Pay"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Utilisée pour l'authentification Basic Auth (ne jamais partager)
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Website ID *
                    </label>
                    <input
                      type="text"
                      value={settings.lengo_pay_website_id}
                      onChange={(e) => setSettings({ ...settings, lengo_pay_website_id: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                      placeholder="Identifiant unique de votre site"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Identifiant unique fourni par Lengo Pay pour votre site web
                    </p>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Callback URL
                    </label>
                    <input
                      type="url"
                      value={settings.lengo_pay_callback_url}
                      onChange={(e) => setSettings({ ...settings, lengo_pay_callback_url: e.target.value })}
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg text-sm"
                      placeholder="https://hqhxrjpunbazunkvvfuj.supabase.co/functions/v1/lengo-pay-webhook"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      URL pour recevoir les notifications de statut (HTTPS obligatoire)
                    </p>
                    <p className="text-xs text-green-600 mt-1">
                      Par défaut: https://hqhxrjpunbazunkvvfuj.supabase.co/functions/v1/lengo-pay-webhook
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                <h4 className="font-medium text-green-900 mb-2 flex items-center gap-2">
                  <AlertCircle size={18} />
                  Comment obtenir vos identifiants API ?
                </h4>
                <div className="text-sm text-green-800 space-y-2">
                  <p>1. Créez un compte sur <strong>portal.lengopay.com</strong></p>
                  <p>2. Accédez à votre tableau de bord</p>
                  <p>3. Allez dans <strong>Paramètres → API</strong></p>
                  <p>4. Récupérez votre <strong>License Key</strong> et votre <strong>Website ID</strong></p>
                  <p>5. Copiez ces identifiants et collez-les ci-dessus</p>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-medium text-blue-900 mb-2">Endpoints API</h4>
                <div className="text-xs text-blue-800 space-y-2 font-mono">
                  <div className="bg-white p-2 rounded border border-blue-200">
                    <strong>Initier paiement:</strong><br />
                    POST https://portal.lengopay.com/api/v2/payments
                  </div>
                  <div className="bg-white p-2 rounded border border-blue-200">
                    <strong>Vérifier statut:</strong><br />
                    POST https://portal.lengopay.com/api/v2/transaction/status
                  </div>
                </div>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4">
              <div className="flex items-center justify-between gap-3">
                <button
                  onClick={handleTestConnection}
                  disabled={testing || !settings.lengo_pay_license_key || !settings.lengo_pay_website_id}
                  className="px-4 py-2 border border-blue-300 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 disabled:opacity-50 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                >
                  <AlertCircle size={18} />
                  {testing ? 'Test en cours...' : 'Tester la connexion'}
                </button>
                <div className="flex gap-3">
                  <button
                    onClick={() => setShowConfigModal(false)}
                    className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
                  >
                    Annuler
                  </button>
                  <button
                    onClick={() => {
                      handleSave();
                      setShowConfigModal(false);
                    }}
                    disabled={saving}
                    className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 disabled:cursor-not-allowed transition-colors flex items-center gap-2"
                  >
                    <Save size={18} />
                    {saving ? 'Enregistrement...' : 'Enregistrer'}
                  </button>
                </div>
              </div>

              {testResults && (
                <div className="mt-4 p-4 bg-white border border-gray-200 rounded-lg">
                  <h5 className="font-semibold text-gray-900 mb-2">Résultats du test</h5>
                  <div className="space-y-2 text-sm">
                    {testResults.results?.map((result: any, index: number) => (
                      <div
                        key={index}
                        className={`p-2 rounded ${
                          result.success
                            ? 'bg-green-50 text-green-800 border border-green-200'
                            : 'bg-red-50 text-red-800 border border-red-200'
                        }`}
                      >
                        <strong>{result.format}:</strong>{' '}
                        {result.success ? '✓ Succès' : `✗ Échec (${result.status || result.error})`}
                      </div>
                    ))}
                  </div>
                  {testResults.recommendation && (
                    <div className="mt-3 p-3 bg-blue-50 border border-blue-200 rounded text-blue-900 font-medium">
                      {testResults.recommendation}
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
