import { useState } from 'react';
import { X, Calendar, AlertCircle, Loader, Check } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface CalendarConfigModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

type CalendarProvider = 'google' | 'outlook';

export default function CalendarConfigModal({ onClose, onSuccess }: CalendarConfigModalProps) {
  const { user } = useAuth();
  const [provider, setProvider] = useState<CalendarProvider>('google');
  const [clientId, setClientId] = useState('');
  const [clientSecret, setClientSecret] = useState('');
  const [refreshToken, setRefreshToken] = useState('');
  const [calendarId, setCalendarId] = useState('primary');
  const [syncBidirectional, setSyncBidirectional] = useState(true);
  const [autoReminders, setAutoReminders] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!clientId || !clientSecret) {
      setError('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setLoading(true);

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) {
        throw new Error('Company ID not found');
      }

      const settings = {
        provider,
        client_id: clientId,
        client_secret: clientSecret,
        refresh_token: refreshToken || null,
        calendar_id: calendarId,
        sync_bidirectional: syncBidirectional,
        auto_reminders: autoReminders,
        enabled: true
      };

      const { data: existing } = await supabase
        .from('crm_integration_settings')
        .select('id')
        .eq('company_id', profile.company_id)
        .eq('integration_type', 'calendar')
        .single();

      if (existing) {
        const { error: updateError } = await supabase
          .from('crm_integration_settings')
          .update({
            is_active: true,
            settings,
            updated_at: new Date().toISOString()
          })
          .eq('id', existing.id);

        if (updateError) throw updateError;
      } else {
        const { error: insertError } = await supabase
          .from('crm_integration_settings')
          .insert({
            company_id: profile.company_id,
            integration_type: 'calendar',
            is_active: true,
            settings
          });

        if (insertError) throw insertError;
      }

      onSuccess();
      onClose();
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la sauvegarde de la configuration');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-blue-600 rounded-lg flex items-center justify-center">
              <Calendar size={20} className="text-white" />
            </div>
            <div>
              <h2 className="text-xl font-bold text-gray-900">Configuration Calendrier</h2>
              <p className="text-sm text-gray-600">Synchronisez avec Google Calendar ou Outlook</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="text-gray-400 hover:text-gray-600 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {error && (
            <div className="flex items-start gap-3 p-4 bg-red-50 border border-red-200 rounded-lg">
              <AlertCircle size={20} className="text-red-600 flex-shrink-0 mt-0.5" />
              <p className="text-sm text-red-800">{error}</p>
            </div>
          )}

          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Fournisseur de calendrier *
              </label>
              <div className="grid grid-cols-2 gap-4">
                <button
                  type="button"
                  onClick={() => setProvider('google')}
                  className={`p-4 border-2 rounded-lg transition-all ${
                    provider === 'google'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Calendar size={24} className="text-blue-600" />
                  </div>
                  <p className="font-medium text-gray-900">Google Calendar</p>
                  <p className="text-xs text-gray-600 mt-1">Synchronisation avec Google</p>
                </button>

                <button
                  type="button"
                  onClick={() => setProvider('outlook')}
                  className={`p-4 border-2 rounded-lg transition-all ${
                    provider === 'outlook'
                      ? 'border-blue-600 bg-blue-50'
                      : 'border-gray-200 hover:border-gray-300'
                  }`}
                >
                  <div className="flex items-center justify-center gap-2 mb-2">
                    <Calendar size={24} className="text-blue-600" />
                  </div>
                  <p className="font-medium text-gray-900">Outlook Calendar</p>
                  <p className="text-xs text-gray-600 mt-1">Synchronisation avec Microsoft</p>
                </button>
              </div>
            </div>

            <div>
              <label htmlFor="clientId" className="block text-sm font-medium text-gray-700 mb-2">
                Client ID *
              </label>
              <input
                type="text"
                id="clientId"
                value={clientId}
                onChange={(e) => setClientId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder={provider === 'google' ? 'Google Client ID' : 'Microsoft Client ID'}
                required
              />
            </div>

            <div>
              <label htmlFor="clientSecret" className="block text-sm font-medium text-gray-700 mb-2">
                Client Secret *
              </label>
              <input
                type="password"
                id="clientSecret"
                value={clientSecret}
                onChange={(e) => setClientSecret(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="Votre client secret"
                required
              />
            </div>

            <div>
              <label htmlFor="refreshToken" className="block text-sm font-medium text-gray-700 mb-2">
                Refresh Token (optionnel)
              </label>
              <input
                type="password"
                id="refreshToken"
                value={refreshToken}
                onChange={(e) => setRefreshToken(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="Token de rafraîchissement"
              />
            </div>

            <div>
              <label htmlFor="calendarId" className="block text-sm font-medium text-gray-700 mb-2">
                Calendar ID
              </label>
              <input
                type="text"
                id="calendarId"
                value={calendarId}
                onChange={(e) => setCalendarId(e.target.value)}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                placeholder="primary"
              />
              <p className="text-xs text-gray-500 mt-1">
                Laissez "primary" pour le calendrier principal
              </p>
            </div>
          </div>

          <div className="space-y-3">
            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={syncBidirectional}
                onChange={(e) => setSyncBidirectional(e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-600"
              />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-gray-700">
                  Synchronisation bidirectionnelle
                </p>
                <p className="text-sm text-gray-600">
                  Les modifications dans Lengo 360 et votre calendrier seront synchronisées dans les deux sens
                </p>
              </div>
            </label>

            <label className="flex items-start gap-3 cursor-pointer group">
              <input
                type="checkbox"
                checked={autoReminders}
                onChange={(e) => setAutoReminders(e.target.checked)}
                className="mt-1 w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-600"
              />
              <div>
                <p className="font-medium text-gray-900 group-hover:text-gray-700">
                  Rappels automatiques
                </p>
                <p className="text-sm text-gray-600">
                  Créer automatiquement des rappels pour vos événements CRM
                </p>
              </div>
            </label>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-medium text-gray-900 mb-2 flex items-center gap-2">
              <AlertCircle size={18} className="text-blue-600" />
              Comment obtenir vos identifiants
            </h4>
            <div className="space-y-2 text-sm text-gray-700">
              {provider === 'google' ? (
                <>
                  <p>1. Accédez à la <a href="https://console.cloud.google.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Console Google Cloud</a></p>
                  <p>2. Créez un projet et activez l'API Google Calendar</p>
                  <p>3. Créez des identifiants OAuth 2.0</p>
                  <p>4. Copiez votre Client ID et Client Secret</p>
                </>
              ) : (
                <>
                  <p>1. Accédez au <a href="https://portal.azure.com" target="_blank" rel="noopener noreferrer" className="text-blue-600 hover:underline">Portail Azure</a></p>
                  <p>2. Inscrivez une nouvelle application</p>
                  <p>3. Configurez les permissions pour Calendars.ReadWrite</p>
                  <p>4. Copiez votre Application (client) ID et le secret client</p>
                </>
              )}
            </div>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              disabled={loading}
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
            >
              {loading ? (
                <>
                  <Loader size={18} className="animate-spin" />
                  Configuration...
                </>
              ) : (
                <>
                  <Check size={18} />
                  Activer la synchronisation
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
