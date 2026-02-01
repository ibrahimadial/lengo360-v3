import { useState, useEffect } from 'react';
import { Check, CreditCard, Info, X, Smartphone, RefreshCw, Clock, CheckCircle, XCircle, AlertTriangle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCurrencyConversion } from '../../hooks/useCurrencyConversion';

export default function SubscriptionManager() {
  const { currency: companyCurrency, loading: currencyLoading } = useCompanyCurrency();
  const { convertPrice, formatPrice, loading: conversionLoading } = useCurrencyConversion();
  const baseCurrency = 'GNF';
  const currency = companyCurrency || 'GNF';
  const [plans, setPlans] = useState<any[]>([]);
  const [currentSubscription, setCurrentSubscription] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [billingCycles, setBillingCycles] = useState<Record<string, 'monthly' | 'yearly'>>({});
  const [selectedPack, setSelectedPack] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentData, setPaymentData] = useState<any>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [showProcessingModal, setShowProcessingModal] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'initiating' | 'pending' | 'completed' | 'failed'>('initiating');
  const [payId, setPayId] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    if (!currencyLoading) {
    }
  }, [currency, companyCurrency, currencyLoading]);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [plansRes, subscriptionRes] = await Promise.all([
        supabase
          .from('network_packs')
          .select('*')
          .eq('is_active', true)
          .order('display_order'),
        supabase
          .from('company_network_packs')
          .select('*, packs:network_packs(*)')
          .eq('company_id', profile.company_id)
          .in('status', ['active', 'cancelled'])
          .gte('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle()
      ]);

      if (plansRes.data) {
        setPlans(plansRes.data);
        const initialCycles: Record<string, 'monthly' | 'yearly'> = {};
        plansRes.data.forEach((plan: any) => {
          initialCycles[plan.id] = 'monthly';
        });
        setBillingCycles(initialCycles);
      }
      if (subscriptionRes.data) setCurrentSubscription(subscriptionRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const toggleBillingCycle = (planId: string) => {
    setBillingCycles(prev => ({
      ...prev,
      [planId]: prev[planId] === 'monthly' ? 'yearly' : 'monthly'
    }));
  };

  const handleSubscribe = async (planId: string, billingCycle: string) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const plan = plans.find(p => p.id === planId);
      if (!plan) return;

      const amount = billingCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;

      if (amount === 0) {
        const expiresAt = new Date();
        if (billingCycle === 'monthly') {
          expiresAt.setMonth(expiresAt.getMonth() + 1);
        } else {
          expiresAt.setFullYear(expiresAt.getFullYear() + 1);
        }

        if (currentSubscription) {
          await supabase
            .from('company_network_packs')
            .update({
              pack_id: planId,
              billing_cycle: billingCycle,
              expires_at: expiresAt.toISOString(),
              updated_at: new Date().toISOString()
            })
            .eq('id', currentSubscription.id);
        } else {
          await supabase
            .from('company_network_packs')
            .insert([{
              company_id: profile.company_id,
              pack_id: planId,
              status: 'active',
              billing_cycle: billingCycle,
              expires_at: expiresAt.toISOString()
            }]);
        }

        await fetchData();
        alert('Pack activé avec succès!');
      } else {
        setPaymentData({
          company_id: profile.company_id,
          pack_id: planId,
          billing_cycle: billingCycle,
          amount,
          pack_name: plan.name
        });
        setShowPaymentModal(true);
      }
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'activation du pack');
    }
  };

  const checkPaymentStatus = async (paymentId: string): Promise<string> => {
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        return 'failed';
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-payment-status`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ pay_id: paymentId }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        const status = result.status?.toLowerCase() || '';
        const paymentStatus = result.payment_status?.toLowerCase() || '';

        if (status === 'completed' || status === 'success' || status === 'paid' ||
            paymentStatus === 'completed' || paymentStatus === 'success' || paymentStatus === 'paid') {
          return 'completed';
        } else if (status === 'failed' || status === 'cancelled' ||
                   paymentStatus === 'failed' || paymentStatus === 'cancelled') {
          return 'failed';
        }
        return 'pending';
      }
      return 'pending';
    } catch (error) {
      return 'pending';
    }
  };

  const startPaymentPolling = (paymentId: string) => {
    let attempts = 0;
    const maxAttempts = 60;

    const pollInterval = setInterval(async () => {
      attempts++;
      const status = await checkPaymentStatus(paymentId);

      if (status === 'completed') {
        clearInterval(pollInterval);
        setPaymentStatus('completed');
        setStatusMessage('Paiement réussi!');
        setTimeout(async () => {
          setShowProcessingModal(false);
          setShowPaymentModal(false);
          setPhoneNumber('');
          setPaymentData(null);
          await fetchData();
        }, 2000);
      } else if (status === 'failed') {
        clearInterval(pollInterval);
        setPaymentStatus('failed');
        setStatusMessage('Le paiement a échoué. Veuillez réessayer.');
      } else if (attempts >= maxAttempts) {
        clearInterval(pollInterval);
        setPaymentStatus('failed');
        setStatusMessage('Délai d\'attente dépassé. Veuillez vérifier votre historique de paiements.');
      }
    }, 3000);
  };

  const processPayment = async () => {
    if (!phoneNumber || phoneNumber.length !== 9 || !paymentData) {
      alert('Veuillez saisir un numéro de téléphone valide (9 chiffres)');
      return;
    }

    const prefix = phoneNumber.substring(0, 3);
    let accountType = 'lp-card-gn';

    if (['620', '621', '622', '623'].includes(prefix)) {
      accountType = 'lp-om-gn';
    } else if (['660', '661', '662', '663', '664'].includes(prefix)) {
      accountType = 'lp-momo-gn';
    }

    setProcessing(true);
    setPaymentStatus('initiating');
    setStatusMessage('Initialisation du paiement...');

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Session expirée. Veuillez vous reconnecter.');
        setProcessing(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/network-pack-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify({
            company_id: paymentData.company_id,
            pack_id: paymentData.pack_id,
            billing_cycle: paymentData.billing_cycle,
            phone_number: phoneNumber,
            account: accountType,
            amount: paymentData.amount,
            currency: currency,
          }),
        }
      );

      const result = await response.json();

      if (response.ok && result.success && result.pay_id) {
        setPayId(result.pay_id);
        setShowPaymentModal(false);
        setShowProcessingModal(true);
        setPaymentStatus('pending');
        setStatusMessage(`Veuillez confirmer le paiement sur votre téléphone ${phoneNumber}`);
        setProcessing(false);
        startPaymentPolling(result.pay_id);
      } else {
        alert(result.error || 'Erreur lors de l\'initiation du paiement');
        setProcessing(false);
      }
    } catch (error: any) {
      alert('Erreur lors du traitement du paiement');
      setProcessing(false);
    }
  };

  const handleCancelSubscription = async () => {
    if (!currentSubscription) return;

    setCancelling(true);
    try {
      const { data, error } = await supabase.rpc('cancel_network_pack', {
        pack_subscription_id: currentSubscription.id
      });

      if (error) throw error;

      if (data?.success) {
        await fetchData();
        setShowCancelModal(false);
        alert(`Abonnement annulé. Vous pouvez continuer à utiliser le pack jusqu'au ${new Date(currentSubscription.expires_at).toLocaleDateString('fr-FR')}`);
      } else {
        alert(data?.error || 'Erreur lors de l\'annulation');
      }
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'annulation');
    } finally {
      setCancelling(false);
    }
  };

  if (loading || currencyLoading || conversionLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="rounded-xl p-8 text-white" style={{ backgroundColor: '#2362B0' }}>
        <h2 className="text-3xl font-bold mb-3">Pack Network</h2>
        <p className="text-white/90 text-lg mb-4">Choisissez le pack adapté à vos besoins de networking et développez votre réseau professionnel</p>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mt-6">
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">💼</div>
            <h3 className="font-semibold mb-1">Opportunités d'Affaires</h3>
            <p className="text-sm text-white/80">Publiez et consultez des opportunités pour développer votre activité</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">🤝</div>
            <h3 className="font-semibold mb-1">Networking</h3>
            <p className="text-sm text-white/80">Connectez-vous et créez des relations avec d'autres entreprises</p>
          </div>
          <div className="bg-white/10 backdrop-blur-sm rounded-lg p-4">
            <div className="text-2xl mb-2">💬</div>
            <h3 className="font-semibold mb-1">Communication</h3>
            <p className="text-sm text-white/80">Messagerie directe et sécurisée avec les membres du réseau</p>
          </div>
        </div>
      </div>

      {currentSubscription && (
        <div className={`border-2 rounded-xl p-6 shadow-md ${
          currentSubscription.status === 'cancelled'
            ? 'bg-gradient-to-r from-orange-50 to-amber-50 border-orange-300'
            : 'bg-gradient-to-r from-green-50 to-emerald-50 border-green-300'
        }`}>
          <div className="flex items-center justify-between">
            <div className="flex-1">
              <div className="flex items-center gap-3 mb-2">
                {currentSubscription.status === 'cancelled' ? (
                  <AlertTriangle className="text-orange-600 bg-white rounded-full p-1" size={24} />
                ) : (
                  <Check className="text-green-600 bg-white rounded-full p-1" size={24} />
                )}
                <h3 className="text-xl font-bold text-gray-900">
                  {currentSubscription.packs?.name}
                </h3>
                {currentSubscription.status === 'cancelled' && (
                  <span className="px-3 py-1 bg-orange-100 text-orange-700 text-xs font-semibold rounded-full">
                    Annulé
                  </span>
                )}
              </div>
              <p className="text-sm text-gray-700 font-medium">
                Facturation {currentSubscription.billing_cycle === 'monthly' ? 'mensuelle' : 'annuelle'}
              </p>
              {currentSubscription.expires_at && (
                <p className={`text-sm mt-1 ${
                  currentSubscription.status === 'cancelled' ? 'text-orange-700 font-semibold' : 'text-gray-600'
                }`}>
                  {currentSubscription.status === 'cancelled' ? 'Actif jusqu\'au' : 'Expire le'}: {new Date(currentSubscription.expires_at).toLocaleDateString('fr-FR')}
                </p>
              )}
              {currentSubscription.status === 'cancelled' && (
                <p className="text-xs text-orange-600 mt-2">
                  Votre abonnement a été annulé. Vous gardez l'accès aux fonctionnalités jusqu'à la date d'expiration.
                </p>
              )}
            </div>
            <div className="flex flex-col items-end gap-2">
              <CreditCard className="text-lengo-orange" size={40} />
              {currentSubscription.status === 'active' && (
                <button
                  onClick={() => setShowCancelModal(true)}
                  className="text-xs text-red-600 hover:text-red-700 hover:underline font-medium"
                >
                  Annuler l'abonnement
                </button>
              )}
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {plans.map((plan) => {
          const isCurrentPlan = currentSubscription?.pack_id === plan.id;
          const features = typeof plan.features === 'string' ? JSON.parse(plan.features) : plan.features;

          const selectedCycle = billingCycles[plan.id] || 'monthly';
          const priceInGNF = selectedCycle === 'monthly' ? plan.price_monthly : plan.price_yearly;
          const convertedPrice = convertPrice(priceInGNF, baseCurrency, currency);
          const priceLabel = selectedCycle === 'monthly' ? '/mois' : '/an';

          return (
            <div
              key={plan.id}
              className={`bg-white rounded-xl border-2 p-5 transition-all duration-200 ${
                isCurrentPlan ? 'border-[#2362B0] shadow-lg ring-2 ring-[#2362B0]/20' : 'border-gray-200 hover:shadow-md hover:border-[#2362B0]/50'
              }`}
            >
              {isCurrentPlan && (
                <span className="inline-block px-2.5 py-0.5 text-white text-xs font-semibold rounded-full mb-3" style={{ backgroundColor: '#2362B0' }}>
                  ✓ Pack actuel
                </span>
              )}

              <div className="mb-2 flex items-start justify-between gap-2">
                <h3 className="text-xl font-bold text-gray-900">{plan.name}</h3>
                <button
                  onClick={() => {
                    setSelectedPack(plan);
                    setShowModal(true);
                  }}
                  className="p-1 text-gray-400 hover:text-[#2362B0] hover:bg-blue-50 rounded-lg transition-colors flex-shrink-0"
                  title="Voir les détails"
                >
                  <Info size={16} />
                </button>
              </div>
              <p className="text-xs text-gray-600 mb-3 line-clamp-2">{plan.description}</p>

              {plan.price_monthly > 0 && !isCurrentPlan && (
                <div className="flex items-center justify-center gap-2 mb-3">
                  <span className={`text-xs font-medium ${selectedCycle === 'monthly' ? 'text-[#2362B0]' : 'text-gray-500'}`}>
                    Mois
                  </span>
                  <button
                    onClick={() => toggleBillingCycle(plan.id)}
                    className="relative inline-flex h-6 w-11 items-center rounded-full transition-colors focus:outline-none focus:ring-2 focus:ring-[#2362B0] focus:ring-offset-2"
                    style={{ backgroundColor: '#2362B0' }}
                  >
                    <span
                      className={`inline-block h-4 w-4 transform rounded-full bg-white transition-transform ${
                        selectedCycle === 'yearly' ? 'translate-x-6' : 'translate-x-1'
                      }`}
                    />
                  </button>
                  <span className={`text-xs font-medium ${selectedCycle === 'yearly' ? 'text-[#2362B0]' : 'text-gray-500'}`}>
                    An
                  </span>
                </div>
              )}

              <div className="mb-4 bg-gray-50 rounded-lg p-3">
                <div className="flex items-baseline gap-1">
                  <span className="text-2xl font-bold" style={{ color: '#2362B0' }}>
                    {formatPrice(convertedPrice, currency)}
                  </span>
                  <span className="text-sm text-gray-600 font-medium">{priceLabel}</span>
                </div>
                {plan.price_monthly > 0 && selectedCycle === 'yearly' && (
                  <div className="text-xs text-green-600 font-medium mt-1">
                    Économisez {((plan.price_monthly * 12 - plan.price_yearly) / (plan.price_monthly * 12) * 100).toFixed(0)}%
                  </div>
                )}
                {currency !== baseCurrency && (
                  <div className="text-xs text-gray-500 mt-1">
                    Prix converti depuis {baseCurrency}
                  </div>
                )}
              </div>

              <div className="space-y-2 mb-4">
                {features && features.slice(0, 3).map((feature: string, index: number) => (
                  <div key={index} className="flex items-start gap-2">
                    <Check className="text-green-600 mt-0.5 flex-shrink-0 bg-green-50 rounded-full p-0.5" size={14} />
                    <span className="text-xs text-gray-700 leading-snug">{feature}</span>
                  </div>
                ))}
                {features && features.length > 3 && (
                  <button
                    onClick={() => {
                      setSelectedPack(plan);
                      setShowModal(true);
                    }}
                    className="text-xs text-[#2362B0] hover:underline font-medium"
                  >
                    + {features.length - 3} autres fonctionnalités
                  </button>
                )}
              </div>

              {!isCurrentPlan && (
                <button
                  onClick={() => handleSubscribe(plan.id, selectedCycle)}
                  className="w-full px-4 py-2.5 text-white rounded-lg text-sm font-semibold transition-colors shadow-sm hover:shadow-md hover:opacity-90"
                  style={{ backgroundColor: '#2362B0' }}
                >
                  {plan.price_monthly === 0 ? 'Activer gratuitement' : 'Activer'}
                </button>
              )}
            </div>
          );
        })}
      </div>

      {showModal && selectedPack && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-hidden shadow-2xl">
            <div className="sticky top-0 bg-gradient-to-r from-[#2362B0] to-[#1e52a0] text-white p-6 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold mb-1">{selectedPack.name}</h2>
                <p className="text-white/90 text-sm">{selectedPack.slug}</p>
              </div>
              <button
                onClick={() => {
                  setShowModal(false);
                  setSelectedPack(null);
                }}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 overflow-y-auto max-h-[calc(90vh-120px)]">
              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-2">Description</h3>
                <p className="text-gray-700 leading-relaxed">{selectedPack.description}</p>
              </div>

              <div className="mb-6">
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">Tarifs</h3>
                <div className="grid grid-cols-2 gap-4">
                  <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                    <div className="text-xs text-gray-600 mb-1">Mensuel</div>
                    <div className="text-2xl font-bold text-[#2362B0]">
                      {formatPrice(convertPrice(selectedPack.price_monthly, baseCurrency, currency), currency)}
                    </div>
                    <div className="text-sm text-gray-600">/mois</div>
                  </div>
                  <div className="bg-green-50 rounded-lg p-4 border border-green-100">
                    <div className="text-xs text-gray-600 mb-1">Annuel</div>
                    <div className="text-2xl font-bold text-green-600">
                      {formatPrice(convertPrice(selectedPack.price_yearly, baseCurrency, currency), currency)}
                    </div>
                    <div className="text-sm text-gray-600">/an</div>
                    {selectedPack.price_monthly > 0 && (
                      <div className="text-xs text-green-600 font-medium mt-1">
                        Économie {((selectedPack.price_monthly * 12 - selectedPack.price_yearly) / (selectedPack.price_monthly * 12) * 100).toFixed(0)}%
                      </div>
                    )}
                  </div>
                </div>
                {currency !== baseCurrency && (
                  <div className="text-xs text-gray-500 text-center mt-3">
                    Prix convertis depuis {baseCurrency}
                  </div>
                )}
              </div>

              <div>
                <h3 className="text-sm font-semibold text-gray-500 uppercase mb-3">
                  Fonctionnalités incluses ({(() => {
                    const features = typeof selectedPack.features === 'string'
                      ? JSON.parse(selectedPack.features)
                      : selectedPack.features;
                    return features?.length || 0;
                  })()})
                </h3>
                <div className="space-y-2">
                  {(() => {
                    const features = typeof selectedPack.features === 'string'
                      ? JSON.parse(selectedPack.features)
                      : selectedPack.features;
                    return features && features.map((feature: string, index: number) => (
                      <div key={index} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <Check className="text-green-600 mt-0.5 flex-shrink-0 bg-white rounded-full p-1" size={18} />
                        <span className="text-sm text-gray-700">{feature}</span>
                      </div>
                    ));
                  })()}
                </div>
              </div>

              {currentSubscription?.pack_id !== selectedPack.id && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <button
                    onClick={() => {
                      setShowModal(false);
                      handleSubscribe(selectedPack.id, billingCycles[selectedPack.id] || 'monthly');
                    }}
                    className="w-full px-6 py-3 text-white rounded-lg font-semibold transition-all shadow-md hover:shadow-lg hover:opacity-90"
                    style={{ backgroundColor: '#2362B0' }}
                  >
                    {selectedPack.price_monthly === 0 ? 'Activer gratuitement' : 'Activer ce pack'}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {showPaymentModal && paymentData && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl">
            <div className="bg-gradient-to-r from-[#2362B0] to-[#1e52a0] text-white p-6 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <Smartphone size={24} />
                <div>
                  <h2 className="text-xl font-bold">Paiement Mobile</h2>
                  <p className="text-sm text-white/90">{paymentData.pack_name}</p>
                </div>
              </div>
              <button
                onClick={() => {
                  setShowPaymentModal(false);
                  setPhoneNumber('');
                  setPaymentData(null);
                }}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                disabled={processing}
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-6">
              <div className="bg-blue-50 rounded-lg p-4 border border-blue-100">
                <div className="text-sm text-gray-600 mb-1">Montant à payer</div>
                <div className="text-3xl font-bold text-[#2362B0]">
                  {paymentData.amount.toLocaleString('fr-FR')} {currency}
                </div>
                <div className="text-xs text-gray-500 mt-1">
                  Facturation {paymentData.billing_cycle === 'monthly' ? 'mensuelle' : 'annuelle'}
                </div>
              </div>

              <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                <div className="flex flex-wrap items-center gap-3">
                  <div className="text-sm font-medium text-gray-700">Méthodes de paiement</div>
                  <span className="px-3 py-1 bg-white border border-orange-300 text-orange-700 rounded-full text-xs font-medium">
                    Orange Money
                  </span>
                  <span className="px-3 py-1 bg-white border border-yellow-300 text-yellow-700 rounded-full text-xs font-medium">
                    MTN Mobile Money
                  </span>
                  <span className="px-3 py-1 bg-white border border-blue-300 text-blue-700 rounded-full text-xs font-medium">
                    Carte bancaire
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro de téléphone
                </label>
                <input
                  type="tel"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').substring(0, 9))}
                  placeholder="620124578"
                  className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-[#2362B0] focus:border-transparent"
                  disabled={processing}
                  maxLength={9}
                />
                <p className="text-xs text-gray-500 mt-1">
                  Saisissez votre numéro (9 chiffres, ex: 620124578)
                </p>
              </div>

              <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
                <p className="text-sm text-yellow-800">
                  <strong>Important:</strong> Vous recevrez une notification sur votre téléphone pour confirmer le paiement.
                </p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPhoneNumber('');
                    setPaymentData(null);
                  }}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                  disabled={processing}
                >
                  Annuler
                </button>
                <button
                  onClick={processPayment}
                  className="flex-1 px-4 py-3 text-white rounded-lg font-semibold transition-all shadow-md hover:shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
                  style={{ backgroundColor: '#2362B0' }}
                  disabled={processing}
                >
                  {processing ? 'Traitement...' : 'Payer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showProcessingModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-8">
              <div className="text-center mb-6">
                {paymentStatus === 'initiating' && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-blue-100 flex items-center justify-center">
                    <RefreshCw className="w-10 h-10 text-blue-600 animate-spin" />
                  </div>
                )}
                {paymentStatus === 'pending' && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Clock className="w-10 h-10 text-yellow-600 animate-pulse" />
                  </div>
                )}
                {paymentStatus === 'completed' && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-green-100 flex items-center justify-center">
                    <CheckCircle className="w-10 h-10 text-green-600" />
                  </div>
                )}
                {paymentStatus === 'failed' && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-red-100 flex items-center justify-center">
                    <XCircle className="w-10 h-10 text-red-600" />
                  </div>
                )}

                <h3 className="text-xl font-bold text-gray-900 mb-2">
                  {paymentStatus === 'initiating' && 'Initialisation...'}
                  {paymentStatus === 'pending' && 'En attente de confirmation'}
                  {paymentStatus === 'completed' && 'Paiement réussi!'}
                  {paymentStatus === 'failed' && 'Paiement échoué'}
                </h3>

                <p className="text-gray-600 mb-4">
                  {statusMessage}
                </p>

                {paymentStatus === 'pending' && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-sm text-blue-800">
                    <p className="font-medium mb-1">Vérification en cours...</p>
                    <p className="text-xs">Cette fenêtre se fermera automatiquement une fois le paiement confirmé</p>
                  </div>
                )}

                {paymentStatus === 'failed' && (
                  <button
                    onClick={() => {
                      setShowProcessingModal(false);
                      setShowPaymentModal(true);
                      setPaymentStatus('initiating');
                    }}
                    className="mt-4 px-6 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors"
                  >
                    Réessayer
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {showCancelModal && currentSubscription && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl max-w-md w-full shadow-2xl">
            <div className="bg-gradient-to-r from-orange-500 to-red-500 text-white p-6 flex items-center justify-between rounded-t-2xl">
              <div className="flex items-center gap-3">
                <AlertTriangle size={24} />
                <h2 className="text-xl font-bold">Annuler l'abonnement</h2>
              </div>
              <button
                onClick={() => setShowCancelModal(false)}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                disabled={cancelling}
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <h3 className="font-semibold text-gray-900 mb-2">
                  {currentSubscription.packs?.name}
                </h3>
                <p className="text-sm text-gray-700">
                  Facturation {currentSubscription.billing_cycle === 'monthly' ? 'mensuelle' : 'annuelle'}
                </p>
                <p className="text-sm text-gray-600 mt-1">
                  Expire le: {new Date(currentSubscription.expires_at).toLocaleDateString('fr-FR')}
                </p>
              </div>

              <div className="space-y-3">
                <p className="text-sm text-gray-700">
                  En annulant votre abonnement:
                </p>
                <ul className="space-y-2 text-sm text-gray-600">
                  <li className="flex items-start gap-2">
                    <Check className="text-green-600 mt-0.5 flex-shrink-0" size={16} />
                    <span>Vous gardez l'accès à toutes les fonctionnalités jusqu'au <strong>{new Date(currentSubscription.expires_at).toLocaleDateString('fr-FR')}</strong></span>
                  </li>
                  <li className="flex items-start gap-2">
                    <X className="text-red-600 mt-0.5 flex-shrink-0" size={16} />
                    <span>Votre abonnement ne sera pas renouvelé automatiquement</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <X className="text-red-600 mt-0.5 flex-shrink-0" size={16} />
                    <span>Après expiration, vous perdrez l'accès aux fonctionnalités du pack</span>
                  </li>
                </ul>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <p className="text-xs text-blue-800">
                  <strong>Note:</strong> Vous pourrez réactiver un pack à tout moment en souscrivant à nouveau.
                </p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 px-4 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
                  disabled={cancelling}
                >
                  Garder mon abonnement
                </button>
                <button
                  onClick={handleCancelSubscription}
                  className="flex-1 px-4 py-3 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                  disabled={cancelling}
                >
                  {cancelling ? 'Annulation...' : 'Confirmer l\'annulation'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
