import { useEffect, useRef, useState } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { generateSessionToken } from '../../utils/crypto';

const INACTIVITY_TIMEOUT = 10 * 60 * 1000;
const ACTIVITY_CHECK_INTERVAL = 30 * 1000;
const SESSION_UPDATE_INTERVAL = 60 * 1000;

function generateBrowserFingerprint(): string {
  const nav = navigator;
  const screen = window.screen;

  const fingerprint = [
    nav.userAgent,
    nav.language,
    screen.colorDepth,
    screen.width,
    screen.height,
    new Date().getTimezoneOffset(),
    !!window.sessionStorage,
    !!window.localStorage,
  ].join('|');

  let hash = 0;
  for (let i = 0; i < fingerprint.length; i++) {
    const char = fingerprint.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }

  return Math.abs(hash).toString(36);
}

interface SessionManagerProps {
  onInactive: () => void;
  onDuplicateSession: (browserInfo: string) => void;
}

export default function SessionManager({ onInactive, onDuplicateSession }: SessionManagerProps) {
  const { user } = useAuth();
  const lastActivityRef = useRef(Date.now());
  const sessionTokenRef = useRef<string | null>(null);
  const browserFingerprintRef = useRef<string>(generateBrowserFingerprint());
  const checkIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const updateIntervalRef = useRef<NodeJS.Timeout | null>(null);
  const [isInitialized, setIsInitialized] = useState(false);

  const updateActivity = () => {
    lastActivityRef.current = Date.now();
  };

  const initializeSession = async () => {
    if (!user?.id || isInitialized) return;

    // Ne pas initialiser de session si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    try {
      const sessionToken = generateSessionToken(user.id);
      sessionTokenRef.current = sessionToken;

      // Sauvegarder le token dans sessionStorage pour la déconnexion
      sessionStorage.setItem('session_token', sessionToken);

      // D'abord créer/mettre à jour la session (qui nettoie les anciennes)
      const { error: upsertError } = await supabase.rpc('upsert_user_session', {
        p_user_id: user.id,
        p_session_token: sessionToken,
        p_browser_fingerprint: browserFingerprintRef.current,
        p_ip_address: null
      });

      if (upsertError) {
        return;
      }

      // Attendre un peu pour que le nettoyage soit terminé
      await new Promise(resolve => setTimeout(resolve, 200));

      // Ensuite vérifier les sessions dupliquées
      const { data: duplicateCheck, error: duplicateError } = await supabase
        .rpc('check_duplicate_session', {
          p_user_id: user.id,
          p_session_token: sessionToken,
          p_browser_fingerprint: browserFingerprintRef.current
        });

      if (duplicateError) {
        return;
      }

      if (duplicateCheck && duplicateCheck.length > 0 && duplicateCheck[0].has_duplicate) {
        onDuplicateSession(duplicateCheck[0].active_browser || 'un autre navigateur');
        return;
      }

      setIsInitialized(true);
      startActivityMonitoring();
    } catch (error) {
    }
  };

  const updateSessionActivity = async () => {
    if (!sessionTokenRef.current) return;

    try {
      await supabase.rpc('update_session_activity', {
        p_session_token: sessionTokenRef.current
      });
    } catch (error) {
    }
  };

  const terminateSession = async () => {
    if (!sessionTokenRef.current) return;

    try {
      await supabase.rpc('terminate_session', {
        p_session_token: sessionTokenRef.current
      });
      // Attendre un peu pour s'assurer que la suppression est propagée
      await new Promise(resolve => setTimeout(resolve, 300));
      sessionTokenRef.current = null;
      sessionStorage.removeItem('session_token');
    } catch (error) {
      // En cas d'erreur, nettoyer quand même localement
      sessionTokenRef.current = null;
      sessionStorage.removeItem('session_token');
    }
  };

  const checkInactivity = () => {
    const now = Date.now();
    const timeSinceLastActivity = now - lastActivityRef.current;

    if (timeSinceLastActivity >= INACTIVITY_TIMEOUT) {
      terminateSession();
      onInactive();
    }
  };

  const startActivityMonitoring = () => {
    checkIntervalRef.current = setInterval(checkInactivity, ACTIVITY_CHECK_INTERVAL);
    updateIntervalRef.current = setInterval(updateSessionActivity, SESSION_UPDATE_INTERVAL);

    const events = ['mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
    events.forEach(event => {
      window.addEventListener(event, updateActivity);
    });

    return () => {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
      if (updateIntervalRef.current) clearInterval(updateIntervalRef.current);
      events.forEach(event => {
        window.removeEventListener(event, updateActivity);
      });
    };
  };

  useEffect(() => {
    if (user?.id && !isInitialized) {
      initializeSession();
    }

    return () => {
      if (checkIntervalRef.current) clearInterval(checkIntervalRef.current);
      if (updateIntervalRef.current) clearInterval(updateIntervalRef.current);
    };
  }, [user?.id]);

  useEffect(() => {
    return () => {
      terminateSession();
    };
  }, []);

  return null;
}
