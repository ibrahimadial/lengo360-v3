import { useState, useEffect } from 'react';
import { ShoppingCart, CreditCard, Smartphone, CheckCircle2, ArrowLeft, Package, Calendar, Users, HardDrive } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';
import { useCurrencyConversion } from '../hooks/useCurrencyConversion';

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

export default function Cart() {
  const { currency, country } = useCompanyCurrency();
  const { convertPrice, formatPrice: currencyFormatPrice } = useCurrencyConversion();
  const baseCurrency = 'GNF';
  const { user } = useAuth();
  const [plan, setPlan] = useState<SubscriptionPlan | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [companyName, setCompanyName] = useState<string>('');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [showPhoneInput, setShowPhoneInput] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<'mobile' | 'card' | null>(null);
  const [waitingForPayment, setWaitingForPayment] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [isTrial, setIsTrial] = useState(false);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planId = params.get('plan');
    const company = params.get('company');
    const cycleParam = params.get('cycle');
    const trial = params.get('trial');

    if (trial === 'true') {
      setIsTrial(true);
    }

    if (cycleParam) {
      if (cycleParam === 'm' || cycleParam === 'monthly') {
        setBillingCycle('monthly');
      } else if (cycleParam === 'y' || cycleParam === 'yearly') {
        setBillingCycle('yearly');
      }
    }

    if (company) {
      setCompanyId(company);
      loadCompanyInfo(company);
    }

    if (planId) {
      loadPlan(planId);

      // Listen for real-time changes to the subscription plan
      const channel = supabase
        .channel('subscription_plan_changes_cart')
        .on(
          'postgres_changes',
          {
            event: '*',
            schema: 'public',
            table: 'subscription_plans',
            filter: `id=eq.${planId}`
          },
          () => {
            loadPlan(planId);
          }
        )
        .subscribe();

      return () => {
        supabase.removeChannel(channel);
      };
    } else {
      setError('Aucun plan sélectionné');
      setLoading(false);
    }
  }, []);

  const loadCompanyInfo = async (id: string) => {
    try {
      const { data, error } = await supabase
        .from('companies')
        .select('name')
        .eq('id', id)
        .single();

      if (error) throw error;
      if (data) {
        setCompanyName(data.name);
      }
    } catch (err) {
    }
  };

  const loadPlan = async (planId: string) => {
    try {
      const { data, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('id', planId)
        .maybeSingle();

      if (error) throw error;

      if (!data) {
        throw new Error('Plan non trouvé');
      }

      const convertedPlan = {
        ...data,
        price_monthly: typeof data.price_monthly === 'string' ? parseFloat(data.price_monthly) : data.price_monthly,
        price_yearly: typeof data.price_yearly === 'string' ? parseFloat(data.price_yearly) : data.price_yearly,
        max_users: typeof data.max_users === 'string' ? parseInt(data.max_users) : data.max_users,
        max_projects: typeof data.max_projects === 'string' ? parseInt(data.max_projects) : data.max_projects,
        max_storage_gb: typeof data.max_storage_gb === 'string' ? parseInt(data.max_storage_gb) : data.max_storage_gb
      };

      setPlan(convertedPlan);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement du plan');
    } finally {
      setLoading(false);
    }
  };

  const formatPrice = (price: number) => {
    return price.toLocaleString('fr-GN', { maximumFractionDigits: 0 });
  };

  const calculateTotal = () => {
    if (!plan) return 0;
    const priceInGNF = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
    return convertPrice(priceInGNF, baseCurrency, currency);
  };

  const calculateSavings = () => {
    if (!plan) return 0;
    const monthlyTotal = convertPrice(plan.price_monthly * 12, baseCurrency, currency);
    const yearlyTotal = convertPrice(plan.price_yearly, baseCurrency, currency);
    return monthlyTotal - yearlyTotal;
  };

  const handlePayment = async (paymentMethod: 'mobile' | 'card') => {
    if (!plan || !companyId) {
      setError('Informations manquantes');
      return;
    }

    setProcessing(true);
    setError('');

    try {
      const amount = calculateTotal();

      const { data: settingsData } = await supabase
        .from('lengo_pay_settings')
        .select('*')
        .maybeSingle();

      if (!settingsData || !settingsData.enabled || !settingsData.license_key) {
        throw new Error('Lengo Pay n\'est pas configuré. Veuillez contacter l\'administrateur.');
      }

      if (paymentMethod === 'mobile' && !phoneNumber) {
        throw new Error('Veuillez entrer votre numéro de téléphone');
      }

      const channel = paymentMethod === 'card' ? 'card' : 'mobile';

      const paymentPayload: any = {
        company_id: companyId,
        plan_id: plan.id,
        billing_cycle: billingCycle,
        channel: channel
      };

      if (channel === 'mobile' && phoneNumber) {
        paymentPayload.phone_number = phoneNumber;
      }


      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscription-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify(paymentPayload)
        }
      );

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.error || 'Erreur lors de l\'initiation du paiement');
      }

      const result = await response.json();

      if (result.success && result.pay_id) {
        setPayId(result.pay_id);

        if (result.pay_url && paymentMethod === 'card') {
          window.location.href = result.pay_url;
        } else {
          setWaitingForPayment(true);
          setProcessing(false);
          startPaymentStatusPolling(result.pay_id, amount, result.subscription_id);
        }
      } else {
        throw new Error(result.error || 'Erreur lors de l\'initiation du paiement');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors du paiement');
      setProcessing(false);
    }
  };

  const startPaymentStatusPolling = async (pay_id: string, amount: number, subscription_id: string) => {
    let attempts = 0;
    const maxAttempts = 60; // Poll for 5 minutes (every 5 seconds)

    const pollInterval = setInterval(async () => {
      attempts++;

      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-payment-status?pay_id=${pay_id}`,
          {
            method: 'GET',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
              'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
            },
          }
        );

        if (!response.ok) {
          return;
        }

        const statusData = await response.json();

        // Check if payment is completed
        if (statusData.status === 'SUCCESS' || statusData.payment_status === 'completed') {
          clearInterval(pollInterval);
          setPaymentStatus('success');

          // Redirect to success page after a short delay
          setTimeout(() => {
            const successUrl = `/payment-success?pay_id=${pay_id}&amount=${amount}&type=subscription&reference=${subscription_id}`;
            window.location.href = successUrl;
          }, 1500);
        }
        // Check if payment failed
        else if (statusData.status === 'FAILED' || statusData.payment_status === 'failed') {
          clearInterval(pollInterval);
          setPaymentStatus('failed');
          setError('Le paiement a échoué. Veuillez réessayer.');
          setWaitingForPayment(false);
        }
        // Stop polling after max attempts
        else if (attempts >= maxAttempts) {
          clearInterval(pollInterval);
          setError('Le délai d\'attente du paiement est expiré. Veuillez vérifier votre statut d\'abonnement ou réessayer.');
          setWaitingForPayment(false);
        }
      } catch (err: any) {
      }
    }, 5000); // Poll every 5 seconds
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  // Waiting for payment confirmation
  if (waitingForPayment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-purple-50 flex items-center justify-center p-4">
        <div className="max-w-2xl w-full bg-white rounded-2xl shadow-2xl overflow-hidden">
          <div className="bg-gradient-to-r from-blue-500 to-purple-600 p-8">
            <div className="text-center">
              <div className="inline-flex items-center justify-center w-20 h-20 bg-white rounded-full mb-4">
                {paymentStatus === 'success' ? (
                  <CheckCircle2 className="text-green-500" size={48} />
                ) : (
                  <Smartphone className="text-blue-500 animate-pulse" size={48} />
                )}
              </div>
              <h1 className="text-3xl font-bold text-white mb-2">
                {paymentStatus === 'success' ? 'Paiement Confirmé !' : 'En attente de confirmation...'}
              </h1>
              <p className="text-blue-100 text-lg">
                {paymentStatus === 'success'
                  ? 'Votre paiement a été traité avec succès'
                  : 'Veuillez confirmer le paiement sur votre téléphone'}
              </p>
            </div>
          </div>

          <div className="p-8">
            <div className="space-y-6">
              {paymentStatus === 'pending' && (
                <>
                  <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-6">
                    <div className="flex items-start space-x-4">
                      <Smartphone className="text-blue-600 flex-shrink-0 mt-1" size={24} />
                      <div>
                        <h3 className="text-lg font-semibold text-gray-900 mb-2">
                          Instructions de paiement
                        </h3>
                        <ol className="space-y-2 text-gray-700">
                          <li className="flex items-start">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold mr-3 flex-shrink-0">1</span>
                            <span>Vérifiez votre téléphone mobile</span>
                          </li>
                          <li className="flex items-start">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold mr-3 flex-shrink-0">2</span>
                            <span>Vous recevrez une notification {phoneNumber.startsWith('622') || phoneNumber.startsWith('628') ? 'Orange Money' : 'MTN Mobile Money'}</span>
                          </li>
                          <li className="flex items-start">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold mr-3 flex-shrink-0">3</span>
                            <span>Entrez votre code PIN pour confirmer le paiement</span>
                          </li>
                          <li className="flex items-start">
                            <span className="inline-flex items-center justify-center w-6 h-6 bg-blue-600 text-white rounded-full text-sm font-bold mr-3 flex-shrink-0">4</span>
                            <span>Attendez la confirmation automatique</span>
                          </li>
                        </ol>
                      </div>
                    </div>
                  </div>

                  <div className="bg-gray-50 rounded-xl p-6">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-lg font-semibold text-gray-900">Détails du paiement</h3>
                      <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 bg-orange-500 rounded-full animate-pulse"></div>
                        <span className="text-sm text-gray-600">En cours...</span>
                      </div>
                    </div>
                    <div className="space-y-3">
                      <div className="flex justify-between">
                        <span className="text-gray-600">Plan</span>
                        <span className="font-medium text-gray-900">{plan?.name}</span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Cycle de facturation</span>
                        <span className="font-medium text-gray-900">
                          {billingCycle === 'monthly' ? 'Mensuel' : 'Annuel'}
                        </span>
                      </div>
                      <div className="flex justify-between">
                        <span className="text-gray-600">Montant</span>
                        <span className="text-xl font-bold text-blue-600">
                          {formatPrice(calculateTotal())} {currency}
                        </span>
                      </div>
                      {payId && (
                        <div className="flex justify-between pt-3 border-t border-gray-200">
                          <span className="text-gray-600">ID Transaction</span>
                          <span className="font-mono text-sm text-gray-900">{payId}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center justify-center space-x-2 text-gray-500">
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '0ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }}></div>
                    <div className="w-2 h-2 bg-gray-400 rounded-full animate-bounce" style={{ animationDelay: '300ms' }}></div>
                  </div>

                  <p className="text-center text-sm text-gray-500">
                    Cette page se mettra à jour automatiquement une fois le paiement confirmé
                  </p>
                </>
              )}

              {paymentStatus === 'success' && (
                <div className="text-center">
                  <div className="w-16 h-16 border-4 border-green-500 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Redirection en cours...</p>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (error && !plan) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <ShoppingCart className="text-red-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Erreur</h2>
          <p className="text-gray-600 mb-6">{error}</p>
          <a
            href={user ? "/dashboard" : "/"}
            className="inline-flex items-center space-x-2 text-primary hover:text-primary/80 transition-colors"
          >
            <ArrowLeft size={20} />
            <span>{user ? "Retour au tableau de bord" : "Retour à l'accueil"}</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-orange-50 via-white to-gray-50">
      <div className="max-w-6xl mx-auto px-4 py-12">
        <div className="mb-8">
          <a
            href={user ? "/dashboard" : "/"}
            className="inline-flex items-center space-x-2 text-gray-600 hover:text-gray-900 transition-colors mb-4"
          >
            <ArrowLeft size={20} />
            <span>{user ? "Retour au tableau de bord" : "Retour à l'accueil"}</span>
          </a>
          <h1 className="text-4xl font-bold text-gray-900 mb-2">
            {isTrial ? 'Confirmation de votre essai gratuit' : 'Votre panier'}
          </h1>
          <p className="text-gray-600">
            {isTrial
              ? 'Votre essai gratuit est prêt ! Profitez de toutes les fonctionnalités sans engagement.'
              : 'Finalisez votre abonnement et commencez à utiliser Lengo 360'
            }
          </p>
        </div>

        <div className="grid lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-6">
            {/* Plan sélectionné */}
            <div className="bg-white rounded-2xl shadow-lg p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">{plan?.name}</h2>
                  <p className="text-gray-600">{plan?.description}</p>
                </div>
                <Package className="text-primary" size={32} />
              </div>

              {/* Cycle de facturation */}
              {!isTrial && (
                <div className="mb-6">
                  <label className="block text-sm font-semibold text-gray-900 mb-3">
                    Cycle de facturation
                  </label>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => setBillingCycle('monthly')}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        billingCycle === 'monthly'
                          ? 'border-primary bg-primary/5'
                          : 'border-gray-200 hover:border-gray-300'
                      }`}
                    >
                      <div className="flex items-center justify-between mb-2">
                        <span className="font-semibold text-gray-900">Mensuel</span>
                        {billingCycle === 'monthly' && (
                          <CheckCircle2 className="text-primary" size={20} />
                        )}
                      </div>
                      <p className="text-2xl font-bold text-gray-900">
                        {formatPrice(convertPrice(plan?.price_monthly || 0, baseCurrency, currency))} {currency}
                    </p>
                    <p className="text-sm text-gray-600">par mois</p>
                    {currency !== baseCurrency && (
                      <p className="text-xs text-gray-400 mt-1">Converti depuis {baseCurrency}</p>
                    )}
                  </button>

                  <button
                    onClick={() => setBillingCycle('yearly')}
                    className={`p-4 rounded-xl border-2 transition-all relative ${
                      billingCycle === 'yearly'
                        ? 'border-primary bg-primary/5'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    {calculateSavings() > 0 && (
                      <div className="absolute -top-3 -right-3 bg-green-500 text-white text-xs font-bold px-3 py-1 rounded-full">
                        Économisez {formatPrice(calculateSavings())} {currency}
                      </div>
                    )}
                    <div className="flex items-center justify-between mb-2">
                      <span className="font-semibold text-gray-900">Annuel</span>
                      {billingCycle === 'yearly' && (
                        <CheckCircle2 className="text-primary" size={20} />
                      )}
                    </div>
                    <p className="text-2xl font-bold text-gray-900">
                      {formatPrice(convertPrice(plan?.price_yearly || 0, baseCurrency, currency))} {currency}
                    </p>
                    <p className="text-sm text-gray-600">par an</p>
                    {currency !== baseCurrency && (
                      <p className="text-xs text-gray-400 mt-1">Converti depuis {baseCurrency}</p>
                    )}
                  </button>
                </div>
              </div>
              )}

              {/* Caractéristiques */}
              <div>
                <h3 className="font-semibold text-gray-900 mb-4">Ce qui est inclus :</h3>
                <div className="grid sm:grid-cols-2 gap-4 mb-6">
                  <div className="flex items-center space-x-3 text-gray-700">
                    <Users className="text-primary" size={20} />
                    <span>{plan?.max_users} utilisateurs</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <Package className="text-primary" size={20} />
                    <span>{plan?.max_projects} projets</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <HardDrive className="text-primary" size={20} />
                    <span>{plan?.max_storage_gb} GB stockage</span>
                  </div>
                  <div className="flex items-center space-x-3 text-gray-700">
                    <Calendar className="text-primary" size={20} />
                    <span>Facturation {billingCycle === 'monthly' ? 'mensuelle' : 'annuelle'}</span>
                  </div>
                </div>

                <div className="space-y-2">
                  {plan?.features?.map((feature, index) => (
                    <div key={index} className="flex items-start space-x-3">
                      <CheckCircle2 className="text-green-500 flex-shrink-0 mt-0.5" size={18} />
                      <span className="text-gray-700 text-sm">{feature}</span>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            {/* Informations de l'entreprise */}
            {companyName && (
              <div className="bg-white rounded-2xl shadow-lg p-6">
                <h3 className="font-semibold text-gray-900 mb-4">Informations de facturation</h3>
                <div className="flex items-center space-x-3 text-gray-700">
                  <div className="w-10 h-10 bg-primary/10 rounded-lg flex items-center justify-center">
                    <Package className="text-primary" size={20} />
                  </div>
                  <div>
                    <p className="font-medium text-gray-900">{companyName}</p>
                    <p className="text-sm text-gray-600">Entreprise</p>
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Résumé et paiement */}
          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl p-6 sticky top-6">
              <h3 className="text-xl font-bold text-gray-900 mb-6">Résumé</h3>

              <div className="space-y-3 mb-6 pb-6 border-b border-gray-200">
                <div className="flex justify-between text-gray-700">
                  <span>Plan {plan?.name}</span>
                  {isTrial ? (
                    <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full text-xs font-bold">
                      ESSAI GRATUIT
                    </span>
                  ) : (
                    <span className="font-medium">{formatPrice(calculateTotal())} {currency}</span>
                  )}
                </div>
                <div className="flex justify-between text-gray-700">
                  <span>Période</span>
                  <span className="font-medium">
                    {isTrial ? `${plan?.trial_days || 0} ${plan?.trial_days === 1 ? 'jour' : 'jours'} d'essai gratuit` : (billingCycle === 'monthly' ? 'Mensuel' : 'Annuel')}
                  </span>
                </div>
                {!isTrial && billingCycle === 'yearly' && calculateSavings() > 0 && (
                  <div className="flex justify-between text-green-600 font-medium">
                    <span>Économie</span>
                    <span>-{formatPrice(calculateSavings())} {currency}</span>
                  </div>
                )}
              </div>

              <div className="flex justify-between items-center mb-6 pb-6 border-b border-gray-200">
                <span className="text-lg font-bold text-gray-900">Total</span>
                {isTrial ? (
                  <div className="text-right">
                    <span className="text-2xl font-bold text-green-600">Gratuit</span>
                    <p className="text-xs text-gray-500 mt-1">Période d'essai</p>
                  </div>
                ) : (
                  <span className="text-2xl font-bold text-primary">{formatPrice(calculateTotal())} {currency}</span>
                )}
              </div>

              {error && (
                <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                  <p className="text-sm text-red-600">{error}</p>
                </div>
              )}

              {isTrial ? (
                <div className="space-y-4">
                  <div className="bg-green-50 border border-green-200 rounded-xl p-4 mb-4">
                    <div className="flex items-start gap-3">
                      <CheckCircle2 className="text-green-600 flex-shrink-0 mt-0.5" size={24} />
                      <div>
                        <h4 className="font-bold text-green-900 mb-1">Essai gratuit activé !</h4>
                        <p className="text-sm text-green-700">
                          Votre période d'essai gratuit a été activée avec succès. Profitez de toutes les fonctionnalités pendant {plan?.trial_days || 0} {plan?.trial_days === 1 ? 'jour' : 'jours'} sans engagement.
                        </p>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => window.location.href = '/dashboard'}
                    className="w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-semibold transition-colors flex items-center justify-center space-x-2"
                  >
                    <CheckCircle2 size={20} />
                    <span>Accéder à votre tableau de bord</span>
                  </button>

                  <p className="text-xs text-gray-600 text-center">
                    Aucun paiement requis pendant la période d'essai. Vous serez notifié avant la fin de votre essai.
                  </p>
                </div>
              ) : (
                <>
                  {showPhoneInput && selectedPaymentMethod === 'mobile' && (
                    <div className="mb-4">
                      <label htmlFor="phone" className="block text-sm font-semibold text-gray-900 mb-2">
                        Numéro de téléphone Mobile Money
                      </label>
                      <input
                        type="tel"
                        id="phone"
                        value={phoneNumber}
                        onChange={(e) => setPhoneNumber(e.target.value)}
                        placeholder="Ex: 622123456"
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-primary focus:border-transparent"
                        required
                      />
                      <p className="text-xs text-gray-600 mt-1">Format: 622XXXXXX ou 628XXXXXX</p>
                    </div>
                  )}

                  <div className="space-y-3">
                    {country !== 'Maroc' && country !== 'Morocco' && (
                      <button
                        onClick={() => {
                          if (!showPhoneInput) {
                            setShowPhoneInput(true);
                            setSelectedPaymentMethod('mobile');
                          } else {
                            handlePayment('mobile');
                          }
                        }}
                        disabled={processing}
                        className="w-full bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-semibold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {processing && selectedPaymentMethod === 'mobile' ? (
                          <>
                            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                            <span>Traitement...</span>
                          </>
                        ) : (
                          <>
                            <Smartphone size={20} />
                            <span>{showPhoneInput && selectedPaymentMethod === 'mobile' ? 'Confirmer le paiement' : 'Payer par Mobile Money'}</span>
                          </>
                        )}
                      </button>
                    )}

                    <button
                      onClick={() => {
                        setShowPhoneInput(false);
                        setSelectedPaymentMethod('card');
                        handlePayment('card');
                      }}
                      disabled={processing}
                      className="w-full bg-gray-800 hover:bg-gray-900 text-white py-4 rounded-xl font-semibold transition-colors flex items-center justify-center space-x-2 disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                      {processing && selectedPaymentMethod === 'card' ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          <span>Traitement...</span>
                        </>
                      ) : (
                        <>
                          <CreditCard size={20} />
                          <span>Payer par Carte Bancaire</span>
                        </>
                      )}
                    </button>
                  </div>

                  <p className="text-xs text-gray-500 text-center mt-4">
                    Paiement sécurisé via Lengo Pay. Vos informations sont protégées.
                  </p>
                </>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
