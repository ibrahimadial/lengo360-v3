import { useState, useEffect } from 'react';
import { CreditCard, Smartphone, ArrowLeft, Check, Building } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';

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
}

export default function Payment() {
  const { currency, country } = useCompanyCurrency();
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [processingPayment, setProcessingPayment] = useState(false);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const { user } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planId = params.get('plan');
    const company = params.get('company');
    const cycle = params.get('cycle') as 'monthly' | 'yearly' || 'monthly';

    setBillingCycle(cycle);
    setCompanyId(company);

    if (planId) {
      loadPlan(planId);
    } else {
      window.location.href = '/tarifs';
    }
  }, []);

  const loadPlan = async (planId: string) => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('id', planId)
        .single();

      if (error) throw error;

      // Convert numeric strings to numbers
      const convertedPlan = data ? {
        ...data,
        price_monthly: parseFloat(data.price_monthly),
        price_yearly: parseFloat(data.price_yearly)
      } : null;

      setPlan(convertedPlan);
    } catch (error) {
      window.location.href = '/tarifs';
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('fr-GN', { maximumFractionDigits: 0 });
  };

  const handlePayment = async (paymentMethod: 'mobile' | 'card') => {
    if (!plan) return;

    let phoneNumber = '';

    if (paymentMethod === 'mobile') {
      phoneNumber = prompt('Entrez votre numéro de téléphone Mobile Money (ex: +224XXXXXXXXX):') || '';
      if (!phoneNumber) {
        alert('Le numéro de téléphone est requis pour effectuer le paiement.');
        return;
      }

      const phoneRegex = /^(\+224|224)?[6-7]\d{8}$/;
      if (!phoneRegex.test(phoneNumber.replace(/\s+/g, ''))) {
        alert('Format de numéro invalide. Veuillez utiliser le format: +224XXXXXXXXX');
        return;
      }
    }

    setProcessingPayment(true);
    try {
      let targetCompanyId = companyId;

      if (!targetCompanyId && user) {
        const { data: profile } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', user.id)
          .single();

        targetCompanyId = profile?.company_id;
      }

      if (!targetCompanyId) {
        alert('Erreur: Impossible de trouver votre entreprise. Veuillez vous reconnecter.');
        return;
      }

      const channel = paymentMethod === 'card' ? 'card' : 'mobile';
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscription-payment`;

      const payload: any = {
        company_id: targetCompanyId,
        plan_id: plan.id,
        billing_cycle: billingCycle,
        channel: channel,
      };

      if (phoneNumber) {
        payload.phone_number = phoneNumber;
      }

      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Session expirée. Veuillez vous reconnecter.');
        return;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
        },
        body: JSON.stringify(payload),
      });

      const data = await response.json();

      if (!response.ok || data.error) {
        throw new Error(data.error || data.details || 'Erreur lors du paiement');
      }

      if (data.success) {
        window.location.href = `/payment-success?transaction=${data.pay_id}`;
      }
    } catch (error: any) {
      alert(`Erreur lors du traitement du paiement:\n${error.message}`);
    } finally {
      setProcessingPayment(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50 flex items-center justify-center">
        <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!plan) {
    return null;
  }

  const price = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50">
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>

      <div className="max-w-4xl mx-auto px-4 py-12 relative z-10">
        <a
          href={user ? "/dashboard" : "/"}
          className="flex items-center gap-2 text-gray-600 hover:text-primary mb-8 transition-colors"
        >
          <ArrowLeft size={20} />
          {user ? "Retour au tableau de bord" : "Retour à l'accueil"}
        </a>

        <div className="bg-white rounded-3xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-primary to-orange-500 text-white px-8 py-12">
            <div className="flex items-center gap-3 mb-4">
              <Building className="text-white" size={32} />
              <h1 className="text-4xl font-black">Finaliser votre abonnement</h1>
            </div>
            <p className="text-white/90 text-lg">
              Vous êtes à quelques instants de rejoindre le réseau LENGO360
            </p>
          </div>

          <div className="p-8">
            <div className="grid md:grid-cols-2 gap-8">
              <div>
                <h2 className="text-2xl font-bold text-dark mb-6">Récapitulatif du plan</h2>

                <div className="bg-gradient-to-br from-gray-50 to-white border-2 border-gray-200 rounded-2xl p-6 mb-6">
                  <div className="flex items-start justify-between mb-4">
                    <div>
                      <h3 className="text-xl font-bold text-dark">{plan.name}</h3>
                      <p className="text-gray-600 text-sm">{plan.description}</p>
                    </div>
                  </div>

                  <div className="border-t-2 border-gray-200 pt-4 mb-4">
                    <div className="flex justify-between items-baseline">
                      <span className="text-gray-600">Prix:</span>
                      <div className="text-right">
                        <span className="text-4xl font-black text-dark">
                          {formatPrice(price)}
                        </span>
                        <span className="text-gray-600 ml-2">{currency}</span>
                      </div>
                    </div>
                    <div className="text-sm text-gray-500 text-right mt-1">
                      Facturation {billingCycle === 'monthly' ? 'mensuelle' : 'annuelle'}
                    </div>
                  </div>

                  <div className="flex gap-2 mb-4">
                    <button
                      onClick={() => setBillingCycle('monthly')}
                      className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
                        billingCycle === 'monthly'
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Mensuel
                    </button>
                    <button
                      onClick={() => setBillingCycle('yearly')}
                      className={`flex-1 py-2 px-4 rounded-lg font-semibold transition-all ${
                        billingCycle === 'yearly'
                          ? 'bg-primary text-white'
                          : 'bg-gray-100 text-gray-600 hover:bg-gray-200'
                      }`}
                    >
                      Annuel (-17%)
                    </button>
                  </div>

                  <div className="space-y-2">
                    <p className="text-sm font-semibold text-gray-700">Inclus dans ce plan:</p>
                    <ul className="space-y-2">
                      {plan.features.slice(0, 4).map((feature, index) => (
                        <li key={index} className="flex items-start gap-2 text-sm text-gray-600">
                          <Check className="text-primary flex-shrink-0 mt-0.5" size={16} />
                          <span>{feature}</span>
                        </li>
                      ))}
                      {plan.features.length > 4 && (
                        <li className="text-sm text-gray-500 italic">
                          + {plan.features.length - 4} autres fonctionnalités
                        </li>
                      )}
                    </ul>
                  </div>
                </div>

                <div className="bg-blue-50 border border-blue-200 rounded-xl p-4">
                  <p className="text-sm text-blue-900">
                    <strong>Garantie satisfait ou remboursé 30 jours.</strong> Vous pouvez annuler votre abonnement à tout moment.
                  </p>
                </div>
              </div>

              <div>
                <h2 className="text-2xl font-bold text-dark mb-6">Méthode de paiement</h2>

                <div className="space-y-4">
                  {country !== 'Maroc' && country !== 'Morocco' && (
                    <button
                      onClick={() => handlePayment('mobile')}
                      disabled={processingPayment}
                      className="w-full p-6 bg-gradient-to-r from-emerald-500 to-green-600 text-white rounded-2xl hover:shadow-xl transition-all flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed group"
                    >
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                          <Smartphone size={28} />
                        </div>
                        <div className="text-left">
                          <p className="font-bold text-lg">Mobile Money</p>
                          <p className="text-sm text-white/80">Orange Money, MTN, Moov</p>
                        </div>
                      </div>
                      <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                        <span className="text-2xl">→</span>
                      </div>
                    </button>
                  )}

                  <button
                    onClick={() => handlePayment('card')}
                    disabled={processingPayment}
                    className="w-full p-6 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-2xl hover:shadow-xl transition-all flex items-center justify-between disabled:opacity-50 disabled:cursor-not-allowed group"
                  >
                    <div className="flex items-center gap-4">
                      <div className="w-14 h-14 bg-white/20 rounded-xl flex items-center justify-center">
                        <CreditCard size={28} />
                      </div>
                      <div className="text-left">
                        <p className="font-bold text-lg">Carte bancaire</p>
                        <p className="text-sm text-white/80">Visa, Mastercard</p>
                      </div>
                    </div>
                    <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center group-hover:scale-110 transition-transform">
                      <span className="text-2xl">→</span>
                    </div>
                  </button>

                  {processingPayment && (
                    <div className="bg-orange-50 border border-orange-200 rounded-xl p-4">
                      <div className="flex items-center gap-3">
                        <div className="w-5 h-5 border-2 border-primary border-t-transparent rounded-full animate-spin"></div>
                        <p className="text-sm text-orange-900 font-medium">
                          Traitement du paiement en cours...
                        </p>
                      </div>
                    </div>
                  )}
                </div>

                <div className="mt-6 p-4 bg-gray-50 rounded-xl">
                  <p className="text-xs text-gray-600 text-center">
                    <strong>Paiement 100% sécurisé</strong> par Lengo Pay
                    <br />
                    En confirmant, vous acceptez nos{' '}
                    <a href="/legal/terms" className="text-primary hover:underline">
                      conditions d'utilisation
                    </a>{' '}
                    et notre{' '}
                    <a href="/legal/privacy" className="text-primary hover:underline">
                      politique de confidentialité
                    </a>
                    .
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
