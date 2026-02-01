import { useState } from 'react';

interface LoginResult {
  success: boolean;
  error?: string;
  session?: any;
  user?: any;
  subscription?: any;
}

interface LoginCredentials {
  email?: string;
  phone?: string;
  password: string;
}

export function useSecureLogin() {
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const login = async (credentials: LoginCredentials): Promise<LoginResult> => {
    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/secure-app-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify(credentials)
        }
      );

      const data = await response.json();

      if (!response.ok) {
        let errorMessage = data.error || 'Erreur de connexion';

        // Messages d'erreur personnalisés selon le code de statut
        if (response.status === 429) {
          errorMessage = 'Trop de tentatives de connexion. Veuillez réessayer dans 15 minutes.';
        } else if (response.status === 423) {
          errorMessage = 'Votre compte est temporairement bloqué suite à plusieurs tentatives échouées. Veuillez réessayer dans 15 minutes.';
        } else if (response.status === 401) {
          errorMessage = 'Email/téléphone ou mot de passe incorrect. Attention : après 3 tentatives échouées, votre compte sera bloqué pendant 15 minutes.';
        }

        setError(errorMessage);
        return { success: false, error: errorMessage };
      }

      setError(null);
      return {
        success: true,
        session: data.session,
        user: data.user,
        subscription: data.subscription
      };
    } catch (err) {
      const errorMessage = 'Impossible de se connecter au serveur. Veuillez vérifier votre connexion internet.';
      setError(errorMessage);
      return { success: false, error: errorMessage };
    } finally {
      setIsLoading(false);
    }
  };

  const clearError = () => setError(null);

  return {
    login,
    isLoading,
    error,
    clearError
  };
}
