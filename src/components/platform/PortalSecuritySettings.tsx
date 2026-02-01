import { useState, useEffect } from 'react';
import { Shield, Smartphone, Key, Clock, CheckCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import TwoFactorSetupModal from '../auth/TwoFactorSetupModal';
import TwoFactorVerifyModal from '../auth/TwoFactorVerifyModal';

interface MFAStatus {
  enabled: boolean;
  method?: 'email' | 'totp';
  verified_at?: string;
}

interface MFAVerification {
  id: string;
  verified_at: string;
  ip_address?: string;
  user_agent?: string;
}

export default function PortalSecuritySettings() {
  const [loading, setLoading] = useState(true);
  const [mfaStatus, setMfaStatus] = useState<MFAStatus>({ enabled: false });
  const [mfaVerifications, setMfaVerifications] = useState<MFAVerification[]>([]);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [showVerifyModal, setShowVerifyModal] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

  useEffect(() => {
    loadMFAStatus();
    loadMFAVerifications();
  }, []);

  const loadMFAStatus = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('user_mfa_settings')
        .select('*')
        .eq('user_id', user.id)
        .maybeSingle();

      if (error) throw error;

      if (data) {
        setMfaStatus({
          enabled: data.totp_enabled || false,
          method: data.totp_enabled ? 'totp' : undefined,
          verified_at: data.totp_verified_at
        });
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const loadMFAVerifications = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data, error } = await supabase
        .from('mfa_verification_attempts')
        .select('*')
        .eq('user_id', user.id)
        .eq('success', true)
        .order('attempted_at', { ascending: false })
        .limit(10);

      if (error) throw error;

      // Map to expected format
      const mappedData = (data || []).map(item => ({
        id: item.id,
        verified_at: item.attempted_at,
        ip_address: item.ip_address,
        user_agent: item.user_agent
      }));

      setMfaVerifications(mappedData);
    } catch (error) {
          }
  };

  const handleDisableMFA = async () => {
    if (!confirm('Êtes-vous sûr de vouloir désactiver l\'authentification à deux facteurs ?')) {
      return;
    }

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) return;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/setup-totp-mfa`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'disable' })
        }
      );

      const result = await response.json();

      if (result.success) {
        setMessage({ type: 'success', text: 'Authentification à deux facteurs désactivée' });
        await loadMFAStatus();
        setTimeout(() => setMessage(null), 3000);
      } else {
        throw new Error(result.error || 'Erreur lors de la désactivation');
      }
    } catch (error: any) {
      setMessage({ type: 'error', text: error.message });
      setTimeout(() => setMessage(null), 3000);
    }
  };

  const handleSetupComplete = () => {
    setShowSetupModal(false);
    setMessage({ type: 'success', text: 'Authentification à deux facteurs activée avec succès !' });
    loadMFAStatus();
    setTimeout(() => setMessage(null), 3000);
  };

  if (loading) {
    return (
      <div className="flex justify-center items-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {message && (
        <div className={`p-4 rounded-lg flex items-start gap-3 ${
          message.type === 'success' ? 'bg-green-50 text-green-800' : 'bg-red-50 text-red-800'
        }`}>
          {message.type === 'success' ? (
            <CheckCircle size={20} className="flex-shrink-0 mt-0.5" />
          ) : (
            <AlertTriangle size={20} className="flex-shrink-0 mt-0.5" />
          )}
          <span>{message.text}</span>
        </div>
      )}

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-start justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <Shield className="text-blue-600" size={24} />
              Authentification à Deux Facteurs (2FA)
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Ajoutez une couche de sécurité supplémentaire à votre compte administrateur
            </p>
          </div>
          <div className={`px-3 py-1 rounded-full text-sm font-medium ${
            mfaStatus.enabled
              ? 'bg-green-100 text-green-800'
              : 'bg-gray-100 text-gray-600'
          }`}>
            {mfaStatus.enabled ? 'Activé' : 'Désactivé'}
          </div>
        </div>

        {mfaStatus.enabled ? (
          <div className="space-y-4">
            <div className="bg-green-50 border border-green-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <CheckCircle className="text-green-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                  <p className="font-medium text-green-900">2FA activé</p>
                  <p className="text-sm text-green-700 mt-1">
                    Méthode : {mfaStatus.method === 'totp' ? 'Application Authenticator (TOTP)' : 'Email'}
                  </p>
                  {mfaStatus.verified_at && (
                    <p className="text-xs text-green-600 mt-1">
                      Vérifié le {new Date(mfaStatus.verified_at).toLocaleDateString('fr-FR', {
                        day: 'numeric',
                        month: 'long',
                        year: 'numeric',
                        hour: '2-digit',
                        minute: '2-digit'
                      })}
                    </p>
                  )}
                </div>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={handleDisableMFA}
                className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors"
              >
                Désactiver 2FA
              </button>
            </div>
          </div>
        ) : (
          <div className="space-y-4">
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <div className="flex items-start gap-3">
                <Smartphone className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
                <div className="flex-1">
                  <p className="font-medium text-blue-900">Authentification TOTP recommandée</p>
                  <p className="text-sm text-blue-700 mt-1">
                    Utilisez une application comme Google Authenticator, Microsoft Authenticator ou Authy pour générer des codes de vérification.
                  </p>
                </div>
              </div>
            </div>

            <button
              onClick={() => setShowSetupModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Key size={20} />
              Activer 2FA avec TOTP
            </button>
          </div>
        )}
      </div>

      {mfaVerifications.length > 0 && (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2 mb-4">
            <Clock className="text-gray-600" size={20} />
            Historique des Vérifications
          </h3>
          <div className="space-y-2">
            {mfaVerifications.map((verification) => (
              <div key={verification.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(verification.verified_at).toLocaleDateString('fr-FR', {
                      day: 'numeric',
                      month: 'long',
                      year: 'numeric',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                  {verification.ip_address && (
                    <p className="text-xs text-gray-500 mt-1">IP: {verification.ip_address}</p>
                  )}
                </div>
                <CheckCircle className="text-green-600" size={16} />
              </div>
            ))}
          </div>
        </div>
      )}

      {showSetupModal && (
        <TwoFactorSetupModal
          isOpen={showSetupModal}
          onClose={() => setShowSetupModal(false)}
          onSuccess={handleSetupComplete}
        />
      )}

      {showVerifyModal && (
        <TwoFactorVerifyModal
          onClose={() => setShowVerifyModal(false)}
          onVerified={() => {
            setShowVerifyModal(false);
            loadMFAStatus();
          }}
        />
      )}
    </div>
  );
}
