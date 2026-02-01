import { useEffect, useState, ReactNode } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';

interface ProtectedRouteProps {
  children: ReactNode;
}

export default function ProtectedRoute({ children }: ProtectedRouteProps) {
  const { user } = useAuth();
  const [checking, setChecking] = useState(true);
  const [companyExists, setCompanyExists] = useState(true);

  useEffect(() => {
    const checkCompany = async () => {
      if (!user) {
        setChecking(false);
        return;
      }

      // Ne pas vérifier si on est en train de vérifier le 2FA
      const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
      if (checking2FA) {
        setChecking(false);
        return;
      }

      try {
        const { data: companyExists, error } = await supabase
          .rpc('check_user_company_exists', { user_id: user.id });

        if (error) {
          setChecking(false);
          return;
        }

        if (companyExists === false) {
          setCompanyExists(false);
          await supabase.auth.signOut();
          window.location.replace('/login?error=company_deleted');
          return;
        }
      } catch (error) {
      }

      setChecking(false);
    };

    checkCompany();
  }, [user]);

  if (checking) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <span className="text-white font-bold text-2xl">L</span>
          </div>
          <p className="text-gray-600">Vérification...</p>
        </div>
      </div>
    );
  }

  if (!companyExists) {
    return null;
  }

  return <>{children}</>;
}
