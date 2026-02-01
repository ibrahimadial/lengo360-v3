import { useState, useEffect } from 'react';
import { X, Check, Crown, Zap, Sparkles, TrendingUp, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCurrencyConversion } from '../../hooks/useCurrencyConversion';

interface SubscriptionPlan {
  id: string;
  name: string;
  description: string;
  price_monthly: number;
  price_yearly: number;
  features: string[];
  max_users: number;
  max_projects: number;
  max_storage_gb: number;
  active: boolean;
  trial_days: number | null;
}

interface UpgradePlansModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentPlanName?: string;
}

const getIconForPlan = (name: string) => {
  const normalizedName = name.toLowerCase();
  if (normalizedName.includes('découverte') || normalizedName.includes('starter')) return Zap;
  if (normalizedName.includes('connect') || normalizedName.includes('business')) return Crown;
  if (normalizedName.includes('premium') || normalizedName.includes('enterprise')) return Sparkles;
  return TrendingUp;
};

const getColorForPlan = (index: number) => {
  const colors = [
    'bg-blue-500',
    'bg-emerald-500',
    'bg-primary',
    'bg-purple-500'
  ];
  return colors[index % colors.length];
};

export default function UpgradePlansModal({ isOpen, onClose, currentPlanName }: UpgradePlansModalProps) {
  const { currency } = useCompanyCurrency();
  const { convertPrice, formatPrice } = useCurrencyConversion();
  const baseCurrency = 'GNF';
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const { user } = useAuth();

  useEffect(() => {
    if (isOpen) {
      loadPlans();
    }
  }, [isOpen]);

  const loadPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true });

      if (error) throw error;

      const convertedPlans = (data || []).map(plan => ({
        ...plan,
        active: plan.is_active,
        price_monthly: typeof plan.price_monthly === 'string' ? parseFloat(plan.price_monthly) : plan.price_monthly,
        price_yearly: typeof plan.price_yearly === 'string' ? parseFloat(plan.price_yearly) : plan.price_yearly,
        max_users: typeof plan.max_users === 'string' ? parseInt(plan.max_users) : plan.max_users,
        max_projects: typeof plan.max_projects === 'string' ? parseInt(plan.max_projects) : plan.max_projects,
        max_storage_gb: typeof plan.max_storage_gb === 'string' ? parseInt(plan.max_storage_gb) : plan.max_storage_gb
      }));

      setPlans(convertedPlans);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };


  const handleSelectPlan = async (plan: SubscriptionPlan) => {
    if (!user) {
      const trialParam = plan.trial_days && plan.trial_days > 0 ? '&trial=true' : '';
      window.location.href = `/register?plan=${plan.id}${trialParam}`;
      return;
    }

    try {
      const { data } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      const companyId = data?.company_id;

      if (companyId) {
        window.location.href = `/cart?plan=${plan.id}&company=${companyId}&cycle=${billingCycle}`;
      }
    } catch (error) {
    }
  };

  const isCurrentPlan = (planName: string) => {
    return currentPlanName && planName.toLowerCase() === currentPlanName.toLowerCase();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 bg-black/50 backdrop-blur-sm flex items-center justify-center z-[9999] p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto relative z-[10000]">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between z-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Choisissez votre plan</h2>
            <p className="text-gray-600 text-sm mt-1">Sélectionnez le plan qui correspond le mieux à vos besoins</p>
          </div>
          <button
            onClick={onClose}
            className="text-gray-500 hover:text-gray-700 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="p-6">
          {/* Toggle de cycle de facturation */}
          <div className="flex justify-center mb-8">
            <div className="inline-flex bg-gray-100 rounded-lg p-1">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-6 py-2 rounded-md font-semibold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-white text-primary shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Mensuel
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-6 py-2 rounded-md font-semibold transition-all ${
                  billingCycle === 'yearly'
                    ? 'bg-white text-primary shadow-md'
                    : 'text-gray-600 hover:text-gray-900'
                }`}
              >
                Annuel
                <span className="ml-2 text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">
                  Économisez
                </span>
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex justify-center items-center py-12">
              <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
            </div>
          ) : (
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {plans.map((plan, index) => {
                const Icon = getIconForPlan(plan.name);
                const bgColor = getColorForPlan(index);
                const priceInGNF = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
                const convertedPrice = convertPrice(priceInGNF, baseCurrency, currency);
                const isCurrent = isCurrentPlan(plan.name);

                return (
                  <div
                    key={plan.id}
                    className={`relative bg-white rounded-xl shadow-lg hover:shadow-2xl transition-all duration-300 overflow-hidden border-2 ${
                      isCurrent ? 'border-primary' : 'border-gray-200'
                    }`}
                  >
                    {isCurrent && (
                      <div className="absolute top-4 right-4 bg-primary text-white text-xs font-bold px-3 py-1 rounded-full">
                        Pack actuel
                      </div>
                    )}

                    <div className={`${bgColor} p-6 text-white`}>
                      <div className="flex items-center gap-3 mb-2">
                        <div className="w-12 h-12 bg-white/20 rounded-lg flex items-center justify-center">
                          <Icon size={24} />
                        </div>
                        <h3 className="text-2xl font-bold">{plan.name}</h3>
                      </div>
                      <p className="text-white/90 text-sm">{plan.description}</p>
                    </div>

                    <div className="p-6">
                      <div className="mb-6">
                        <div className="flex items-baseline gap-2">
                          <span className="text-4xl font-bold text-gray-900">
                            {formatPrice(convertedPrice, currency).split(' ')[0]}
                          </span>
                          <span className="text-gray-600">{currency}</span>
                        </div>
                        <p className="text-sm text-gray-600 mt-1">
                          par {billingCycle === 'monthly' ? 'mois' : 'an'}
                        </p>
                        {currency !== baseCurrency && (
                          <p className="text-xs text-gray-400 mt-1">
                            Converti depuis {baseCurrency}
                          </p>
                        )}
                      </div>

                      <ul className="space-y-3 mb-6">
                        {plan.features.slice(0, 5).map((feature, idx) => (
                          <li key={idx} className="flex items-start gap-2 text-sm">
                            <Check className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
                            <span className="text-gray-700">{feature}</span>
                          </li>
                        ))}
                      </ul>

                      <button
                        onClick={() => handleSelectPlan(plan)}
                        className={`w-full py-3 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 ${
                          isCurrent
                            ? 'bg-primary text-white hover:bg-primary/90'
                            : 'bg-gray-900 text-white hover:bg-gray-800'
                        }`}
                      >
                        {isCurrent ? 'Continuer avec ce pack' : 'Changer de pack'}
                        <ArrowRight size={18} />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
