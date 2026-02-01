import { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { supabase } from '../lib/supabase';

interface PortalAdmin {
  id: string;
  username: string;
  role: string;
  email: string;
  full_name: string;
  photo_url: string | null;
}

interface PortalSecurityContextType {
  admin: PortalAdmin | null;
  sessionToken: string | null;
  isLoading: boolean;
  login: (username: string, password: string, fingerprint?: string) => Promise<{ success: boolean; error?: string }>;
  logout: () => Promise<void>;
  refreshToken: () => Promise<boolean>;
  hasPermission: (resource: string, action: string) => boolean;
}

const PortalSecurityContext = createContext<PortalSecurityContextType | undefined>(undefined);

const STORAGE_KEY = 'portal_session';
const REFRESH_KEY = 'portal_refresh';

export function PortalSecurityProvider({ children }: { children: ReactNode }) {
  const [admin, setAdmin] = useState<PortalAdmin | null>(null);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const generateFingerprint = async (): Promise<string> => {
    const components = [
      navigator.userAgent,
      navigator.language,
      screen.colorDepth,
      screen.width + 'x' + screen.height,
      new Date().getTimezoneOffset(),
      !!window.sessionStorage,
      !!window.localStorage
    ];

    const fingerprint = components.join('|');
    const encoder = new TextEncoder();
    const data = encoder.encode(fingerprint);
    const hashBuffer = await crypto.subtle.digest('SHA-256', data);
    const hashArray = Array.from(new Uint8Array(hashBuffer));
    return hashArray.map(b => b.toString(16).padStart(2, '0')).join('');
  };

  const login = async (username: string, password: string, customFingerprint?: string) => {
    try {
      const fingerprint = customFingerprint || await generateFingerprint();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-secure-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            action: 'login',
            username,
            password,
            fingerprint
          })
        }
      );

      const data = await response.json();

      if (!response.ok) {
        return { success: false, error: data.error || 'Erreur de connexion' };
      }

      setAdmin(data.admin);
      setSessionToken(data.session_token);
      setRefreshToken(data.refresh_token);

      localStorage.setItem(STORAGE_KEY, data.session_token);
      localStorage.setItem(REFRESH_KEY, data.refresh_token);

      return { success: true };
    } catch (error) {
            return { success: false, error: 'Erreur de connexion au serveur' };
    }
  };

  const logout = async () => {
    try {
      if (sessionToken) {
        await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-secure-login`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
            },
            body: JSON.stringify({
              action: 'logout',
              session_token: sessionToken
            })
          }
        );
      }
    } catch (error) {
          } finally {
      setAdmin(null);
      setSessionToken(null);
      setRefreshToken(null);
      localStorage.removeItem(STORAGE_KEY);
      localStorage.removeItem(REFRESH_KEY);
    }
  };

  const refreshTokenFunc = async (): Promise<boolean> => {
    try {
      const storedRefreshToken = localStorage.getItem(REFRESH_KEY);

      if (!storedRefreshToken) {
        return false;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/portal-admin-secure-login`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
          },
          body: JSON.stringify({
            action: 'refresh',
            refresh_token: storedRefreshToken
          })
        }
      );

      if (!response.ok) {
        await logout();
        return false;
      }

      const data = await response.json();

      setAdmin(data.admin);
      setSessionToken(data.session_token);

      localStorage.setItem(STORAGE_KEY, data.session_token);

      return true;
    } catch (error) {
            await logout();
      return false;
    }
  };

  const hasPermission = (resource: string, action: string): boolean => {
    if (!admin) return false;

    if (admin.role === 'super_admin') return true;

    const permissions: Record<string, Record<string, string[]>> = {
      admin: {
        companies: ['read', 'update'],
        users: ['read', 'update'],
        subscriptions: ['read', 'update'],
        tickets: ['read', 'update'],
        blog: ['read', 'create', 'update'],
        settings: ['read']
      },
      finance: {
        subscriptions: ['read', 'update'],
        invoices: ['read'],
        payments: ['read'],
        expenses: ['read', 'create']
      },
      account_manager: {
        companies: ['read'],
        tickets: ['read', 'update'],
        communication: ['read', 'create']
      }
    };

    const rolePermissions = permissions[admin.role];
    if (!rolePermissions) return false;

    const resourceActions = rolePermissions[resource];
    if (!resourceActions) return false;

    return resourceActions.includes(action);
  };

  useEffect(() => {
    const initSession = async () => {
      const storedToken = localStorage.getItem(STORAGE_KEY);
      const storedRefreshToken = localStorage.getItem(REFRESH_KEY);

      if (storedToken && storedRefreshToken) {
        setSessionToken(storedToken);
        setRefreshToken(storedRefreshToken);

        const refreshed = await refreshTokenFunc();
        if (!refreshed) {
          await logout();
        }
      }

      setIsLoading(false);
    };

    initSession();

    const refreshInterval = setInterval(() => {
      if (sessionToken) {
        refreshTokenFunc();
      }
    }, 7 * 60 * 60 * 1000);

    return () => clearInterval(refreshInterval);
  }, []);

  return (
    <PortalSecurityContext.Provider
      value={{
        admin,
        sessionToken,
        isLoading,
        login,
        logout,
        refreshToken: refreshTokenFunc,
        hasPermission
      }}
    >
      {children}
    </PortalSecurityContext.Provider>
  );
}

export function usePortalSecurity() {
  const context = useContext(PortalSecurityContext);
  if (context === undefined) {
    throw new Error('usePortalSecurity must be used within a PortalSecurityProvider');
  }
  return context;
}

export async function makeSecurePortalRequest(
  endpoint: string,
  options: RequestInit = {}
): Promise<Response> {
  const sessionToken = localStorage.getItem(STORAGE_KEY);

  if (!sessionToken) {
    throw new Error('No session token');
  }

  const headers = {
    ...options.headers,
    'Authorization': `Bearer ${sessionToken}`,
    'Content-Type': 'application/json'
  };

  const response = await fetch(
    `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${endpoint}`,
    {
      ...options,
      headers
    }
  );

  if (response.status === 401) {
    const context = useContext(PortalSecurityContext);
    if (context) {
      const refreshed = await context.refreshToken();
      if (refreshed) {
        const newToken = localStorage.getItem(STORAGE_KEY);
        headers.Authorization = `Bearer ${newToken}`;
        return fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/${endpoint}`,
          { ...options, headers }
        );
      }
    }
    throw new Error('Session expired');
  }

  return response;
}
