import React, { useState, useEffect } from 'react';
import { X, Shield, Copy, Check, Smartphone, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface TwoFactorSetupModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSuccess: () => void;
}

export default function TwoFactorSetupModal({ isOpen, onClose, onSuccess }: TwoFactorSetupModalProps) {
  const { user } = useAuth();
  const [step, setStep] = useState<'intro' | 'scan' | 'verify' | 'backup'>('intro');
  const [qrCodeUrl, setQrCodeUrl] = useState('');
  const [secret, setSecret] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[]>([]);
  const [verificationCode, setVerificationCode] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [copiedSecret, setCopiedSecret] = useState(false);
  const [copiedCodes, setCopiedCodes] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setStep('intro');
      setQrCodeUrl('');
      setSecret('');
      setRecoveryCodes([]);
      setVerificationCode('');
      setError('');
      setCopiedSecret(false);
      setCopiedCodes(false);
    }
  }, [isOpen]);

  const generateTOTP = async () => {
    try {
      setLoading(true);
      setError('');

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Session expirée');
        return false;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/setup-totp-mfa`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({ action: 'generate' })
        }
      );

      const result = await response.json();

      if (result.success) {
        setQrCodeUrl(result.qrCodeUrl);
        setSecret(result.secret);
        setRecoveryCodes(result.recoveryCodes);
        return true;
      } else {
        setError(result.error || 'Erreur lors de la génération');
        return false;
      }
    } catch (err) {
            setError('Erreur de connexion');
      return false;
    } finally {
      setLoading(false);
    }
  };

  const verifyCode = async () => {
    if (verificationCode.length !== 6) {
      setError('Code à 6 chiffres requis');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        setError('Session expirée');
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/setup-totp-mfa`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            action: 'verify',
            code: verificationCode
          })
        }
      );

      const result = await response.json();

      if (result.success && result.verified) {
        setStep('backup');
      } else {
        setError('Code invalide. Vérifiez votre application.');
      }
    } catch (err) {
            setError('Erreur de vérification');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = (text: string, type: 'secret' | 'codes') => {
    navigator.clipboard.writeText(text);
    if (type === 'secret') {
      setCopiedSecret(true);
      setTimeout(() => setCopiedSecret(false), 2000);
    } else {
      setCopiedCodes(true);
      setTimeout(() => setCopiedCodes(false), 2000);
    }
  };

  const finishSetup = () => {
    onSuccess();
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between p-6 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold">Configuration de l'authentification à deux facteurs</h2>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="h-6 w-6" />
          </button>
        </div>

        <div className="p-6">
          {step === 'intro' && (
            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h3 className="font-medium text-blue-900 mb-2">Protection renforcée de votre compte</h3>
                <p className="text-sm text-blue-700">
                  L'authentification à deux facteurs (2FA) ajoute une couche de sécurité supplémentaire en demandant un code temporaire en plus de votre mot de passe.
                </p>
              </div>

              <div className="space-y-4">
                <h4 className="font-medium">Ce dont vous aurez besoin :</h4>
                <div className="flex items-start gap-3">
                  <Smartphone className="h-5 w-5 text-gray-400 mt-1" />
                  <div>
                    <p className="font-medium">Une application d'authentification</p>
                    <p className="text-sm text-gray-600">
                      Google Authenticator, Microsoft Authenticator, Authy ou similaire
                    </p>
                  </div>
                </div>
              </div>

              {error && (
                <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                  <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                  <p className="text-sm text-red-700">{error}</p>
                </div>
              )}

              <button
                onClick={async () => {
                  const success = await generateTOTP();
                  if (success) {
                    setStep('scan');
                  }
                }}
                disabled={loading}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {loading ? 'Préparation...' : 'Commencer la configuration'}
              </button>
            </div>
          )}

          {step === 'scan' && (
            <div className="space-y-6">
              <div className="text-center">
                <h3 className="font-medium mb-4">Étape 1 : Scannez le QR Code</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Ouvrez votre application d'authentification et scannez ce QR code
                </p>

                {loading ? (
                  <div className="flex justify-center items-center py-12">
                    <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  </div>
                ) : qrCodeUrl ? (
                  <div className="flex justify-center mb-4">
                    <img
                      src={`https://api.qrserver.com/v1/create-qr-code/?size=250x250&data=${encodeURIComponent(qrCodeUrl)}`}
                      alt="QR Code"
                      className="border-4 border-gray-200 rounded-lg"
                      onError={(e) => {
                        e.currentTarget.style.display = 'none';
                      }}
                    />
                  </div>
                ) : (
                  <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4 mb-4">
                    <p className="text-sm text-yellow-800">
                      Impossible de générer le QR code. Utilisez la clé manuelle ci-dessous.
                    </p>
                  </div>
                )}

                {secret && (
                  <div className="bg-gray-50 rounded-lg p-4 mb-4">
                    <p className="text-xs text-gray-500 mb-2">
                      {qrCodeUrl ? 'Ou entrez cette clé manuellement :' : 'Entrez cette clé manuellement :'}
                    </p>
                    <div className="flex items-center justify-center gap-2">
                      <code className="text-sm font-mono bg-white px-3 py-2 rounded border">
                        {secret}
                      </code>
                      <button
                        onClick={() => copyToClipboard(secret, 'secret')}
                        className="p-2 hover:bg-gray-200 rounded"
                      >
                        {copiedSecret ? (
                          <Check className="h-4 w-4 text-green-600" />
                        ) : (
                          <Copy className="h-4 w-4 text-gray-600" />
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              <button
                onClick={() => setStep('verify')}
                disabled={!secret}
                className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Continuer
              </button>
            </div>
          )}

          {step === 'verify' && (
            <div className="space-y-6">
              <div>
                <h3 className="font-medium mb-4">Étape 2 : Vérifiez votre configuration</h3>
                <p className="text-sm text-gray-600 mb-6">
                  Entrez le code à 6 chiffres affiché dans votre application
                </p>

                <div className="space-y-4">
                  <div>
                    <label className="block text-sm font-medium mb-2">Code de vérification</label>
                    <input
                      type="text"
                      value={verificationCode}
                      onChange={(e) => setVerificationCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="000000"
                      maxLength={6}
                      className="w-full px-4 py-3 border rounded-lg text-center text-2xl font-mono tracking-widest"
                    />
                  </div>

                  {error && (
                    <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                      <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                      <p className="text-sm text-red-700">{error}</p>
                    </div>
                  )}
                </div>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setStep('scan')}
                  className="flex-1 px-4 py-3 border rounded-lg hover:bg-gray-50"
                >
                  Retour
                </button>
                <button
                  onClick={verifyCode}
                  disabled={loading || verificationCode.length !== 6}
                  className="flex-1 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
                >
                  {loading ? 'Vérification...' : 'Vérifier'}
                </button>
              </div>
            </div>
          )}

          {step === 'backup' && (
            <div className="space-y-6">
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertTriangle className="h-5 w-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div>
                    <h3 className="font-medium text-amber-900 mb-1">Codes de récupération importants</h3>
                    <p className="text-sm text-amber-700">
                      Conservez ces codes en lieu sûr. Chaque code ne peut être utilisé qu'une seule fois pour accéder à votre compte si vous perdez votre appareil.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <div className="flex items-center justify-between mb-3">
                  <h4 className="font-medium">Vos codes de récupération</h4>
                  <button
                    onClick={() => copyToClipboard(recoveryCodes.join('\n'), 'codes')}
                    className="flex items-center gap-2 text-sm text-blue-600 hover:text-blue-700"
                  >
                    {copiedCodes ? (
                      <>
                        <Check className="h-4 w-4" />
                        Copié
                      </>
                    ) : (
                      <>
                        <Copy className="h-4 w-4" />
                        Copier tout
                      </>
                    )}
                  </button>
                </div>
                <div className="grid grid-cols-2 gap-2">
                  {recoveryCodes.map((code, index) => (
                    <div key={index} className="bg-white p-3 rounded border">
                      <code className="text-sm font-mono">{code}</code>
                    </div>
                  ))}
                </div>
              </div>

              <button
                onClick={finishSetup}
                className="w-full bg-green-600 text-white px-4 py-3 rounded-lg hover:bg-green-700"
              >
                J'ai sauvegardé mes codes - Terminer
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
