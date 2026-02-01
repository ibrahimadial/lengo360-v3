import { useState, useEffect } from 'react';
import { Check, Crown, Zap, Sparkles, ArrowRight, TrendingUp, X, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useVisitorCurrency } from '../../hooks/useVisitorCurrency';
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
  trial_days: number;
  active: boolean;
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

export default function Pricing() {
  const { currency, loading: currencyLoading } = useVisitorCurrency();
  const { convertPrice, formatPrice } = useCurrencyConversion();
  const baseCurrency = 'GNF';
  const [plans, setPlans] = useState<SubscriptionPlan[]>([]);
  const [loading, setLoading] = useState(true);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [selectedPlan, setSelectedPlan] = useState<SubscriptionPlan | null>(null);

  useEffect(() => {
    loadPlans();

    const channel = supabase
      .channel('subscription_plans_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'subscription_plans'
        },
        () => {
          loadPlans();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadPlans = async () => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .order('price_monthly', { ascending: true });

      if (error) {
        throw error;
      }

      // Charger les modules pour chaque plan
      const convertedPlans = await Promise.all((data || []).map(async (plan) => {
        // Charger les modules du plan depuis plan_modules
        const { data: planModules } = await supabase
          .from('plan_modules')
          .select('module_code, available_modules(module_name)')
          .eq('plan_id', plan.id);

        const modulesArray = (planModules || []).map((pm: any) => pm.available_modules?.module_name || pm.module_code);

        return {
          ...plan,
          active: plan.is_active,
          price_monthly: typeof plan.price_monthly === 'string' ? parseFloat(plan.price_monthly) : plan.price_monthly,
          price_yearly: typeof plan.price_yearly === 'string' ? parseFloat(plan.price_yearly) : plan.price_yearly,
          max_users: typeof plan.max_users === 'string' ? parseInt(plan.max_users) : plan.max_users,
          max_projects: typeof plan.max_projects === 'string' ? parseInt(plan.max_projects) : plan.max_projects,
          max_storage_gb: typeof plan.max_storage_gb === 'string' ? parseInt(plan.max_storage_gb) : plan.max_storage_gb,
          trial_days: typeof plan.trial_days === 'string' ? parseInt(plan.trial_days) : (plan.trial_days || 0),
          features: modulesArray.length > 0 ? modulesArray : []
        };
      }));

      setPlans(convertedPlans);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const getMostPopularIndex = () => {
    if (plans.length <= 2) return -1;
    return Math.floor(plans.length / 2);
  };

  if (loading || currencyLoading) {
    return (
      <section id="pricing" className="relative py-24 px-4 sm:px-6 lg:px-8">
        <div className="max-w-7xl mx-auto text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      </section>
    );
  }

  return (
    <section id="pricing" className="relative py-24 px-4 sm:px-6 lg:px-8 overflow-hidden">
      <div className="absolute inset-0 bg-gradient-to-b from-gray-50 to-white"></div>
      <div className="absolute top-0 left-1/2 -translate-x-1/2 w-full h-px bg-gradient-to-r from-transparent via-gray-300 to-transparent"></div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-20 animate-fade-in">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-primary/10 rounded-full mb-6">
            <Crown className="text-primary" size={16} />
            <span className="text-sm font-semibold text-primary">Plans Flexibles</span>
          </div>
          <h2 className="text-4xl md:text-6xl font-black text-dark mb-6">
            Des tarifs adaptés à<br />
            <span className="text-primary">votre croissance</span>
          </h2>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto font-medium">
            Choisissez le plan qui correspond à vos besoins. Changez ou annulez à tout moment.
          </p>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-4 mt-8">
            <div className="flex items-center gap-4">
              <button
                onClick={() => setBillingCycle('monthly')}
                className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                  billingCycle === 'monthly'
                    ? 'bg-primary text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                Mensuel
              </button>
              <button
                onClick={() => setBillingCycle('yearly')}
                className={`px-6 py-2 rounded-lg font-semibold transition-all ${
                  billingCycle === 'yearly'
                    ? 'bg-primary text-white shadow-lg'
                    : 'bg-white text-gray-600 hover:bg-gray-50'
                }`}
              >
                Annuel
                <span className="ml-2 text-xs bg-green-500 text-white px-2 py-0.5 rounded-full">
                  Économisez 17%
                </span>
              </button>
            </div>
          </div>
        </div>

        <div className={`grid gap-8 max-w-7xl mx-auto ${
          plans.length === 1 ? 'md:grid-cols-1 max-w-md' :
          plans.length === 2 ? 'md:grid-cols-2' :
          plans.length === 3 ? 'md:grid-cols-3' :
          'md:grid-cols-4'
        }`}>
          {plans.map((plan, index) => {
            const Icon = getIconForPlan(plan.name);
            const color = getColorForPlan(index);
            const isPopular = index === getMostPopularIndex();
            const priceInGNF = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
            const convertedPrice = convertPrice(priceInGNF, baseCurrency, currency);

            return (
              <div
                key={plan.id}
                className={`relative group ${isPopular ? 'md:-mt-4 md:mb-4' : ''}`}
                style={{ animationDelay: `${index * 150}ms` }}
              >
                {isPopular && (
                  <div className="absolute -top-5 left-1/2 -translate-x-1/2 z-20">
                    <div className="bg-primary text-white px-6 py-2 rounded-full text-sm font-bold shadow-xl flex items-center gap-2">
                      <Crown size={14} />
                      Le plus populaire
                    </div>
                  </div>
                )}

                <div className={`relative bg-white rounded-3xl p-8 border-2 transition-all duration-500 ${
                  isPopular
                    ? 'border-primary shadow-2xl shadow-primary/20 scale-105'
                    : 'border-gray-200 hover:border-primary/50 hover:shadow-xl'
                }`}>
                  <div className="relative">
                    <div className={`inline-flex w-16 h-16 rounded-2xl ${color} items-center justify-center mb-6 shadow-lg transform group-hover:scale-110 group-hover:rotate-3 transition-all duration-500`}>
                      <Icon className="text-white" size={28} />
                    </div>

                    <h3 className="text-2xl font-black text-dark mb-2">{plan.name}</h3>
                    <p className="text-gray-600 mb-4 line-clamp-2">{plan.description}</p>

                    <div className="mb-6">
                      <div className="flex items-baseline gap-2 mb-1">
                        <span className="text-3xl font-black text-dark">
                          {formatPrice(convertedPrice, currency)}
                        </span>
                        <span className="text-gray-500 font-semibold text-lg">
                          / {billingCycle === 'monthly' ? 'mois' : 'an'}
                        </span>
                      </div>
                      {currency !== baseCurrency && (
                        <p className="text-xs text-gray-400 mb-1">
                          Prix converti depuis {baseCurrency}
                        </p>
                      )}
                      <p className="text-sm text-gray-500">
                        {plan.max_users === -1 ? 'Utilisateurs illimités' : `${plan.max_users} utilisateurs max`}
                        {' · '}
                        {plan.max_storage_gb} GB
                      </p>
                    </div>

                    <ul className="space-y-2 mb-6">
                      {plan.features.slice(0, 3).map((feature, featureIndex) => (
                        <li key={featureIndex} className="flex items-start gap-2">
                          <div className={`flex-shrink-0 w-5 h-5 rounded-full ${color} flex items-center justify-center mt-0.5`}>
                            <Check className="text-white" size={12} strokeWidth={3} />
                          </div>
                          <span className="text-gray-700 text-sm font-medium line-clamp-1">{feature}</span>
                        </li>
                      ))}
                      {plan.features.length > 3 && (
                        <li className="text-sm text-gray-500 font-medium ml-7">
                          + {plan.features.length - 3} autres fonctionnalités
                        </li>
                      )}
                    </ul>

                    <div className="space-y-3">
                      {plan.trial_days > 0 && (
                        <a
                          href={`/register?plan=${plan.id}&trial=true`}
                          className="w-full py-2.5 rounded-lg font-semibold text-sm transition-all duration-300 flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white shadow-lg hover:shadow-xl hover:scale-105"
                        >
                          <Clock size={14} />
                          Essayer gratuitement ({plan.trial_days} {plan.trial_days === 1 ? 'jour' : 'jours'})
                        </a>
                      )}
                      <button
                        onClick={() => setSelectedPlan(plan)}
                        className="w-full py-3 rounded-lg font-semibold transition-all duration-300 flex items-center justify-center gap-2 bg-white border-2 border-gray-300 text-gray-700 hover:border-primary hover:text-primary hover:shadow-md"
                      >
                        Voir plus
                        <ArrowRight size={16} className="group-hover:translate-x-1 transition-transform" />
                      </button>
                      <a
                        href={`/register?plan=${plan.id}`}
                        className={`w-full py-3 rounded-lg font-bold transition-all duration-300 flex items-center justify-center gap-2 ${
                        isPopular
                          ? 'bg-primary text-white shadow-lg hover:shadow-xl hover:scale-105'
                          : 'bg-gray-800 text-white hover:bg-gray-900 hover:scale-105'
                      }`}>
                        Commencer maintenant
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-16 text-center">
          <p className="text-gray-600 mb-6">Toutes les offres incluent une garantie satisfait ou remboursé de 30 jours</p>
          <div className="flex flex-wrap justify-center gap-8 items-center mb-8">
            {['Paiement sécurisé', 'Sans engagement', 'Support 24/7', 'Mises à jour gratuites'].map((item, index) => (
              <div key={index} className="flex items-center gap-2 text-gray-600">
                <Check className="text-primary" size={18} />
                <span className="font-medium">{item}</span>
              </div>
            ))}
          </div>

          <a
            href="/tarifs"
            className="inline-flex items-center gap-2 px-6 py-3 bg-white border border-gray-300 text-gray-700 font-medium rounded-lg hover:border-primary hover:text-primary hover:shadow-lg transition-all duration-300 group"
          >
            Voir tous les plans
            <ArrowRight size={18} className="group-hover:translate-x-1 transition-transform" />
          </a>
        </div>
      </div>

      {selectedPlan && (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center p-4 animate-fade-in" onClick={() => setSelectedPlan(null)}>
          <div className="bg-white rounded-3xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl" onClick={(e) => e.stopPropagation()}>
            <div className="sticky top-0 bg-white border-b border-gray-200 px-8 py-6 flex items-center justify-between rounded-t-3xl">
              <div className="flex items-center gap-4">
                <div className={`w-14 h-14 rounded-2xl ${getColorForPlan(plans.indexOf(selectedPlan))} flex items-center justify-center shadow-lg`}>
                  {(() => {
                    const Icon = getIconForPlan(selectedPlan.name);
                    return <Icon className="text-white" size={24} />;
                  })()}
                </div>
                <div>
                  <h3 className="text-3xl font-black text-dark">{selectedPlan.name}</h3>
                  <p className="text-gray-600">{selectedPlan.description}</p>
                </div>
              </div>
              <button
                onClick={() => setSelectedPlan(null)}
                className="w-10 h-10 rounded-full hover:bg-gray-100 flex items-center justify-center transition-colors"
              >
                <X className="text-gray-500" size={24} />
              </button>
            </div>

            <div className="p-8">
              <div className="bg-gradient-to-br from-gray-50 to-white rounded-2xl p-6 mb-8 border border-gray-200">
                <div className="flex items-baseline gap-2 mb-2">
                  <span className="text-3xl font-black text-dark">
                    {formatPrice(convertPrice(billingCycle === 'monthly' ? selectedPlan.price_monthly : selectedPlan.price_yearly, baseCurrency, currency), currency)}
                  </span>
                  <span className="text-gray-500 font-semibold text-lg">
                    / {billingCycle === 'monthly' ? 'mois' : 'an'}
                  </span>
                </div>
                {currency !== baseCurrency && (
                  <p className="text-xs text-gray-400 mb-2">
                    Prix converti depuis {baseCurrency}
                  </p>
                )}
                <p className="text-gray-600">
                  {selectedPlan.max_users === -1 ? 'Utilisateurs illimités' : `${selectedPlan.max_users} utilisateurs maximum`}
                  {' · '}
                  {selectedPlan.max_storage_gb} GB de stockage
                  {selectedPlan.max_projects === -1 ? ' · Projets illimités' : ` · ${selectedPlan.max_projects} projets`}
                </p>
              </div>

              <div className="mb-8">
                <h4 className="text-xl font-bold text-dark mb-6 flex items-center gap-2">
                  <div className={`w-8 h-8 rounded-xl ${getColorForPlan(plans.indexOf(selectedPlan))} flex items-center justify-center`}>
                    <Check className="text-white" size={16} strokeWidth={3} />
                  </div>
                  Fonctionnalités incluses
                </h4>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {selectedPlan.features.map((feature, featureIndex) => (
                    <div
                      key={featureIndex}
                      className="flex items-start gap-3 p-4 rounded-xl bg-gradient-to-br from-gray-50 to-white border border-gray-100 hover:border-primary/30 hover:shadow-md transition-all duration-300 group"
                    >
                      <div className={`flex-shrink-0 w-7 h-7 rounded-lg ${getColorForPlan(plans.indexOf(selectedPlan))} flex items-center justify-center shadow-sm group-hover:scale-110 transition-transform duration-300`}>
                        <Check className="text-white" size={14} strokeWidth={3} />
                      </div>
                      <span className="text-gray-700 font-medium leading-relaxed">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>

              <div className="flex gap-4">
                <button
                  onClick={() => setSelectedPlan(null)}
                  className="flex-1 py-4 rounded-xl font-bold transition-all duration-300 bg-gray-100 text-gray-700 hover:bg-gray-200"
                >
                  Fermer
                </button>
                <a
                  href={`/register?plan=${selectedPlan.id}`}
                  className="flex-1 py-4 rounded-xl font-bold transition-all duration-300 flex items-center justify-center gap-2 bg-primary text-white shadow-xl hover:shadow-2xl hover:scale-105"
                >
                  Choisir ce plan
                  <ArrowRight size={18} />
                </a>
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
