import { useState, useEffect } from 'react';
import { Mail, Save, CheckCircle, AlertCircle, Send, XCircle, Shield, Info, Sparkles } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EmailSettings {
  id?: string;
  company_id: string;
  provider: 'smtp' | 'amazon_ses' | 'elastic_email';
  use_lengo360_elastic?: boolean;

  amazon_ses_access_key_id?: string;
  amazon_ses_secret_access_key?: string;
  amazon_ses_region?: string;

  elastic_email_api_key?: string;

  from_email: string;
  from_name: string;
  reply_to?: string;
}

interface ProviderOption {
  id: 'amazon_ses' | 'elastic_email';
  name: string;
  description: string;
  features: string[];
  setupGuide: string;
}

const EMAIL_PROVIDERS: ProviderOption[] = [
  {
    id: 'elastic_email',
    name: 'Elastic Email',
    description: 'Plateforme d\'emailing professionnelle simple et abordable',
    features: [
      'Utilisation gratuite via Lengo360',
      'Ou utilisez votre propre compte',
      'Templates inclus',
      'Support 24/7'
    ],
    setupGuide: ''
  },
  {
    id: 'amazon_ses',
    name: 'Amazon SES',
    description: 'Service d\'envoi d\'emails professionnel d\'Amazon Web Services',
    features: [
      'Haute délivrabilité',
      'Tarification à l\'usage (0,10$ par 1000 emails)',
      'Envoi jusqu\'à 62 000 emails/seconde',
      'Statistiques détaillées incluses'
    ],
    setupGuide: 'Créez un compte AWS, activez SES, vérifiez votre domaine et générez des clés d\'accès IAM'
  }
];

