import React, { useState } from 'react';
import { Shield, AlertTriangle, KeyRound } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface TwoFactorVerifyModalProps {
  isOpen: boolean;
  userId: string;
  onVerified: () => void;
  onCancel: () => void;
}

export default function TwoFactorVerifyModal({ isOpen, userId, onVerified, onCancel }: TwoFactorVerifyModalProps) {
  const [code, setCode] = useState('');
  const [useRecoveryCode, setUseRecoveryCode] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [attempts, setAttempts] = useState(0);

  const verifyCode = async () => {
    if ((!useRecoveryCode && code.length !== 6) || (useRecoveryCode && code.length !== 8)) {
      setError('Code invalide');
      return;
    }

    try {
      setLoading(true);
      setError('');

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/verify-mfa-code`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            user_id: userId,
            code: code,
            code_type: useRecoveryCode ? 'recovery' : 'totp'
          })
        }
      );

      const result = await response.json();

      if (result.success && result.verified) {
        onVerified();
      } else {
        setAttempts(prev => prev + 1);
        setError(result.error || 'Code invalide');
        setCode('');
      }
    } catch (err) {
            setError('Erreur de vérification');
    } finally {
      setLoading(false);
    }
  };

  const handleKeyPress = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter') {
      verifyCode();
    }
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="flex items-center justify-between p-6 border-b">
          <div className="flex items-center gap-3">
            <Shield className="h-6 w-6 text-blue-600" />
            <h2 className="text-xl font-semibold">Vérification en deux étapes</h2>
          </div>
        </div>

        <div className="p-6 space-y-6">
          {!useRecoveryCode ? (
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Entrez le code à 6 chiffres de votre application d'authentification
              </p>

              <div className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    onKeyPress={handleKeyPress}
                    placeholder="000000"
                    maxLength={6}
                    autoFocus
                    className="w-full px-4 py-3 border rounded-lg text-center text-2xl font-mono tracking-widest"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <div>
                      <p className="text-sm text-red-700">{error}</p>
                      {attempts >= 3 && (
                        <p className="text-xs text-red-600 mt-1">
                          Plusieurs échecs détectés. Utilisez un code de récupération si nécessaire.
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <div>
              <p className="text-sm text-gray-600 mb-4">
                Entrez l'un de vos codes de récupération à 8 caractères
              </p>

              <div className="space-y-4">
                <div>
                  <input
                    type="text"
                    value={code}
                    onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8))}
                    onKeyPress={handleKeyPress}
                    placeholder="XXXXXXXX"
                    maxLength={8}
                    autoFocus
                    className="w-full px-4 py-3 border rounded-lg text-center text-xl font-mono tracking-wider"
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-lg p-3 flex items-start gap-2">
                    <AlertTriangle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
                    <p className="text-sm text-red-700">{error}</p>
                  </div>
                )}

                <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                  <p className="text-xs text-amber-700">
                    Chaque code de récupération ne peut être utilisé qu'une seule fois
                  </p>
                </div>
              </div>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={verifyCode}
              disabled={loading || code.length === 0}
              className="w-full bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              {loading ? 'Vérification...' : 'Vérifier'}
            </button>

            <button
              onClick={() => {
                setUseRecoveryCode(!useRecoveryCode);
                setCode('');
                setError('');
              }}
              className="w-full flex items-center justify-center gap-2 text-sm text-blue-600 hover:text-blue-700 py-2"
            >
              <KeyRound className="h-4 w-4" />
              {useRecoveryCode ? 'Utiliser l\'application d\'authentification' : 'Utiliser un code de récupération'}
            </button>

            <button
              onClick={onCancel}
              className="w-full text-sm text-gray-600 hover:text-gray-700 py-2"
            >
              Annuler et se déconnecter
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
