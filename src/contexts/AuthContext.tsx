import { createContext, useContext, useEffect, useState, ReactNode } from 'react';
import { User } from '@supabase/supabase-js';
import { supabase } from '../lib/supabase';

interface AuthContextType {
  user: User | null;
  currentCompany: string | null;
  loading: boolean;
  requiresMFA: boolean;
  pendingMFAUserId: string | null;
  signIn: (email: string, password: string) => Promise<{ requiresMFA: boolean; userId?: string }>;
  signUp: (email: string, password: string, fullName?: string) => Promise<{ data: any; error: any }>;
  signOut: () => Promise<void>;
  completeMFAVerification: () => void;
  cancelMFAVerification: () => void;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [currentCompany, setCurrentCompany] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [requiresMFA, setRequiresMFA] = useState(false);
  const [pendingMFAUserId, setPendingMFAUserId] = useState<string | null>(null);

  useEffect(() => {
    const loadUserCompany = async (userId: string) => {
      try {
                const { data: profile, error } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', userId)
          .maybeSingle();

                
        if (error) {
          return null;
        }

        const companyId = profile?.company_id;
                return (companyId && companyId.trim() !== '') ? companyId : null;
      } catch (error) {
                return null;
      }
    };

    const checkCompanyExists = async (userId: string) => {
      try {
        // Ne pas vérifier si on est en train de vérifier le 2FA
        const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
        if (checking2FA) {
          return true;
        }

        const { data: companyExists, error } = await supabase
          .rpc('check_user_company_exists', { user_id: userId });

        if (error) {
          console.log('Error checking company exists (ignored):', error.message);
          return true;
        }

        if (companyExists === false) {
          await supabase.auth.signOut();
          window.location.replace('/login?error=company_deleted');
          return false;
        }

        return true;
      } catch (error) {
        console.log('Exception checking company exists (ignored):', error);
        return true;
      }
    };

    supabase.auth.getSession().then(async ({ data: { session } }) => {
      if (session?.user) {
        const exists = await checkCompanyExists(session.user.id);
        if (exists) {
          setUser(session.user);
          const companyId = await loadUserCompany(session.user.id);
          setCurrentCompany(companyId);
        } else {
          setUser(null);
          setCurrentCompany(null);
        }
      } else {
        setUser(null);
        setCurrentCompany(null);
      }
      setLoading(false);
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      (async () => {
        if (session?.user) {
          const exists = await checkCompanyExists(session.user.id);
          if (exists) {
            setUser((prevUser) => {
              if (prevUser?.id === session.user.id) return prevUser;
              return session.user;
            });
            const companyId = await loadUserCompany(session.user.id);
            setCurrentCompany((prevCompany) => {
              if (prevCompany === companyId) return prevCompany;
              return companyId;
            });
          } else {
            setUser(null);
            setCurrentCompany(null);
          }
        } else {
          setUser(null);
          setCurrentCompany(null);
        }
      })();
    });

    return () => subscription.unsubscribe();
  }, []);

  const signIn = async (email: string, password: string) => {
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });
    if (error) throw error;

    if (data?.user) {
      const { data: mfaSettings } = await supabase
        .from('user_mfa_settings')
        .select('totp_enabled')
        .eq('user_id', data.user.id)
        .single();

      if (mfaSettings?.totp_enabled) {
        // Ne PAS déconnecter l'utilisateur - garder la session pour vérification 2FA
        // La session est maintenue mais l'accès aux fonctionnalités est bloqué jusqu'à vérification
        setRequiresMFA(true);
        setPendingMFAUserId(data.user.id);
        sessionStorage.setItem('checking_2fa', 'true');
        // ✅ SÉCURITÉ: Ne plus stocker email/password en sessionStorage
        return { requiresMFA: true, userId: data.user.id };
      }
    }

    return { requiresMFA: false };
  };

  const completeMFAVerification = async () => {
    sessionStorage.removeItem('checking_2fa');

    setRequiresMFA(false);
    setPendingMFAUserId(null);

    // ✅ SÉCURITÉ: L'utilisateur reste connecté, pas besoin de se reconnecter
    // La session Supabase est déjà active depuis signIn
  };

  const cancelMFAVerification = async () => {
    sessionStorage.removeItem('checking_2fa');

    setRequiresMFA(false);
    setPendingMFAUserId(null);
    await supabase.auth.signOut();
  };

  const signUp = async (email: string, password: string, fullName?: string) => {
    const { data, error } = await supabase.auth.signUp({
      email,
      password,
      options: fullName ? {
        data: { full_name: fullName }
      } : undefined
    });
    return { data, error };
  };

  const signOut = async () => {
    // Récupérer le session token du sessionStorage
    const sessionToken = sessionStorage.getItem('session_token');

    // Supprimer la session active de la base de données AVANT de se déconnecter
    if (sessionToken) {
      try {
        // Attendre que la session soit bien terminée
        await supabase.rpc('terminate_session', {
          p_session_token: sessionToken
        });
        // Attendre 500ms pour s'assurer que la suppression est bien propagée
        await new Promise(resolve => setTimeout(resolve, 500));
      } catch (error) {
        // Même en cas d'erreur, continuer la déconnexion
      }
      sessionStorage.removeItem('session_token');
    }

    // Nettoyer la page mémorisée pour revenir au dashboard lors de la prochaine connexion
    localStorage.removeItem('selectedPage');
    localStorage.removeItem('session_expired');
    localStorage.removeItem('duplicate_session');
    sessionStorage.removeItem('checking_2fa');

    // Ensuite seulement, se déconnecter de Supabase
    const { error } = await supabase.auth.signOut();
    if (error) throw error;

    // Attendre encore un peu avant de permettre une nouvelle connexion
    await new Promise(resolve => setTimeout(resolve, 200));
  };

  return (
    <AuthContext.Provider value={{
      user,
      currentCompany,
      loading,
      requiresMFA,
      pendingMFAUserId,
      signIn,
      signUp,
      signOut,
      completeMFAVerification,
      cancelMFAVerification
    }}>
      {children}
    </AuthContext.Provider>
  );
}

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