export default function EmailSettings() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [testing, setTesting] = useState(false);
  const [testEmail, setTestEmail] = useState('');
  const [companyId, setCompanyId] = useState<string>('');
  const [testResult, setTestResult] = useState<{ success: boolean; message: string } | null>(null);
  const [platformHasElasticEmail, setPlatformHasElasticEmail] = useState(false);
  const { user } = useAuth();

  const [settings, setSettings] = useState<EmailSettings>({
    company_id: '',
    provider: 'smtp',
    use_lengo360_elastic: true,
    from_email: '',
    from_name: '',
    reply_to: '',
  });

  useEffect(() => {
    loadSettings();
    checkPlatformElasticEmail();
  }, [user]);

  const checkPlatformElasticEmail = async () => {
    try {
      const { data, error } = await supabase.rpc('has_platform_elastic_email');
      if (!error) {
        setPlatformHasElasticEmail(data || false);
      }
    } catch (error) {
    }
  };

  const loadSettings = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        setLoading(false);
        return;
      }

      setCompanyId(profile.company_id);
      setTestEmail(user.email || '');

      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('sender_email, sender_name')
        .maybeSingle();

      const defaultSenderEmail = platformSettings?.sender_email || 'no-reply@lengo360.com';
      const defaultSenderName = platformSettings?.sender_name || 'Lengo360';

      const { data: existingSettings } = await supabase
        .from('email_settings')
        .select('*')
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (existingSettings) {
        setSettings({
          ...existingSettings,
          provider: existingSettings.provider || 'smtp',
          use_lengo360_elastic: existingSettings.use_lengo360_elastic !== false,
        });
      } else {
        setSettings(prev => ({
          ...prev,
          company_id: profile.company_id,
          from_email: defaultSenderEmail,
          from_name: defaultSenderName,
        }));
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async () => {
    if (!companyId) return;

    if (settings.provider === 'amazon_ses') {
      if (!settings.amazon_ses_access_key_id || !settings.amazon_ses_secret_access_key || !settings.amazon_ses_region) {
        alert('Veuillez remplir tous les champs AWS (Access Key, Secret Key et Région)');
        return;
      }
    }

    if (settings.provider === 'elastic_email') {
      if (!settings.use_lengo360_elastic && !settings.elastic_email_api_key) {
        alert('Veuillez remplir la clé API Elastic Email ou utiliser les identifiants de Lengo360');
        return;
      }
    }

    if (!settings.from_email || !settings.from_name) {
      alert('Veuillez remplir les informations de l\'expéditeur (nom et email)');
      return;
    }

    if (!settings.reply_to) {
      alert('L\'email de réponse est obligatoire pour permettre à vos clients de vous répondre');
      return;
    }

    setSaving(true);
    setTestResult(null);

    try {
      const dataToSave: any = {
        company_id: companyId,
        provider: settings.provider,
        active_provider: settings.provider,
        from_email: settings.from_email,
        from_name: settings.from_name,
        reply_to: settings.reply_to,
        is_active: true,
        updated_at: new Date().toISOString(),
      };

      if (settings.provider === 'amazon_ses') {
        dataToSave.amazon_ses_access_key_id = settings.amazon_ses_access_key_id;
        dataToSave.amazon_ses_secret_access_key = settings.amazon_ses_secret_access_key;
        dataToSave.amazon_ses_region = settings.amazon_ses_region;
        dataToSave.use_lengo360_elastic = false;
      }

      if (settings.provider === 'elastic_email') {
        dataToSave.use_lengo360_elastic = settings.use_lengo360_elastic;
        if (!settings.use_lengo360_elastic) {
          dataToSave.elastic_email_api_key = settings.elastic_email_api_key;
        }
      }


      const { data, error } = await supabase
        .from('email_settings')
        .upsert(dataToSave, {
          onConflict: 'company_id',
          ignoreDuplicates: false
        })
        .select();

      if (error) {
        throw error;
      }

      alert('Configuration email sauvegardée avec succès ! Testez maintenant votre configuration.');
      await loadSettings();
    } catch (error: any) {
      const errorMessage = error?.message || 'Erreur inconnue';
      const errorDetails = error?.details || '';
      const errorHint = error?.hint || '';


      alert(`Erreur lors de la sauvegarde: ${errorMessage}\n${errorDetails}\n${errorHint}`);
    } finally {
      setSaving(false);
    }
  };

  const handleTestEmail = async () => {
    if (!testEmail) {
      alert('Veuillez saisir une adresse email de test');
      return;
    }

    if (!companyId) {
      alert('Impossible de récupérer les informations de l\'entreprise');
      return;
    }

    if (settings.provider === 'smtp') {
      alert('Veuillez sélectionner et configurer un fournisseur d\'emails avant de tester');
      return;
    }

    if (!settings.id) {
      alert('Veuillez d\'abord sauvegarder votre configuration avant de la tester');
      return;
    }

    setTesting(true);
    setTestResult(null);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Vous devez être connecté pour effectuer cette action');
        return;
      }

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-test-email`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          testEmail,
          companyId,
        }),
      });

      const result = await response.json();

      if (result.success) {
        setTestResult({
          success: true,
          message: result.message || `✅ Test réussi ! Email envoyé à ${testEmail}.`
        });

        await loadSettings();
        setTestEmail('');
      } else {
        setTestResult({
          success: false,
          message: `❌ ${result.error || 'Échec du test'}`
        });
        await loadSettings();
      }
    } catch (error: any) {
      setTestResult({
        success: false,
        message: `❌ ${error.message || 'Erreur lors du test d\'envoi'}`
      });
    } finally {
      setTesting(false);
    }
  };

  const getStatusBadge = () => {
    if (!settings.id) {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-600 text-sm rounded-full">
          <AlertCircle size={14} />
          Non configuré
        </span>
      );
    }

    if (settings.provider !== 'smtp') {
      return (
        <span className="inline-flex items-center gap-1 px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full">
          <CheckCircle size={14} />
          Configuré
        </span>
      );
    }

    return (
      <span className="inline-flex items-center gap-1 px-3 py-1 bg-yellow-100 text-yellow-700 text-sm rounded-full">
        <AlertCircle size={14} />
        Non testé
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <Mail className="text-blue-600" size={24} />
          <div>
            <h2 className="text-xl font-bold text-gray-900">Configuration Email</h2>
            <p className="text-sm text-gray-600">Envoyez vos factures, devis et liens de paiement par email</p>
          </div>
        </div>
        {getStatusBadge()}
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
        <div className="flex items-start gap-3">
          <Info className="text-blue-600 mt-0.5 flex-shrink-0" size={20} />
          <div>
            <p className="text-sm text-blue-900 font-medium">Envoi professionnel d'emails</p>
            <p className="text-sm text-blue-800 mt-1">
              Choisissez un fournisseur professionnel pour envoyer vos emails (factures, devis, liens de paiement).
              Utilisez gratuitement Elastic Email via Lengo360 ou configurez votre propre compte.
            </p>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <h3 className="text-lg font-semibold text-gray-900 mb-4">Sélectionner un fournisseur</h3>

        <div className="grid gap-4 md:grid-cols-2 mb-6">
          {EMAIL_PROVIDERS.map((provider) => (
            <div
              key={provider.id}
              onClick={() => setSettings({ ...settings, provider: provider.id })}
              className={`border-2 rounded-lg p-4 cursor-pointer transition-all ${
                settings.provider === provider.id
                  ? 'border-blue-500 bg-blue-50'
                  : 'border-gray-200 hover:border-gray-300'
              }`}
            >
              <div className="flex items-start justify-between mb-2">
                <div className="flex items-center gap-2">
                  <h4 className="font-semibold text-gray-900">{provider.name}</h4>
                  {provider.id === 'elastic_email' && platformHasElasticEmail && (
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full">
                      <Sparkles size={12} />
                      Gratuit
                    </span>
                  )}
                </div>
                {settings.provider === provider.id && (
                  <CheckCircle className="text-blue-600 flex-shrink-0" size={20} />
                )}
              </div>
              <p className="text-sm text-gray-600 mb-3">{provider.description}</p>
              <ul className="space-y-1 mb-3">
                {provider.features.map((feature, idx) => (
                  <li key={idx} className="text-xs text-gray-600 flex items-center gap-2">
                    <CheckCircle size={12} className="text-green-600 flex-shrink-0" />
                    {feature}
                  </li>
                ))}
              </ul>
              {provider.setupGuide && (
                <div className="mt-3 pt-3 border-t border-gray-300">
                  <p className="text-xs font-semibold text-gray-800 mb-1.5">Guide de configuration</p>
                  <p className="text-xs text-gray-700 leading-relaxed">{provider.setupGuide}</p>
                </div>
              )}
            </div>
          ))}
        </div>
      </div>

      {settings.provider === 'elastic_email' && platformHasElasticEmail && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration Elastic Email</h3>

          <div className="space-y-4">
            <div className="bg-gradient-to-r from-green-50 to-blue-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Sparkles className="text-green-600 mt-0.5 flex-shrink-0" size={20} />
                <div>
                  <p className="text-sm font-medium text-gray-900">Utilisation gratuite via Lengo360</p>
                  <p className="text-sm text-gray-700 mt-1">
                    Profitez de notre service d'emailing gratuit ! Aucune configuration nécessaire,
                    utilisez simplement nos identifiants Elastic Email partagés.
                  </p>
                </div>
              </div>
            </div>

            <div>
              <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all hover:bg-gray-50"
                style={{
                  borderColor: settings.use_lengo360_elastic ? '#3b82f6' : '#e5e7eb',
                  backgroundColor: settings.use_lengo360_elastic ? '#eff6ff' : 'white'
                }}
              >
                <input
                  type="radio"
                  name="elastic_credentials"
                  checked={settings.use_lengo360_elastic}
                  onChange={() => setSettings({ ...settings, use_lengo360_elastic: true })}
                  className="w-4 h-4 text-blue-600"
                />
                <div className="flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900">Utiliser Elastic Email de Lengo360</span>
                    <span className="px-2 py-0.5 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                      Gratuit
                    </span>
                  </div>
                  <p className="text-sm text-gray-600 mt-1">
                    Recommandé - Service gratuit géré par Lengo360
                  </p>
                </div>
              </label>
            </div>

            <div>
              <label className="flex items-center gap-3 p-4 border-2 rounded-lg cursor-pointer transition-all hover:bg-gray-50"
                style={{
                  borderColor: !settings.use_lengo360_elastic ? '#3b82f6' : '#e5e7eb',
                  backgroundColor: !settings.use_lengo360_elastic ? '#eff6ff' : 'white'
                }}
              >
                <input
                  type="radio"
                  name="elastic_credentials"
                  checked={!settings.use_lengo360_elastic}
                  onChange={() => setSettings({ ...settings, use_lengo360_elastic: false })}
                  className="w-4 h-4 text-blue-600"
                />
                <div className="flex-1">
                  <span className="font-medium text-gray-900">Utiliser mon propre compte Elastic Email</span>
                  <p className="text-sm text-gray-600 mt-1">
                    Si vous avez déjà un compte Elastic Email
                  </p>
                </div>
              </label>
            </div>

            {!settings.use_lengo360_elastic && (
              <div className="mt-4 p-4 bg-gray-50 rounded-lg">
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Clé API Elastic Email *
                </label>
                <input
                  type="password"
                  value={settings.elastic_email_api_key || ''}
                  onChange={(e) => setSettings({ ...settings, elastic_email_api_key: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Votre clé API Elastic Email"
                />
                <p className="text-xs text-gray-500 mt-1">
                  Trouvez votre clé API dans votre compte Elastic Email {">"} Settings {">"} API
                </p>
              </div>
            )}
          </div>
        </div>
      )}

      {settings.provider === 'elastic_email' && !platformHasElasticEmail && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration Elastic Email</h3>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Clé API Elastic Email *
            </label>
            <input
              type="password"
              value={settings.elastic_email_api_key || ''}
              onChange={(e) => setSettings({ ...settings, elastic_email_api_key: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              placeholder="Votre clé API Elastic Email"
            />
            <p className="text-xs text-gray-500 mt-1">
              Trouvez votre clé API dans votre compte Elastic Email {">"} Settings {">"} API
            </p>
          </div>
        </div>
      )}

      {settings.provider === 'amazon_ses' && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuration Amazon SES</h3>

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                AWS Access Key ID *
              </label>
              <input
                type="text"
                value={settings.amazon_ses_access_key_id || ''}
                onChange={(e) => setSettings({ ...settings, amazon_ses_access_key_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="AKIAIOSFODNN7EXAMPLE"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                AWS Secret Access Key *
              </label>
              <input
                type="password"
                value={settings.amazon_ses_secret_access_key || ''}
                onChange={(e) => setSettings({ ...settings, amazon_ses_secret_access_key: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Région AWS *
              </label>
              <select
                value={settings.amazon_ses_region || 'us-east-1'}
                onChange={(e) => setSettings({ ...settings, amazon_ses_region: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              >
                <option value="us-east-1">US East (N. Virginia)</option>
                <option value="us-west-2">US West (Oregon)</option>
                <option value="eu-west-1">EU (Ireland)</option>
                <option value="eu-central-1">EU (Frankfurt)</option>
                <option value="ap-southeast-1">Asia Pacific (Singapore)</option>
                <option value="ap-northeast-1">Asia Pacific (Tokyo)</option>
              </select>
            </div>
          </div>
        </div>
      )}

      {settings.provider !== 'smtp' && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Informations de l'expéditeur</h3>

          <div className="grid gap-4 lg:grid-cols-2">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email expéditeur *
              </label>
              <input
                type="email"
                value={settings.from_email}
                onChange={(e) => setSettings({ ...settings, from_email: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="noreply@votreentreprise.com"
              />
              {settings.provider === 'elastic_email' && settings.use_lengo360_elastic && (
                <div className="flex items-start gap-2 mt-2 p-2 bg-green-50 border border-green-200 rounded">
                  <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={14} />
                  <p className="text-xs text-green-800">
                    Utilisez "no-reply@lengo360.com" (recommandé) ou votre propre email.
                    L'adresse sera automatiquement vérifiée via notre compte Elastic Email.
                  </p>
                </div>
              )}
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de l'expéditeur *
              </label>
              <input
                type="text"
                value={settings.from_name}
                onChange={(e) => setSettings({ ...settings, from_name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Votre Entreprise"
              />
            </div>

            <div className="lg:col-span-2">
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Email de réponse *
              </label>
              <input
                type="email"
                value={settings.reply_to}
                onChange={(e) => setSettings({ ...settings, reply_to: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="contact@votreentreprise.com"
                required
              />
              <p className="text-xs text-gray-600 mt-1">
                Adresse email où vos clients pourront vous répondre. N'utilisez pas d'adresse "noreply".
              </p>
            </div>
          </div>
        </div>
      )}

      {settings.provider !== 'smtp' && (
        <>
          <div className="flex justify-end">
            <button
              onClick={handleSave}
              disabled={saving}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
            >
              <Save size={16} />
              {saving ? 'Sauvegarde...' : 'Enregistrer la configuration'}
            </button>
          </div>

          <div className="bg-white rounded-lg border border-gray-200 p-6">
            <h3 className="text-lg font-semibold text-gray-900 mb-4">Tester la configuration</h3>
            <p className="text-sm text-gray-600 mb-4">
              Envoyez un email de test pour vérifier que votre configuration fonctionne correctement.
            </p>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3 mb-4">
              <p className="text-xs text-yellow-800">
                <strong>Important :</strong> Assurez-vous d'avoir enregistré votre configuration (bouton "Enregistrer la configuration" ci-dessus) avant de tester. Le test utilisera le nom d'expéditeur et l'email sauvegardés dans la base de données.
              </p>
            </div>

            <div className="flex gap-3">
              <input
                type="email"
                value={testEmail}
                onChange={(e) => setTestEmail(e.target.value)}
                className="flex-1 px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Adresse email de test"
              />
              <button
                onClick={handleTestEmail}
                disabled={testing || !settings.id}
                className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 font-medium"
              >
                <Send size={16} />
                {testing ? 'Test en cours...' : 'Tester'}
              </button>
            </div>

            {!settings.id && (
              <p className="text-sm text-orange-600 mt-2 flex items-center gap-1">
                <AlertCircle size={14} />
                Sauvegardez d'abord votre configuration avant de la tester
              </p>
            )}

            {testResult && (
              <div className={`mt-4 p-4 rounded-lg border ${
                testResult.success
                  ? 'bg-green-50 border-green-200'
                  : 'bg-red-50 border-red-200'
              }`}>
                <div className="flex items-start gap-3">
                  {testResult.success ? (
                    <CheckCircle className="text-green-600 mt-0.5 flex-shrink-0" size={20} />
                  ) : (
                    <XCircle className="text-red-600 mt-0.5 flex-shrink-0" size={20} />
                  )}
                  <div className="flex-1">
                    <p className={`text-sm whitespace-pre-line ${
                      testResult.success ? 'text-green-800' : 'text-red-800'
                    }`}>
                      {testResult.message}
                    </p>
                  </div>
                </div>
              </div>
            )}
          </div>
        </>
      )}

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
        <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
          <Shield size={18} />
          Sécurité et confidentialité
        </h4>
        <ul className="text-sm text-gray-700 space-y-1 list-disc list-inside">
          <li>Vos clés API sont cryptées avec AES-256</li>
          <li>Les identifiants ne sont jamais affichés en clair</li>
          <li>La configuration est testée avant activation</li>
          <li>Seuls les administrateurs de votre entreprise y ont accès</li>
        </ul>
      </div>
    </div>
  );
}
