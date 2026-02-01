import { useState, useEffect } from 'react';
import { ArrowLeft, Coins, ShoppingCart, TrendingUp, History, Loader, CheckCircle, XCircle, Clock, AlertCircle, CreditCard, Smartphone } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCurrencyConversion } from '../../hooks/useCurrencyConversion';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface AITokensManagerProps {
  onBack: () => void;
}

interface TokenPack {
  id: string;
  name: string;
  tokens_amount: number;
  price: number;
  currency: string;
  description: string;
}

interface Purchase {
  id: string;
  tokens_amount: number;
  price_paid: number;
  currency: string;
  status: string;
  created_at: string;
  pack_id: string;
  ai_token_packs?: {
    name: string;
  };
}

interface TokenBalance {
  tokens_balance: number;
  total_purchased: number;
  total_used: number;
}

export default function AITokensManager({ onBack }: AITokensManagerProps) {
  const [activeTab, setActiveTab] = useState<'buy' | 'history' | 'stats'>('buy');
  const [tokenPacks, setTokenPacks] = useState<TokenPack[]>([]);
  const [purchases, setPurchases] = useState<Purchase[]>([]);
  const [tokenBalance, setTokenBalance] = useState<TokenBalance | null>(null);
  const [loading, setLoading] = useState(true);
  const [processingPackId, setProcessingPackId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [selectedPack, setSelectedPack] = useState<TokenPack | null>(null);
  const [paymentMethod, setPaymentMethod] = useState<'card' | 'mobile'>('card');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [currentPayId, setCurrentPayId] = useState<string | null>(null);
  const [mobileProvider, setMobileProvider] = useState<'om' | 'momo'>('om');
  const [phoneNumber, setPhoneNumber] = useState('');
  const { user } = useAuth();
  const { currency: companyCurrency, loading: currencyLoading } = useCompanyCurrency();
  const { convertPrice, formatPrice, loading: conversionLoading } = useCurrencyConversion();
  const baseCurrency = 'GNF';
  const currency = companyCurrency || 'GNF';

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    if (!showPaymentModal || !currentPayId || paymentStatus !== 'pending') {
      return;
    }

    const checkStatus = async () => {
      try {
        const response = await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-payment-status`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({ pay_id: currentPayId }),
          }
        );

        const data = await response.json();
        
        if (data.type === 'ai_token' && data.payment_status === 'completed') {
                    setPaymentStatus('success');
          setTimeout(() => {
            setShowPaymentModal(false);
            setCurrentPayId(null);
            setPaymentStatus('pending');
            setSelectedPack(null);
            setPhoneNumber('');
            loadData();
          }, 2000);
        } else if (data.payment_status === 'failed') {
                    setPaymentStatus('failed');
        } else {
                  }
      } catch (error) {
              }
    };

    const interval = setInterval(checkStatus, 3000);
    checkStatus();

    return () => clearInterval(interval);
  }, [showPaymentModal, currentPayId, paymentStatus]);

  const loadData = async () => {
    try {
      setLoading(true);
      await Promise.all([
        loadTokenPacks(),
        loadPurchases(),
        loadTokenBalance()
      ]);
    } finally {
      setLoading(false);
    }
  };

  const loadTokenPacks = async () => {
    const { data, error } = await supabase
      .from('ai_token_packs')
      .select('*')
      .eq('is_active', true)
      .order('sort_order');

    if (error) {
      setError(`Erreur lors du chargement des packs: ${error.message}`);
      return;
    }

    setTokenPacks(data || []);
  };

  const loadPurchases = async () => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user?.id)
      .single();

    if (!profile?.company_id) return;

    const { data, error } = await supabase
      .from('ai_token_purchases')
      .select(`
        *,
        ai_token_packs(name)
      `)
      .eq('company_id', profile.company_id)
      .order('created_at', { ascending: false })
      .limit(20);

    if (error) {
      return;
    }

    setPurchases(data || []);
  };

  const loadTokenBalance = async () => {
    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user?.id)
      .single();

    if (!profile?.company_id) return;

    const { data, error } = await supabase
      .from('ai_tokens_balance')
      .select('*')
      .eq('company_id', profile.company_id)
      .maybeSingle();

    if (error) {
      return;
    }

    if (data) {
      setTokenBalance(data);
    }
  };

  const handleSelectPack = (pack: TokenPack) => {
    setSelectedPack(pack);
    setError(null);
  };

  const handleConfirmPayment = async () => {
    if (!selectedPack) return;

    if (paymentMethod === 'mobile' && !phoneNumber) {
      setError('Veuillez entrer votre numéro de téléphone');
      return;
    }

    try {
      setProcessingPackId(selectedPack.id);
      setError(null);

      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        throw new Error('Session expirée. Veuillez vous reconnecter.');
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, email')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) {
        throw new Error('Profil non trouvé');
      }

      const requestBody: any = {
        company_id: profile.company_id,
        pack_id: selectedPack.id,
        tokens_amount: selectedPack.tokens_amount,
        channel: paymentMethod === 'card' ? 'card' : mobileProvider,
      };

      if (paymentMethod === 'card') {
        requestBody.customer_email = profile.email;
      } else {
        requestBody.phone_number = phoneNumber;
      }

      const { data: { session } } = await supabase.auth.getSession();

      if (!session) {
        throw new Error('Vous devez être connecté pour effectuer un paiement');
      }

      
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/lengo-pay-payment`;

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`,
          'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
        },
        body: JSON.stringify(requestBody),
      });

      const paymentData = await response.json();
      
      if (!response.ok || paymentData.error) {
        const errorMsg = paymentData.error || paymentData.debug || paymentData.details || paymentData.message || 'Erreur lors de la connexion au service de paiement';
                throw new Error(errorMsg);
      }

      if (paymentMethod === 'card' && paymentData.pay_url) {
        window.location.href = paymentData.pay_url;
      } else if (paymentData.success && paymentData.pay_id) {
        setCurrentPayId(paymentData.pay_id);
        setPaymentStatus('pending');
        setShowPaymentModal(true);
      } else {
        throw new Error(paymentData.message || 'Erreur lors de l\'initiation du paiement');
      }
    } catch (error: any) {
            let errorMessage = error.message || 'Erreur lors du traitement du paiement';

      if (errorMessage.includes('Payment service not configured') || errorMessage.includes('Payment gateway')) {
        errorMessage = 'Le service de paiement n\'est pas encore configuré. Veuillez contacter l\'administrateur de la plateforme.';
      }

      setError(errorMessage);
      setTimeout(() => setError(null), 10000);
    } finally {
      setProcessingPackId(null);
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'completed':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-800 rounded-full text-xs font-medium">
            <CheckCircle size={14} />
            Complété
          </span>
        );
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-yellow-100 text-yellow-800 rounded-full text-xs font-medium">
            <Clock size={14} />
            En attente
          </span>
        );
      case 'failed':
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 rounded-full text-xs font-medium">
            <XCircle size={14} />
            {status === 'failed' ? 'Échoué' : 'Annulé'}
          </span>
        );
      default:
        return null;
    }
  };

  if (loading || currencyLoading || conversionLoading) {
    return (
      <div className="flex items-center justify-center h-96">
        <Loader className="animate-spin text-blue-600" size={48} />
      </div>
    );
  }

  return (
    <div className="p-6">
      <div className="max-w-6xl mx-auto">
        <div className="mb-6">
          <button
            onClick={onBack}
            className="flex items-center gap-2 text-gray-600 hover:text-gray-900 mb-4"
          >
            <ArrowLeft size={20} />
            Retour
          </button>

          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-3xl font-bold mb-2">Gestion des Tokens AI</h1>
              <p className="text-gray-600">Achetez des tokens pour utiliser Yiri AI</p>
            </div>

            {tokenBalance && (
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 text-center">
                <div className="flex items-center justify-center gap-2 text-3xl font-bold text-blue-600 mb-1">
                  <Coins size={32} />
                  {tokenBalance.tokens_balance}
                </div>
                <div className="text-sm text-gray-600">Tokens disponibles</div>
              </div>
            )}
          </div>
        </div>

        <div className="border-b border-gray-200 mb-6">
          <div className="flex gap-4">
            <button
              onClick={() => setActiveTab('buy')}
              className={`pb-3 px-2 border-b-2 transition-colors ${
                activeTab === 'buy'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <ShoppingCart size={20} />
                Acheter des tokens
              </div>
            </button>
            <button
              onClick={() => setActiveTab('history')}
              className={`pb-3 px-2 border-b-2 transition-colors ${
                activeTab === 'history'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <History size={20} />
                Historique
              </div>
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`pb-3 px-2 border-b-2 transition-colors ${
                activeTab === 'stats'
                  ? 'border-blue-600 text-blue-600 font-semibold'
                  : 'border-transparent text-gray-600 hover:text-gray-900'
              }`}
            >
              <div className="flex items-center gap-2">
                <TrendingUp size={20} />
                Statistiques
              </div>
            </button>
          </div>
        </div>

        {error && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <div className="flex-1">
              <h3 className="font-semibold text-red-900 mb-1">Erreur</h3>
              <p className="text-sm text-red-700">{error}</p>
            </div>
          </div>
        )}

        {activeTab === 'buy' && (
          <div>
            {tokenPacks.length === 0 ? (
              <div className="bg-white rounded-lg shadow-md p-12 text-center">
                <ShoppingCart className="mx-auto text-gray-400 mb-4" size={48} />
                <h3 className="text-xl font-semibold text-gray-900 mb-2">
                  Aucun pack disponible
                </h3>
                <p className="text-gray-600 mb-4">
                  Les packs de tokens ne sont pas encore disponibles. Veuillez réessayer plus tard.
                </p>
                <button
                  onClick={() => loadData()}
                  className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2 mx-auto"
                >
                  <Loader size={16} />
                  Recharger
                </button>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                {tokenPacks.map((pack) => {
                  const convertedPrice = convertPrice(pack.price, baseCurrency, currency);
                  const pricePerToken = convertedPrice / pack.tokens_amount;

                  return (
                    <div
                      key={pack.id}
                      className="bg-white rounded-lg shadow-md p-6 border-2 border-gray-200 hover:border-blue-600 transition-all"
                    >
                      <div className="mb-4">
                        <h3 className="text-xl font-bold mb-2">{pack.name}</h3>
                        <div className="flex items-center gap-2 text-3xl font-bold text-blue-600 mb-2">
                          <Coins size={28} />
                          {pack.tokens_amount.toLocaleString()}
                        </div>
                        <p className="text-sm text-gray-600">{pack.description}</p>
                      </div>

                      <div className="mb-4">
                        <div className="text-2xl font-bold text-gray-900">
                          {formatPrice(convertedPrice, currency)}
                        </div>
                        <div className="text-xs text-gray-500">
                          {pricePerToken.toFixed(2)} {currency} / token
                        </div>
                        {currency !== baseCurrency && (
                          <div className="text-xs text-gray-400 mt-1">
                            Prix converti depuis {baseCurrency}
                          </div>
                        )}
                      </div>

                      <button
                        onClick={() => handleSelectPack(pack)}
                        disabled={processingPackId === pack.id}
                        className="w-full bg-blue-600 text-white py-3 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                      >
                        <ShoppingCart size={20} />
                        Acheter
                      </button>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {activeTab === 'history' && (
          <div className="bg-white rounded-lg shadow-md overflow-hidden">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Date
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Pack
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Tokens
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Montant
                  </th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                    Statut
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {purchases.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-8 text-center text-gray-500">
                      Aucun achat pour le moment
                    </td>
                  </tr>
                ) : (
                  purchases.map((purchase) => (
                    <tr key={purchase.id}>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {new Date(purchase.created_at).toLocaleDateString()}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {purchase.ai_token_packs?.name || 'N/A'}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        <div className="flex items-center gap-1">
                          <Coins size={16} className="text-blue-600" />
                          {purchase.tokens_amount.toLocaleString()}
                        </div>
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-900">
                        {formatCurrency(purchase.price_paid, purchase.currency)}
                      </td>
                      <td className="px-6 py-4 whitespace-nowrap">
                        {getStatusBadge(purchase.status)}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        )}

        {activeTab === 'stats' && tokenBalance && (
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-green-100 p-3 rounded-lg">
                  <Coins className="text-green-600" size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {tokenBalance.tokens_balance.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Tokens disponibles</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-blue-100 p-3 rounded-lg">
                  <ShoppingCart className="text-blue-600" size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {tokenBalance.total_purchased.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total acheté</div>
                </div>
              </div>
            </div>

            <div className="bg-white rounded-lg shadow-md p-6">
              <div className="flex items-center gap-3 mb-2">
                <div className="bg-orange-100 p-3 rounded-lg">
                  <TrendingUp className="text-orange-600" size={24} />
                </div>
                <div>
                  <div className="text-2xl font-bold text-gray-900">
                    {tokenBalance.total_used.toLocaleString()}
                  </div>
                  <div className="text-sm text-gray-600">Total utilisé</div>
                </div>
              </div>
            </div>
          </div>
        )}

        {selectedPack && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
            <div className="bg-white rounded-lg p-6 max-w-md w-full mx-4">
              <h3 className="text-xl font-bold mb-4">Méthode de paiement</h3>

              <div className="mb-4">
                <p className="text-gray-600 mb-2">Pack sélectionné: <strong>{selectedPack.name}</strong></p>
                <p className="text-2xl font-bold text-blue-600">
                  {formatPrice(convertPrice(selectedPack.price, baseCurrency, currency), currency)}
                </p>
              </div>

              <div className="space-y-3 mb-4">
                <label className="flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors border-gray-200 hover:border-blue-300">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="card"
                    checked={paymentMethod === 'card'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'card' | 'mobile')}
                    className="w-5 h-5 mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <CreditCard className="text-blue-600" size={20} />
                      <span className="font-semibold text-gray-900">Carte bancaire</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Géré par Lengo Pay</p>
                  </div>
                </label>

                <label className="flex items-start gap-3 p-4 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors border-gray-200 hover:border-blue-300">
                  <input
                    type="radio"
                    name="paymentMethod"
                    value="mobile"
                    checked={paymentMethod === 'mobile'}
                    onChange={(e) => setPaymentMethod(e.target.value as 'card' | 'mobile')}
                    className="w-5 h-5 mt-0.5"
                  />
                  <div className="flex-1">
                    <div className="flex items-center gap-2">
                      <Smartphone className="text-green-600" size={20} />
                      <span className="font-semibold text-gray-900">Mobile Money</span>
                    </div>
                    <p className="text-xs text-gray-500 mt-1">Orange Money, MTN Mobile Money</p>
                  </div>
                </label>
              </div>

              {paymentMethod === 'mobile' && (
                <>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Opérateur Mobile Money
                    </label>
                    <div className="grid grid-cols-2 gap-3">
                      <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${mobileProvider === 'om' ? 'border-orange-500 bg-orange-50' : 'border-gray-200'}`}>
                        <input
                          type="radio"
                          name="mobileProvider"
                          value="om"
                          checked={mobileProvider === 'om'}
                          onChange={(e) => setMobileProvider(e.target.value as 'om' | 'momo')}
                          className="w-4 h-4"
                        />
                        <span className="text-sm font-medium">Orange Money</span>
                      </label>
                      <label className={`flex items-center gap-2 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors ${mobileProvider === 'momo' ? 'border-yellow-500 bg-yellow-50' : 'border-gray-200'}`}>
                        <input
                          type="radio"
                          name="mobileProvider"
                          value="momo"
                          checked={mobileProvider === 'momo'}
                          onChange={(e) => setMobileProvider(e.target.value as 'om' | 'momo')}
                          className="w-4 h-4"
                        />
                        <span className="text-sm font-medium">MTN Mobile Money</span>
                      </label>
                    </div>
                  </div>
                  <div className="mb-4">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de téléphone
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value)}
                      placeholder="Ex: 620123456"
                      className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </>
              )}

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setSelectedPack(null);
                    setPhoneNumber('');
                    setPaymentMethod('card');
                    setMobileProvider('om');
                    setError(null);
                  }}
                  disabled={processingPackId !== null}
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleConfirmPayment}
                  disabled={processingPackId !== null}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center justify-center gap-2"
                >
                  {processingPackId ? (
                    <>
                      <Loader className="animate-spin" size={20} />
                      Traitement...
                    </>
                  ) : (
                    'Payer'
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {showPaymentModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-6">
              <div className="text-center">
                {paymentStatus === 'pending' && (
                  <>
                    <Loader className="animate-spin text-blue-600 mx-auto mb-4" size={48} />
                    <h3 className="text-xl font-bold mb-2">Paiement en cours</h3>
                    <p className="text-gray-600 mb-4">
                      Veuillez confirmer le paiement sur votre téléphone mobile.
                    </p>
                    <p className="text-sm text-gray-500 mb-4">
                      Vérification automatique du statut en cours...
                    </p>
                    <div className="flex gap-2 justify-center">
                      <button
                        onClick={() => {
                          setShowPaymentModal(false);
                          setCurrentPayId(null);
                          setPaymentStatus('pending');
                        }}
                        className="px-4 py-2 text-gray-600 hover:text-gray-800"
                      >
                        Annuler
                      </button>
                    </div>
                  </>
                )}

                {paymentStatus === 'success' && (
                  <>
                    <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <CheckCircle className="text-green-600" size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-green-600 mb-2">Paiement réussi</h3>
                    <p className="text-gray-600">
                      Vos tokens AI ont été crédités avec succès.
                    </p>
                  </>
                )}

                {paymentStatus === 'failed' && (
                  <>
                    <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                      <XCircle className="text-red-600" size={32} />
                    </div>
                    <h3 className="text-xl font-bold text-red-600 mb-2">Paiement échoué</h3>
                    <p className="text-gray-600 mb-4">
                      Le paiement n'a pas pu être complété.
                    </p>
                    <button
                      onClick={() => {
                        setShowPaymentModal(false);
                        setCurrentPayId(null);
                        setPaymentStatus('pending');
                      }}
                      className="bg-gray-600 text-white px-6 py-2 rounded-lg hover:bg-gray-700"
                    >
                      Fermer
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
