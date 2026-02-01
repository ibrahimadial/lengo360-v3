import { useState, useEffect } from 'react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';
import { useCurrencyConversion } from '../hooks/useCurrencyConversion';
import {
  CreditCard,
  Calendar,
  CheckCircle,
  XCircle,
  Clock,
  Package,
  TrendingUp,
  AlertCircle,
  Download,
  RefreshCw,
  FileText,
  ArrowRight,
  Smartphone,
} from 'lucide-react';

interface Subscription {
  id: string;
  plan_id: string;
  plan_name: string;
  status: string;
  start_date: string;
  end_date: string;
  price: number;
  billing_cycle: string;
  max_users: number;
  max_projects: number;
  max_storage_gb: number;
  features: string[];
}

interface Payment {
  id: string;
  amount: number | string;
  payment_method: string;
  status: string;
  payment_date?: string;
  created_at?: string;
  transaction_id: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  total_amount: number;
  status: string;
  issue_date: string;
  due_date: string;
}

export default function MySubscription() {
  const { currency } = useCompanyCurrency();
  const { convertPrice } = useCurrencyConversion();
  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/my-subscription');
      return;
    }
  }, []);
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentMethod, setPaymentMethod] = useState<'mobile' | 'card'>('mobile');
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly'>('monthly');
  const [waitingForPayment, setWaitingForPayment] = useState(false);
  const [payId, setPayId] = useState<string | null>(null);
  const [paymentStatus, setPaymentStatus] = useState<'pending' | 'success' | 'failed'>('pending');
  const [planPrices, setPlanPrices] = useState<{ monthly: number; yearly: number } | null>(null);


  useEffect(() => {
    loadSubscriptionData();
  }, [user]);

  const loadSubscriptionData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { data: subData, error: subError } = await supabase
        .from('company_subscriptions')
        .select(`
          *,
          subscription_plans(
            name,
            price_monthly,
            price_yearly,
            features,
            max_users,
            max_projects,
            max_storage_gb
          )
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false })
        .limit(1)
        .maybeSingle();

      if (subError) {
      }

      if (subData) {
        const plan = subData.subscription_plans;
        if (!plan) {
          return;
        }

        const isYearly = subData.billing_cycle === 'yearly';
        const subscriptionPrice = parseFloat(subData.price) || (isYearly ? parseFloat(plan.price_yearly) : parseFloat(plan.price_monthly));

        setSubscription({
          id: subData.id,
          plan_id: subData.plan_id,
          plan_name: plan.name,
          status: subData.status,
          start_date: subData.start_date,
          end_date: subData.end_date,
          price: subscriptionPrice,
          billing_cycle: subData.billing_cycle,
          max_users: plan.max_users,
          max_projects: plan.max_projects,
          max_storage_gb: plan.max_storage_gb,
          features: Array.isArray(plan.features) ? plan.features : [],
        });

        const { data: paymentsData } = await supabase
          .from('subscription_payments')
          .select('*')
          .eq('subscription_id', subData.id)
          .order('created_at', { ascending: false });

        setPayments(paymentsData || []);

        const { data: invoicesData, error: invoicesError } = await supabase
          .from('invoices')
          .select('id, invoice_number, total_amount, status, issue_date, due_date')
          .eq('company_id', profile.company_id)
          .order('issue_date', { ascending: false })
          .limit(5);

        if (invoicesError) {
        }

        setInvoices(invoicesData || []);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const checkPaymentStatus = async (pay_id: string): Promise<string> => {
    try {
      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-payment-status`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            'apikey': import.meta.env.VITE_SUPABASE_ANON_KEY,
          },
          body: JSON.stringify({ pay_id }),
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

  const startPaymentPolling = async (pay_id: string) => {
    let attempts = 0;
    const maxAttempts = 60;

    const pollInterval = setInterval(async () => {
      attempts++;
      const status = await checkPaymentStatus(pay_id);

      if (status === 'completed') {
        clearInterval(pollInterval);
        setPaymentStatus('success');
        setTimeout(async () => {
          setWaitingForPayment(false);
          setShowPaymentModal(false);
          setPhoneNumber('');
          await loadSubscriptionData();
          alert('Abonnement renouvelé avec succès !');
        }, 2000);
      } else if (status === 'failed') {
        clearInterval(pollInterval);
        setPaymentStatus('failed');
        alert('Le paiement a échoué. Veuillez réessayer.');
        setWaitingForPayment(false);
      } else if (attempts >= maxAttempts) {
        clearInterval(pollInterval);
        setPaymentStatus('failed');
        alert('Délai d\'attente dépassé. Veuillez vérifier votre historique de paiements.');
        setWaitingForPayment(false);
      }
    }, 3000);
  };

  const loadPlanPrices = async () => {
    if (!subscription?.plan_id) return;

    try {
      const { data: plan } = await supabase
        .from('subscription_plans')
        .select('price_monthly, price_yearly')
        .eq('id', subscription.plan_id)
        .single();

      if (plan) {
        setPlanPrices({
          monthly: parseFloat(plan.price_monthly),
          yearly: parseFloat(plan.price_yearly)
        });
      }
    } catch (error) {
    }
  };

  const getRenewalPrice = () => {
    if (!planPrices) return convertPrice(subscription?.price || 0, 'GNF', currency);
    const priceInGNF = billingCycle === 'monthly' ? planPrices.monthly : planPrices.yearly;
    return convertPrice(priceInGNF, 'GNF', currency);
  };

  const handleRenewSubscription = async () => {
    if (!subscription) return;

    if (paymentMethod === 'mobile' && !phoneNumber) {
      alert('Veuillez entrer votre numéro de téléphone');
      return;
    }

    setProcessing(true);
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        setProcessing(false);
        return;
      }

      const channel = paymentMethod === 'card' ? 'card' : 'mobile';

      const paymentPayload: any = {
        company_id: profile.company_id,
        plan_id: subscription.plan_id,
        billing_cycle: billingCycle,
        channel: channel,
        subscription_id: subscription.id
      };

      if (channel === 'mobile' && phoneNumber) {
        paymentPayload.phone_number = phoneNumber;
      }


      const { data: { session } } = await supabase.auth.getSession();
      if (!session) {
        alert('Session expirée. Veuillez vous reconnecter.');
        setProcessing(false);
        return;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscription-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`,
          },
          body: JSON.stringify(paymentPayload),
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
          setShowPaymentModal(false);
          setProcessing(false);
          startPaymentPolling(result.pay_id);
        }
      } else {
        throw new Error(result.error || 'Erreur lors de l\'initiation du paiement');
      }
    } catch (error: any) {
      alert(error.message || 'Une erreur est survenue lors du paiement');
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const statusConfig = {
      active: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Actif' },
      trial: { color: 'bg-blue-100 text-blue-800', icon: Clock, label: 'Période d\'essai' },
      expired: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Expiré' },
      pending: { color: 'bg-yellow-100 text-yellow-800', icon: Clock, label: 'En attente' },
      cancelled: { color: 'bg-gray-100 text-gray-800', icon: XCircle, label: 'Annulé' },
    };

    const config = statusConfig[status as keyof typeof statusConfig] || statusConfig.pending;
    const Icon = config.icon;

    return (
      <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-sm font-medium ${config.color}`}>
        <Icon size={16} />
        {config.label}
      </span>
    );
  };

  const getDaysRemaining = () => {
    if (!subscription?.end_date) return 0;
    const end = new Date(subscription.end_date);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!subscription) {
    return (
      <div className="min-h-screen bg-gray-50 p-6">
        <div className="max-w-4xl mx-auto">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
            <Package className="mx-auto text-gray-400 mb-4" size={64} />
            <h2 className="text-2xl font-bold text-gray-900 mb-2">
              Aucun Abonnement Actif
            </h2>
            <p className="text-gray-600 mb-6">
              Vous n'avez pas encore d'abonnement à LENGO360
            </p>
            <button
              onClick={() => (window.location.href = '/tarifs')}
              className="bg-blue-600 text-white px-6 py-3 rounded-lg hover:bg-blue-700 transition-colors"
            >
              Voir les Offres
            </button>
          </div>
        </div>
      </div>
    );
  }

  const daysRemaining = getDaysRemaining();
  const isExpiringSoon = daysRemaining <= 7 && subscription.status === 'active';

  return (
    <div className="min-h-screen bg-gray-50 p-6">
      <div className="max-w-6xl mx-auto space-y-6">
        <div className="flex items-center justify-between">
          <h1 className="text-3xl font-bold text-gray-900">Mon Abonnement</h1>
          <button
            onClick={loadSubscriptionData}
            className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
          >
            <RefreshCw size={20} />
            Actualiser
          </button>
        </div>

        {isExpiringSoon && (
          <div className="bg-orange-50 border-l-4 border-orange-500 p-4 rounded-r-lg">
            <div className="flex items-start gap-3">
              <AlertCircle className="text-orange-500 flex-shrink-0 mt-0.5" size={20} />
              <div>
                <h3 className="font-semibold text-orange-900">
                  Votre abonnement expire bientôt
                </h3>
                <p className="text-sm text-orange-800">
                  Il vous reste {daysRemaining} jour{daysRemaining > 1 ? 's' : ''} d'abonnement.
                  Renouvelez dès maintenant pour continuer à profiter de tous les avantages.
                </p>
              </div>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 mb-2">
                    {subscription.plan_name}
                  </h2>
                  {getStatusBadge(subscription.status)}
                </div>
                <div className="text-right">
                  <div className="text-3xl font-bold text-blue-600">
                    {convertPrice(subscription.price, 'GNF', currency).toLocaleString('fr-FR')} {currency}
                  </div>
                  <div className="text-sm text-gray-500">
                    par {subscription.billing_cycle === 'yearly' ? 'an' : 'mois'}
                  </div>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4 mb-6">
                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-600 mb-1">
                    <Calendar size={16} />
                    <span className="text-sm">Début</span>
                  </div>
                  <div className="font-semibold text-gray-900">
                    {new Date(subscription.start_date).toLocaleDateString('fr-FR')}
                  </div>
                </div>

                <div className="bg-gray-50 rounded-lg p-4">
                  <div className="flex items-center gap-2 text-gray-600 mb-1">
                    <Calendar size={16} />
                    <span className="text-sm">Fin</span>
                  </div>
                  <div className="font-semibold text-gray-900">
                    {new Date(subscription.end_date).toLocaleDateString('fr-FR')}
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div>
                  <h3 className="font-semibold text-gray-900 mb-3">
                    Limites de l'Abonnement
                  </h3>
                  <div className="grid grid-cols-3 gap-4">
                    <div className="bg-blue-50 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-blue-600">
                        {subscription.max_users === -1 ? '∞' : subscription.max_users}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Utilisateurs</div>
                    </div>
                    <div className="bg-green-50 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-green-600">
                        {subscription.max_projects === -1 ? '∞' : subscription.max_projects}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Projets</div>
                    </div>
                    <div className="bg-purple-50 rounded-lg p-4 text-center">
                      <div className="text-2xl font-bold text-purple-600">
                        {subscription.max_storage_gb === -1 ? '∞' : `${subscription.max_storage_gb} GB`}
                      </div>
                      <div className="text-xs text-gray-600 mt-1">Stockage</div>
                    </div>
                  </div>
                </div>

                {subscription.features && subscription.features.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-gray-900 mb-3">
                      Fonctionnalités Incluses
                    </h3>
                    <ul className="space-y-2">
                      {subscription.features.map((feature, index) => (
                        <li key={index} className="flex items-center gap-2 text-sm text-gray-700">
                          <CheckCircle className="text-green-500 flex-shrink-0" size={16} />
                          <span>{feature}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4">
                Historique des Paiements
              </h3>

              {payments.length === 0 ? (
                <p className="text-gray-500 text-center py-8">
                  Aucun paiement enregistré
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead>
                      <tr className="border-b border-gray-200">
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                          Date
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                          Montant
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                          Méthode
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                          Statut
                        </th>
                        <th className="text-left py-3 px-4 text-sm font-medium text-gray-600">
                          Transaction
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {payments.map((payment) => (
                        <tr key={payment.id} className="border-b border-gray-100">
                          <td className="py-3 px-4 text-sm text-gray-900">
                            {new Date(payment.payment_date || payment.created_at).toLocaleDateString('fr-FR')}
                          </td>
                          <td className="py-3 px-4 text-sm font-medium text-gray-900">
                            {(typeof payment.amount === 'string' ? parseFloat(payment.amount) : payment.amount).toLocaleString('fr-FR')} {currency}
                          </td>
                          <td className="py-3 px-4 text-sm text-gray-600">
                            {payment.payment_method === 'mobile' ? 'Lengo Pay' : payment.payment_method}
                          </td>
                          <td className="py-3 px-4">
                            {getStatusBadge(payment.status)}
                          </td>
                          <td className="py-3 px-4 text-xs font-mono text-gray-500">
                            {payment.transaction_id}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-6">
            <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl shadow-sm p-6 text-white">
              <TrendingUp className="mb-3" size={32} />
              <h3 className="text-lg font-semibold mb-2">Jours Restants</h3>
              <div className="text-4xl font-bold mb-2">{daysRemaining}</div>
              <p className="text-blue-100 text-sm">
                {daysRemaining > 7
                  ? 'Votre abonnement est actif'
                  : 'Pensez à renouveler bientôt'}
              </p>
              <div className="mt-2 text-xs text-blue-100">
                Factures chargées: {invoices.length}
              </div>
            </div>

            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
              <h3 className="font-semibold text-gray-900 mb-4">Actions Rapides</h3>
              <div className="space-y-3">
                <button
                  onClick={() => window.location.href = '/tarifs'}
                  className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-md"
                >
                  <TrendingUp size={20} />
                  Upgrader Mon Abonnement
                </button>

                <button
                  onClick={() => {
                    loadPlanPrices();
                    setShowPaymentModal(true);
                  }}
                  className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <CreditCard size={20} />
                  Renouveler Maintenant
                </button>

                <button
                  onClick={() => window.print()}
                  className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
                >
                  <Download size={20} />
                  Télécharger la Facture
                </button>
              </div>
            </div>

            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
              <h4 className="font-semibold text-yellow-900 mb-2 text-sm">
                Besoin d'aide ?
              </h4>
              <p className="text-xs text-yellow-800 mb-3">
                Notre équipe est là pour vous aider avec votre abonnement
              </p>
              <a
                href="mailto:support@lengo360.com"
                className="text-xs text-yellow-900 font-medium hover:underline"
              >
                Contacter le Support
              </a>
            </div>

            <div className="bg-red-100 rounded-xl shadow-lg border-4 border-red-500 overflow-hidden">
              <div className="p-4 border-b border-red-300 bg-red-200">
                <div className="flex items-center gap-2">
                  <FileText className="text-red-900" size={20} />
                  <h3 className="font-semibold text-red-900">Mes Factures TEST</h3>
                </div>
                <p className="text-xs text-red-700 mt-1">5 dernières factures - VOUS DEVRIEZ VOIR CE CARD EN ROUGE</p>
              </div>

              {invoices.length === 0 ? (
                <div className="p-6 text-center">
                  <FileText className="mx-auto text-gray-300 mb-2" size={32} />
                  <p className="text-sm text-gray-500">Aucune facture</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-100">
                  {invoices.map((invoice) => (
                    <div
                      key={invoice.id}
                      className="p-4 hover:bg-gray-50 transition-colors cursor-pointer"
                      onClick={() => window.location.href = '/mes-factures'}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1">
                          <div className="font-medium text-gray-900 text-sm">
                            {invoice.invoice_number}
                          </div>
                          <div className="text-xs text-gray-500 mt-0.5">
                            {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                          </div>
                        </div>
                        <div className="text-right">
                          <div className="font-semibold text-gray-900 text-sm">
                            {invoice.total_amount.toLocaleString('fr-FR')} {currency}
                          </div>
                          <span
                            className={`inline-block px-2 py-0.5 rounded text-xs font-medium mt-1 ${
                              invoice.status === 'paid'
                                ? 'bg-green-100 text-green-800'
                                : invoice.status === 'pending' || invoice.status === 'draft'
                                ? 'bg-yellow-100 text-yellow-800'
                                : 'bg-red-100 text-red-800'
                            }`}
                          >
                            {invoice.status === 'paid'
                              ? 'Payée'
                              : invoice.status === 'pending'
                              ? 'En attente'
                              : invoice.status === 'draft'
                              ? 'Brouillon'
                              : invoice.status === 'overdue'
                              ? 'En retard'
                              : 'Impayée'}
                          </span>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <button
                onClick={() => window.location.href = '/mes-factures'}
                className="w-full p-3 bg-gray-50 hover:bg-gray-100 transition-colors flex items-center justify-center gap-2 text-sm font-medium text-gray-700 border-t border-gray-200"
              >
                Voir toutes les factures
                <ArrowRight size={16} />
              </button>
            </div>
          </div>
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl shadow-xl max-w-md w-full p-6">
            <h3 className="text-xl font-bold text-gray-900 mb-4">
              Renouveler l'Abonnement
            </h3>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Cycle de facturation
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setBillingCycle('monthly')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      billingCycle === 'monthly'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <div className="font-semibold text-sm">Mensuel</div>
                    <div className="text-xs text-gray-600">Facturation chaque mois</div>
                  </button>
                  <button
                    onClick={() => setBillingCycle('yearly')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      billingCycle === 'yearly'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <div className="font-semibold text-sm">Annuel</div>
                    <div className="text-xs text-green-600">Économie -17%</div>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Méthode de Paiement
                </label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={() => setPaymentMethod('mobile')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      paymentMethod === 'mobile'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <Smartphone size={20} className="mx-auto mb-1" />
                    <div className="font-semibold text-xs">Mobile Money</div>
                  </button>
                  <button
                    onClick={() => setPaymentMethod('card')}
                    className={`p-3 rounded-lg border-2 transition-all ${
                      paymentMethod === 'card'
                        ? 'border-blue-600 bg-blue-50 text-blue-900'
                        : 'border-gray-300 text-gray-700 hover:border-gray-400'
                    }`}
                  >
                    <CreditCard size={20} className="mx-auto mb-1" />
                    <div className="font-semibold text-xs">Carte Bancaire</div>
                  </button>
                </div>
              </div>

              {paymentMethod === 'mobile' && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Numéro de Téléphone
                  </label>
                  <input
                    type="tel"
                    value={phoneNumber}
                    onChange={(e) => setPhoneNumber(e.target.value)}
                    placeholder="622123456"
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                  <p className="text-xs text-gray-500 mt-1">Format: 622XXXXXX ou 660XXXXXX</p>
                </div>
              )}

              <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
                <div className="flex justify-between items-center mb-2">
                  <span className="text-gray-700 font-medium">Montant à payer</span>
                  <span className="text-2xl font-bold text-blue-600">
                    {getRenewalPrice().toLocaleString('fr-FR')} {currency}
                  </span>
                </div>
                <p className="text-xs text-gray-600">
                  Abonnement {billingCycle === 'yearly' ? 'annuel' : 'mensuel'} - {subscription.plan_name}
                </p>
                {billingCycle === 'yearly' && planPrices && (
                  <p className="text-xs text-green-600 font-medium mt-1">
                    Économisez {((planPrices.monthly * 12 - planPrices.yearly) / (planPrices.monthly * 12) * 100).toFixed(0)}% avec le paiement annuel
                  </p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setPhoneNumber('');
                  }}
                  disabled={processing}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleRenewSubscription}
                  disabled={processing || (paymentMethod === 'mobile' && !phoneNumber)}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                >
                  {processing ? (
                    <>
                      <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Traitement...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={16} />
                      <span>Confirmer le paiement</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {waitingForPayment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full">
            <div className="p-8">
              <div className="text-center mb-6">
                {paymentStatus === 'pending' && (
                  <div className="w-20 h-20 mx-auto mb-4 rounded-full bg-yellow-100 flex items-center justify-center">
                    <Clock className="w-10 h-10 text-yellow-600 animate-pulse" />
                  </div>
                )}
                {paymentStatus === 'success' && (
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
                  {paymentStatus === 'pending' && 'En attente de confirmation'}
                  {paymentStatus === 'success' && 'Paiement réussi!'}
                  {paymentStatus === 'failed' && 'Paiement échoué'}
                </h3>

                <p className="text-gray-600 mb-4">
                  {paymentStatus === 'pending' && `Veuillez confirmer le paiement sur votre téléphone ${phoneNumber}`}
                  {paymentStatus === 'success' && 'Votre abonnement a été renouvelé avec succès'}
                  {paymentStatus === 'failed' && 'Le paiement a échoué. Veuillez réessayer.'}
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
                      setWaitingForPayment(false);
                      setShowPaymentModal(true);
                      setPaymentStatus('pending');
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
    </div>
  );
}
