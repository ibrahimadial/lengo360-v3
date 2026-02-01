import React, { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { Lock, Eye, EyeOff, CheckCircle, AlertCircle, Loader2 } from 'lucide-react';

export default function ResetPassword() {
  const [token, setToken] = useState<string>('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [verifyingToken, setVerifyingToken] = useState(true);
  const [tokenValid, setTokenValid] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const resetToken = params.get('token');

    if (!resetToken) {
      setError('Token de réinitialisation manquant');
      setVerifyingToken(false);
      return;
    }

    setToken(resetToken);
    verifyToken(resetToken);
  }, []);

  const verifyToken = async (resetToken: string) => {
    try {
      // Vérifier le token avec la fonction RPC côté serveur (évite problèmes de timezone)
      const { data, error } = await supabase.rpc('validate_reset_token', {
        token_param: resetToken
      });

      if (error) {
        setError('Erreur lors de la vérification du token');
        setTokenValid(false);
      } else if (data && data.length > 0 && data[0].is_valid) {
        setTokenValid(true);
      } else {
        setError(data?.[0]?.error_message || 'Le lien de réinitialisation est invalide ou a expiré');
        setTokenValid(false);
      }
    } catch (err: any) {
      setError('Erreur lors de la vérification du token');
      setTokenValid(false);
    } finally {
      setVerifyingToken(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (newPassword.length < 8) {
      setError('Le mot de passe doit contenir au moins 8 caractères');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    setLoading(true);

    try {
      // Valider le token avec la fonction RPC côté serveur
      const { data: validationResult, error: validationError } = await supabase.rpc('validate_reset_token', {
        token_param: token
      });

      if (validationError) {
        throw new Error('Erreur lors de la validation du token');
      }

      if (!validationResult || validationResult.length === 0 || !validationResult[0].is_valid) {
        throw new Error(validationResult?.[0]?.error_message || 'Token invalide ou expiré');
      }

      const userId = validationResult[0].user_id;

      const { data: updateResult, error: rpcError } = await supabase.rpc('admin_update_user_password', {
        user_id_param: userId,
        new_password_param: newPassword
      });

      if (rpcError) {
        throw new Error(rpcError.message);
      }

      if (!updateResult?.success) {
        throw new Error(updateResult?.error || 'Erreur lors de la mise à jour');
      }

      await supabase
        .from('password_reset_tokens')
        .update({ used: true })
        .eq('token', token);

      const { data: userEmail } = await supabase
        .from('user_profiles_with_email')
        .select('email')
        .eq('id', userId)
        .maybeSingle();

      setSuccess(true);

      setTimeout(async () => {
        if (userEmail?.email) {
          const { error: signInError } = await supabase.auth.signInWithPassword({
            email: userEmail.email,
            password: newPassword,
          });

          if (signInError) {
            window.location.href = '/login';
          } else {
            window.location.href = '/dashboard';
          }
        } else {
          window.location.href = '/login';
        }
      }, 2000);

    } catch (err: any) {
      setError(err.message || 'Erreur lors de la réinitialisation du mot de passe');
    } finally {
      setLoading(false);
    }
  };

  if (verifyingToken) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Vérification du lien de réinitialisation...</p>
        </div>
      </div>
    );
  }

  if (!tokenValid) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <div className="flex items-center justify-center w-16 h-16 bg-red-100 rounded-full mx-auto mb-4">
            <AlertCircle className="w-8 h-8 text-red-600" />
          </div>
          <h2 className="text-2xl font-bold text-center mb-4 text-gray-800">Lien invalide ou expiré</h2>
          <p className="text-center text-gray-600 mb-6">
            {error || 'Le lien de réinitialisation que vous avez utilisé est invalide ou a expiré. Veuillez demander un nouveau lien.'}
          </p>
          <button
            onClick={() => window.location.href = '/login'}
            className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors font-medium"
          >
            Retour à la connexion
          </button>
        </div>
      </div>
    );
  }

  if (success) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
          <div className="flex items-center justify-center w-16 h-16 bg-green-100 rounded-full mx-auto mb-4">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <h2 className="text-2xl font-bold text-center mb-4 text-gray-800">Mot de passe réinitialisé !</h2>
          <p className="text-center text-gray-600 mb-6">
            Votre mot de passe a été réinitialisé avec succès. Connexion en cours et redirection vers votre tableau de bord...
          </p>
          <div className="flex items-center justify-center">
            <Loader2 className="w-5 h-5 text-blue-600 animate-spin" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-2xl shadow-xl p-8 w-full max-w-md">
        <div className="flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-600 to-purple-600 rounded-full mx-auto mb-6">
          <Lock className="w-8 h-8 text-white" />
        </div>

        <h2 className="text-2xl font-bold text-center mb-2 text-gray-800">Créer un nouveau mot de passe</h2>
        <p className="text-center text-gray-600 mb-8">
          Choisissez un mot de passe sécurisé pour protéger votre compte
        </p>

        {error && (
          <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-red-600 flex-shrink-0 mt-0.5" />
            <p className="text-sm text-red-800">{error}</p>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Nouveau mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showPassword ? 'text' : 'password'}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Minimum 8 caractères"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Confirmer le mot de passe
            </label>
            <div className="relative">
              <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                className="w-full pl-10 pr-12 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder="Confirmer le mot de passe"
                required
                minLength={8}
              />
              <button
                type="button"
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600"
              >
                {showConfirmPassword ? <EyeOff className="w-5 h-5" /> : <Eye className="w-5 h-5" />}
              </button>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800 font-medium mb-2">Conseils pour un mot de passe sécurisé :</p>
            <ul className="text-sm text-blue-700 space-y-1 ml-4 list-disc">
              <li>Au moins 8 caractères</li>
              <li>Mélange de majuscules et minuscules</li>
              <li>Inclure des chiffres et caractères spéciaux</li>
              <li>Éviter les mots courants</li>
            </ul>
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all duration-200 font-medium shadow-lg hover:shadow-xl disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {loading ? (
              <>
                <Loader2 className="w-5 h-5 animate-spin" />
                Réinitialisation en cours...
              </>
            ) : (
              'Réinitialiser le mot de passe'
            )}
          </button>
        </form>

        <div className="mt-6 text-center">
          <button
            onClick={() => window.location.href = '/login'}
            className="text-sm text-gray-600 hover:text-gray-800 transition-colors"
          >
            Retour à la connexion
          </button>
        </div>
      </div>
    </div>
  );
}
