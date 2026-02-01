import React, { useState, useEffect } from 'react';
import { Shield, Smartphone, Check, X, AlertTriangle, Key, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import TwoFactorSetupModal from '../auth/TwoFactorSetupModal';

export default function SecuritySettings() {
  const { user } = useAuth();
  const [mfaEnabled, setMfaEnabled] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showSetupModal, setShowSetupModal] = useState(false);
  const [attempts, setAttempts] = useState<any[]>([]);
  const [recoveryCodes, setRecoveryCodes] = useState<any[]>([]);
  const [showAttempts, setShowAttempts] = useState(false);

  useEffect(() => {
    loadMFAStatus();
    loadAttempts();
    loadRecoveryCodes();
  }, [user]);

  const loadMFAStatus = async () => {
    try {
      const { data, error } = await supabase
        .from('user_mfa_settings')
        .select('totp_enabled')
        .eq('user_id', user?.id)
        .single();

      if (data) {
        setMfaEnabled(data.totp_enabled || false);
      }
    } catch (err) {
          } finally {
      setLoading(false);
    }
  };

  const loadAttempts = async () => {
    try {
      const { data } = await supabase
        .from('mfa_verification_attempts')
        .select('*')
        .eq('user_id', user?.id)
        .order('attempted_at', { ascending: false })
        .limit(10);

      if (data) {
        setAttempts(data);
      }
    } catch (err) {
          }
  };

  const loadRecoveryCodes = async () => {
    try {
      const { data } = await supabase
        .from('user_recovery_codes')
        .select('*')
        .eq('user_id', user?.id)
        .order('created_at', { ascending: false });

      if (data) {
        setRecoveryCodes(data);
      }
    } catch (err) {
          }
  };

  const disableMFA = async () => {
    if (!confirm('Êtes-vous sûr de vouloir désactiver l\'authentification à deux facteurs ? Cela rendra votre compte moins sécurisé.')) {
      return;
    }

    try {
      setLoading(true);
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
        setMfaEnabled(false);
        setRecoveryCodes([]);
        alert('Authentification à deux facteurs désactivée');
      }
    } catch (err) {
            alert('Erreur lors de la désactivation');
    } finally {
      setLoading(false);
    }
  };

  const handleSetupSuccess = () => {
    setMfaEnabled(true);
    loadRecoveryCodes();
    alert('Authentification à deux facteurs activée avec succès !');
  };

  if (loading) {
    return (
      <div className="flex justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border p-6">
        <div className="flex items-start justify-between">
          <div className="flex-1">
            <div className="flex items-center gap-3 mb-2">
              <Shield className="h-6 w-6 text-blue-600" />
              <h3 className="text-lg font-semibold">Authentification à deux facteurs (2FA)</h3>
            </div>
            <p className="text-sm text-gray-600 mb-4">
              Ajoutez une couche de sécurité supplémentaire en demandant un code temporaire lors de la connexion
            </p>

            <div className="flex items-center gap-2 mb-4">
              <div className={`px-3 py-1 rounded-full text-sm font-medium ${
                mfaEnabled
                  ? 'bg-green-100 text-green-800'
                  : 'bg-gray-100 text-gray-800'
              }`}>
                {mfaEnabled ? (
                  <span className="flex items-center gap-1">
                    <Check className="h-4 w-4" />
                    Activé
                  </span>
                ) : (
                  <span className="flex items-center gap-1">
                    <X className="h-4 w-4" />
                    Désactivé
                  </span>
                )}
              </div>
            </div>

            {mfaEnabled ? (
              <div className="space-y-4">
                <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                  <div className="flex items-start gap-3">
                    <Check className="h-5 w-5 text-green-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="font-medium text-green-900">Votre compte est protégé</p>
                      <p className="text-sm text-green-700 mt-1">
                        L'authentification TOTP est active. Utilisez votre application d'authentification pour vous connecter.
                      </p>
                    </div>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Smartphone className="h-5 w-5 text-gray-600" />
                      <h4 className="font-medium">Application TOTP</h4>
                    </div>
                    <p className="text-sm text-gray-600">
                      Google Authenticator, Microsoft Authenticator, Authy
                    </p>
                  </div>

                  <div className="bg-gray-50 rounded-lg p-4">
                    <div className="flex items-center gap-2 mb-2">
                      <Key className="h-5 w-5 text-gray-600" />
                      <h4 className="font-medium">Codes de récupération</h4>
                    </div>
                    <p className="text-sm text-gray-600">
                      {recoveryCodes.filter(c => !c.is_used).length} codes disponibles sur {recoveryCodes.length}
                    </p>
                  </div>
                </div>

                <button
                  onClick={disableMFA}
                  disabled={loading}
                  className="px-4 py-2 border border-red-300 text-red-700 rounded-lg hover:bg-red-50 disabled:opacity-50"
                >
                  Désactiver 2FA
                </button>
              </div>
            ) : (
              <button
                onClick={() => setShowSetupModal(true)}
                disabled={loading}
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                Activer 2FA
              </button>
            )}
          </div>
        </div>
      </div>

      {mfaEnabled && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-3">
              <Clock className="h-6 w-6 text-gray-600" />
              <h3 className="text-lg font-semibold">Historique des vérifications</h3>
            </div>
            <button
              onClick={() => setShowAttempts(!showAttempts)}
              className="text-sm text-blue-600 hover:text-blue-700"
            >
              {showAttempts ? 'Masquer' : 'Afficher'}
            </button>
          </div>

          {showAttempts && (
            <div className="space-y-2">
              {attempts.length === 0 ? (
                <p className="text-sm text-gray-500 text-center py-4">Aucune tentative enregistrée</p>
              ) : (
                <div className="space-y-2">
                  {attempts.map((attempt) => (
                    <div
                      key={attempt.id}
                      className={`flex items-center justify-between p-3 rounded-lg ${
                        attempt.success
                          ? 'bg-green-50 border border-green-200'
                          : 'bg-red-50 border border-red-200'
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        {attempt.success ? (
                          <Check className="h-5 w-5 text-green-600" />
                        ) : (
                          <X className="h-5 w-5 text-red-600" />
                        )}
                        <div>
                          <p className="text-sm font-medium">
                            {attempt.attempt_type === 'totp' ? 'Code TOTP' : 'Code de récupération'}
                          </p>
                          <p className="text-xs text-gray-600">
                            {new Date(attempt.attempted_at).toLocaleString('fr-FR')}
                          </p>
                        </div>
                      </div>
                      <div className="text-xs text-gray-500">
                        IP: {attempt.ip_address}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {mfaEnabled && recoveryCodes.length > 0 && (
        <div className="bg-white rounded-lg shadow-sm border p-6">
          <div className="flex items-start gap-3 mb-4">
            <AlertTriangle className="h-6 w-6 text-amber-600" />
            <div>
              <h3 className="text-lg font-semibold mb-1">Codes de récupération</h3>
              <p className="text-sm text-gray-600">
                Conservez ces codes en lieu sûr pour accéder à votre compte en cas de perte de votre appareil
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {recoveryCodes.map((code, index) => (
              <div
                key={code.id}
                className={`p-3 rounded border ${
                  code.is_used
                    ? 'bg-gray-100 border-gray-300 opacity-50'
                    : 'bg-white border-gray-200'
                }`}
              >
                <div className="flex items-center justify-between">
                  <code className="text-sm font-mono">{code.code_hash}</code>
                  {code.is_used && (
                    <span className="text-xs text-gray-500">Utilisé</span>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <TwoFactorSetupModal
        isOpen={showSetupModal}
        onClose={() => setShowSetupModal(false)}
        onSuccess={handleSetupSuccess}
      />
    </div>
  );
}
