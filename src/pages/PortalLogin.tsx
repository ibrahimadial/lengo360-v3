import { useState, FormEvent } from 'react';
import { Shield, Lock, User, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function PortalLogin() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError('');
    setLoading(true);

    try {
      // Déconnecter toute session existante avant de commencer
      try {
        await supabase.auth.signOut({ scope: 'local' });
      } catch (signOutError) {
        // Ignorer les erreurs de déconnexion
      }

      // Appeler l'edge function pour authentifier et synchroniser avec auth.users
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-login`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify({ username, password }),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        setError(data.error || 'Identifiants invalides');
        setLoading(false);
        return;
      }

      if (!data.admin) {
        setError('Réponse invalide du serveur');
        setLoading(false);
        return;
      }

      // Vérifier si une session Supabase Auth a été créée
      if (data.session?.access_token && data.session?.refresh_token) {
        // Définir la session Supabase Auth (système hybride)
        const { error: sessionError } = await supabase.auth.setSession({
          access_token: data.session.access_token,
          refresh_token: data.session.refresh_token
        });

        if (sessionError) {
                    setError('Erreur lors de la création de la session. Réessayez.');
          setLoading(false);
          return;
        }

        // Enregistrer les métadonnées de l'admin dans sessionStorage
        sessionStorage.setItem('portal_admin', JSON.stringify(data.admin));

        // Rediriger vers le portail avec replace pour éviter le retour à la page de login
        window.location.replace('/portal');
      } else {
        // Fallback: pas de session auth, mais on peut continuer avec des fonctionnalités limitées
                sessionStorage.setItem('portal_admin', JSON.stringify(data.admin));
        window.location.replace('/portal');
      }
    } catch (err) {
            setError('Erreur de connexion. Vérifiez votre connexion internet.');
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-900 via-blue-900 to-gray-900 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="text-center mb-8">
            <div className="inline-flex items-center justify-center w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl mb-4">
              <Shield className="text-white" size={32} />
            </div>
            <h1 className="text-3xl font-black text-gray-900">Portal Admin</h1>
            <p className="text-gray-600 mt-2">Lengo 360 - Accès Administrateurs</p>
          </div>

          {error && (
            <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-lg flex items-start gap-3">
              <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
              <p className="text-red-800 text-sm">{error}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-6">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom d'utilisateur
              </label>
              <div className="relative">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="text"
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="admin"
                  required
                  autoFocus
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Mot de passe
              </label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full pl-10 pr-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="••••••••"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-gradient-to-r from-blue-600 to-blue-700 text-white py-3 rounded-lg font-semibold hover:from-blue-700 hover:to-blue-800 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Connexion...' : 'Se connecter'}
            </button>
          </form>

          <div className="mt-6 pt-6 border-t border-gray-200">
            <p className="text-xs text-gray-500 text-center">
              Accès réservé aux administrateurs de la plateforme
            </p>
          </div>
        </div>

        <div className="mt-6 text-center">
          <a
            href="https://lengo360.com"
            className="text-sm text-white hover:text-blue-200 transition-colors"
          >
            ← Retour au site
          </a>
        </div>
      </div>
    </div>
  );
}
