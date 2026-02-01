import { useState, useEffect, useCallback, useRef } from 'react';
import { supabase } from '../lib/supabase';

interface Subscription {
  active: boolean;
  plan: string;
  renewAt: string | null;
  status: string;
  hasMessaging: boolean;
  hasConnections: boolean;
  trialEndDate: string | null;
  isTrialExpired: boolean;
  daysRemaining: number | null;
}

let subscriptionCache: { data: Subscription | null; timestamp: number } | null = null;
const CACHE_DURATION = 30000;

export function useSubscription() {
  const [subscription, setSubscription] = useState<Subscription>({
    active: false,
    plan: 'Découverte',
    renewAt: null,
    status: 'inactive',
    hasMessaging: false,
    hasConnections: false,
    trialEndDate: null,
    isTrialExpired: false,
    daysRemaining: null
  });
  const [loading, setLoading] = useState(true);
  const isFetchingRef = useRef(false);

  const fetchSubscription = useCallback(async () => {
    if (isFetchingRef.current) {
      return;
    }

    if (subscriptionCache && Date.now() - subscriptionCache.timestamp < CACHE_DURATION) {
      if (subscriptionCache.data) {
        setSubscription(subscriptionCache.data);
      }
      setLoading(false);
      return;
    }

    isFetchingRef.current = true;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        return;
      }

      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileError) {
        throw profileError;
      }

      if (!profile?.company_id) {
        return;
      }

      await supabase.rpc('check_and_expire_trials');

      const { data: subscriptions, error } = await supabase
        .from('company_subscriptions')
        .select('*, plans:subscription_plans(*)')
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'trial', 'expired', 'pending'])
        .order('created_at', { ascending: false })
        .limit(1);

      if (error) {
        throw error;
      }

      const data = subscriptions?.[0];

      if (data) {
        const planName = data.plans?.name || 'Découverte';
        const hasMessaging = ['Connect', 'Business', 'Premium'].includes(planName);
        const hasConnections = ['Connect', 'Business', 'Premium'].includes(planName);

        const trialEndDate = data.trial_end_date;
        const isTrialExpired = data.status === 'expired' || (data.status === 'trial' && trialEndDate && new Date(trialEndDate) < new Date());

        let daysRemaining = null;
        if (data.status === 'trial' && trialEndDate) {
          const endDate = new Date(trialEndDate);
          const today = new Date();
          const diffTime = endDate.getTime() - today.getTime();
          daysRemaining = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
          if (daysRemaining < 0) daysRemaining = 0;
        }

        const subscriptionData = {
          active: data.status === 'active' || (data.status === 'trial' && !isTrialExpired),
          plan: planName,
          renewAt: data.end_date,
          status: data.status,
          hasMessaging,
          hasConnections,
          trialEndDate,
          isTrialExpired,
          daysRemaining
        };

        subscriptionCache = {
          data: subscriptionData,
          timestamp: Date.now()
        };

        setSubscription(subscriptionData);
      }
    } catch (error) {
    } finally {
      setLoading(false);
      isFetchingRef.current = false;
    }
  }, []);

  useEffect(() => {
    fetchSubscription();
  }, [fetchSubscription]);

  const startSubscription = async () => {
    alert('Redirection vers Lengo Pay pour le paiement...\n\nCette fonctionnalité sera bientôt disponible.');
  };

  return {
    subscription,
    loading,
    startSubscription,
    refresh: fetchSubscription
  };
}
