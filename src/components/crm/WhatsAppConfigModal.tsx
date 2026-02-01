import { useState, useEffect } from 'react';
import { X, CheckCircle, AlertCircle, Loader, MessageSquare, HelpCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface WhatsAppConfigModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

export default function WhatsAppConfigModal({ onClose, onSuccess }: WhatsAppConfigModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [testing, setTesting] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [companyId, setCompanyId] = useState<string>('');

  const [formData, setFormData] = useState({
    phoneNumberId: '',
    accessToken: '',
    businessAccountId: '',
    webhookVerifyToken: ''
  });

  useEffect(() => {
    loadCompanyAndConfig();
  }, [user]);

  const loadCompanyAndConfig = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) {
        setError('Profil d\'entreprise non trouvé');
        return;
      }

      setCompanyId(profile.company_id);

      const { data: config } = await supabase
        .from('crm_integration_settings')
        .select('api_credentials, config')
        .eq('company_id', profile.company_id)
        .eq('integration_type', 'whatsapp')
        .maybeSingle();

      if (config?.api_credentials) {
        const creds = config.api_credentials as any;
        setFormData({
          phoneNumberId: creds.phoneNumberId || '',
          accessToken: creds.accessToken || '',
          businessAccountId: creds.businessAccountId || '',
          webhookVerifyToken: creds.webhookVerifyToken || ''
        });
      }
    } catch (err: any) {
      setError('Erreur lors du chargement de la configuration');
    }
  };

  const handleTestConnection = async () => {
    if (!formData.phoneNumberId || !formData.accessToken) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setTesting(true);
    setError('');
    setSuccess('');

    try {
      const response = await fetch(
        `https://graph.facebook.com/v18.0/${formData.phoneNumberId}`,
        {
          headers: {
            'Authorization': `Bearer ${formData.accessToken}`
          }
        }
      );

      if (response.ok) {
        setSuccess('Connexion réussie! Votre configuration est valide.');
      } else {
        setError('Échec de la connexion. Vérifiez vos identifiants.');
      }
    } catch (err) {
      setError('Erreur lors du test de connexion. Vérifiez votre connexion internet.');
    } finally {
      setTesting(false);
    }
  };

  const handleSave = async () => {
    if (!formData.phoneNumberId || !formData.accessToken) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    if (!companyId) {
      setError('ID d\'entreprise non trouvé');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const { error: upsertError } = await supabase
        .from('crm_integration_settings')
        .upsert({
          company_id: companyId,
          integration_type: 'whatsapp',
          is_active: true,
          api_credentials: {
            phoneNumberId: formData.phoneNumberId,
            accessToken: formData.accessToken,
            businessAccountId: formData.businessAccountId,
            webhookVerifyToken: formData.webhookVerifyToken
          },
          config: {
            provider: 'meta',
            version: 'v18.0'
          },
          created_by: user?.id
        }, {
          onConflict: 'company_id,integration_type'
        });

      if (upsertError) throw upsertError;

      setSuccess('Configuration WhatsApp enregistrée avec succès!');
      setTimeout(() => {
        onSuccess();
        onClose();
      }, 1500);
    } catch (err: any) {
      setError('Erreur lors de l\'enregistrement: ' + err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
              <MessageSquare size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Configuration WhatsApp Business</h2>
              <p className="text-sm text-gray-600">Connectez votre compte WhatsApp Business API</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <HelpCircle size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
              <div className="text-sm text-blue-900">
                <p className="font-medium mb-2">Comment obtenir vos identifiants WhatsApp Business?</p>
                <ol className="list-decimal list-inside space-y-1 text-blue-800">
                  <li>Créez un compte sur <a href="https://business.facebook.com" target="_blank" rel="noopener noreferrer" className="underline font-medium">Meta Business Suite</a></li>
                  <li>Configurez WhatsApp Business API dans votre compte</li>
                  <li>Récupérez votre Phone Number ID et Access Token</li>
                  <li>Entrez ces informations ci-dessous</li>
                </ol>
              </div>
            </div>
          </div>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
              <AlertCircle size={20} className="text-red-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-red-900">Erreur</p>
                <p className="text-sm text-red-700 mt-1">{error}</p>
              </div>
            </div>
          )}

          {success && (
            <div className="bg-green-50 border border-green-200 rounded-lg p-4 flex items-start gap-3">
              <CheckCircle size={20} className="text-green-600 mt-0.5 flex-shrink-0" />
              <div className="flex-1">
                <p className="text-sm font-medium text-green-900">Succès</p>
                <p className="text-sm text-green-700 mt-1">{success}</p>
              </div>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Phone Number ID <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                value={formData.phoneNumberId}
                onChange={(e) => setFormData({ ...formData, phoneNumberId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="123456789012345"
              />
              <p className="text-xs text-gray-500 mt-1">
                L'identifiant de votre numéro WhatsApp Business
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Access Token <span className="text-red-500">*</span>
              </label>
              <input
                type="password"
                value={formData.accessToken}
                onChange={(e) => setFormData({ ...formData, accessToken: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="EAAxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
              />
              <p className="text-xs text-gray-500 mt-1">
                Votre token d'accès WhatsApp Business API
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Business Account ID
              </label>
              <input
                type="text"
                value={formData.businessAccountId}
                onChange={(e) => setFormData({ ...formData, businessAccountId: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="123456789012345"
              />
              <p className="text-xs text-gray-500 mt-1">
                L'identifiant de votre compte Business (optionnel)
              </p>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Webhook Verify Token
              </label>
              <input
                type="text"
                value={formData.webhookVerifyToken}
                onChange={(e) => setFormData({ ...formData, webhookVerifyToken: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500 focus:border-transparent"
                placeholder="my_verify_token_123"
              />
              <p className="text-xs text-gray-500 mt-1">
                Token pour vérifier les webhooks (optionnel)
              </p>
            </div>
          </div>

          <div className="bg-gray-50 rounded-lg p-4">
            <h3 className="text-sm font-medium text-gray-900 mb-2">Fonctionnalités incluses:</h3>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span>Envoi de messages texte à vos contacts CRM</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span>Historique complet des conversations</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span>Templates de messages pré-configurés</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span>Statuts de livraison et de lecture</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span>Notifications en temps réel</span>
              </li>
            </ul>
          </div>
        </div>

        <div className="sticky bottom-0 bg-gray-50 border-t border-gray-200 px-6 py-4 flex items-center justify-between gap-3">
          <button
            onClick={handleTestConnection}
            disabled={testing || !formData.phoneNumberId || !formData.accessToken}
            className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
          >
            {testing ? (
              <>
                <Loader size={16} className="animate-spin" />
                <span>Test en cours...</span>
              </>
            ) : (
              'Tester la connexion'
            )}
          </button>

          <div className="flex gap-3">
            <button
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-100 transition-colors"
            >
              Annuler
            </button>
            <button
              onClick={handleSave}
              disabled={loading || !formData.phoneNumberId || !formData.accessToken}
              className="px-6 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader size={16} className="animate-spin" />
                  <span>Enregistrement...</span>
                </>
              ) : (
                'Enregistrer et activer'
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
