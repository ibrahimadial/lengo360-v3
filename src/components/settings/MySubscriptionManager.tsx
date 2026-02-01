import { useState, useEffect } from 'react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import jsPDF from 'jspdf';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useCurrencyConversion } from '../../hooks/useCurrencyConversion';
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
  auto_renew: boolean;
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

interface Plan {
  id: string;
  name: string;
  price_monthly: string;
  price_yearly: string;
  features: string[];
  max_users: number;
  max_projects: number;
  max_storage_gb: number;
}

export default function MySubscriptionManager() {
  const { currency, country } = useCompanyCurrency();
  const { convertPrice } = useCurrencyConversion();
  const { user } = useAuth();
  const [subscription, setSubscription] = useState<Subscription | null>(null);
  const [payments, setPayments] = useState<Payment[]>([]);
  const [loading, setLoading] = useState(true);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [availablePlans, setAvailablePlans] = useState<Plan[]>([]);
  const [selectedPlan, setSelectedPlan] = useState<Plan | null>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [processing, setProcessing] = useState(false);
  const [checkingPayment, setCheckingPayment] = useState(false);
  const [paymentId, setPaymentId] = useState<string | null>(null);
  const [showProcessingModal, setShowProcessingModal] = useState(false);
  const [paymentStatus, setPaymentStatus] = useState<'initiating' | 'pending' | 'completed' | 'failed'>('initiating');
  const [statusMessage, setStatusMessage] = useState('');

  useEffect(() => {
    loadSubscriptionData();
    loadAvailablePlans();
  }, [user]);

  useEffect(() => {
    let intervalId: NodeJS.Timeout | null = null;

    if (paymentId && checkingPayment) {
      intervalId = setInterval(() => {
        checkPaymentStatus(paymentId);
      }, 3000);
    }

    return () => {
      if (intervalId) clearInterval(intervalId);
    };
  }, [paymentId, checkingPayment]);

  const loadAvailablePlans = async () => {
    try {
      const { data: plans, error } = await supabase
        .from('subscription_plans')
        .select('*')
        .order('price_monthly', { ascending: true });

      if (error) {
        return;
      }

      setAvailablePlans(plans || []);
    } catch (error) {
    }
  };

  const checkPaymentStatus = async (pay_id: string) => {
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

      const data = await response.json();

      if (data.status === 'completed' || data.status === 'success') {
        setCheckingPayment(false);
        setPaymentId(null);
        alert('Paiement confirmé avec succès !');
        loadSubscriptionData();
      } else if (data.status === 'failed' || data.status === 'cancelled') {
        setCheckingPayment(false);
        setPaymentId(null);
        alert('Le paiement a échoué ou a été annulé.');
      }
    } catch (error) {
    }
  };

  const loadSubscriptionData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      const { data: subDataArray, error: subError } = await supabase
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
        .limit(1);

      const subData = subDataArray?.[0];

      if (subError) {
      }

      if (subData) {
        const plan = subData.subscription_plans;
        if (!plan) {
          return;
        }

        const isYearly = subData.billing_cycle === 'yearly';
        const subscriptionPrice = parseFloat(subData.price) || (isYearly ? parseFloat(plan.price_yearly) : parseFloat(plan.price_monthly));

        const subscriptionData = {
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
          auto_renew: subData.auto_renew !== false,
        };

        setSubscription(subscriptionData);

        const { data: paymentsData } = await supabase
          .from('subscription_payments')
          .select('*')
          .eq('subscription_id', subData.id)
          .order('created_at', { ascending: false });

        setPayments(paymentsData || []);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const calculateProratedAmount = () => {
    if (!selectedPlan || !subscription) {
      return subscription?.price || 0;
    }

    const newPlanPrice = parseFloat(selectedPlan.price_monthly);
    const currentPlanPrice = subscription.price;

    // Calculer la différence de prix
    const priceDifference = newPlanPrice - currentPlanPrice;

    // Si c'est un downgrade ou même prix, pas de calcul prorata
    if (priceDifference <= 0) {
      return newPlanPrice;
    }

    // Calculer les jours restants
    const now = new Date();
    const endDate = new Date(subscription.end_date);
    const daysRemaining = Math.max(0, Math.ceil((endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24)));

    // Calculer le montant prorata (30 jours = 1 mois)
    const proratedDifference = (priceDifference * daysRemaining) / 30;

    // Montant à payer = différence au prorata
    return Math.round(proratedDifference);
  };

  const checkPaymentStatusForPolling = async (payId: string): Promise<string> => {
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
          body: JSON.stringify({ pay_id: payId }),
        }
      );

      if (response.ok) {
        const result = await response.json();
        const status = result.status?.toLowerCase() || '';

        if (status === 'completed' || status === 'success' || status === 'paid') {
          return 'completed';
        } else if (status === 'failed' || status === 'cancelled') {
          return 'failed';
        }
        return 'pending';
      }
      return 'pending';
    } catch (error) {
      return 'pending';
    }
  };

  const startPaymentPolling = (payId: string) => {
    let attempts = 0;
    const maxAttempts = 60;

    const pollInterval = setInterval(async () => {
      attempts++;
      const status = await checkPaymentStatusForPolling(payId);

      if (status === 'completed') {
        clearInterval(pollInterval);
        setPaymentStatus('completed');
        setStatusMessage('Paiement réussi!');
        setTimeout(async () => {
          setShowProcessingModal(false);
          setShowPaymentModal(false);
          setShowUpgradeModal(false);
          setSelectedPlan(null);
          setPhoneNumber('');
          await loadSubscriptionData();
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

  const handleRenewSubscription = async () => {
    const isMaroc = country === 'Maroc' || country === 'Morocco';
    const channel = isMaroc ? 'card' : 'mobile';

    if (!subscription) return;

    if (channel === 'mobile' && !phoneNumber) {
      alert('Veuillez saisir votre numéro de téléphone');
      return;
    }

    setProcessing(true);
    setPaymentStatus('initiating');
    setStatusMessage('Initialisation du paiement...');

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

      if (channel === 'mobile' && phoneNumber.length !== 9) {
        alert('Veuillez saisir un numéro de téléphone valide (9 chiffres)');
        setProcessing(false);
        return;
      }

      const amountToPay = selectedPlan
        ? calculateProratedAmount()
        : subscription.price;

      const planId = selectedPlan ? selectedPlan.id : subscription.plan_id;

      const paymentPayload: any = {
        company_id: profile.company_id,
        plan_id: planId,
        billing_cycle: 'monthly',
        channel: channel,
        subscription_id: selectedPlan ? subscription.id : undefined,
        amount: selectedPlan ? amountToPay : undefined,
      };

      if (channel === 'mobile') {
        paymentPayload.phone_number = phoneNumber;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/subscription-payment`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify(paymentPayload),
        }
      );

      const data = await response.json();

      if (response.ok && (data.pay_id || data.success)) {
        if (channel === 'card' && data.redirect_url) {
          window.location.href = data.redirect_url;
        } else {
          setPaymentId(data.pay_id);
          setShowPaymentModal(false);
          setShowUpgradeModal(false);
          setShowProcessingModal(true);
          setPaymentStatus('pending');
          setStatusMessage(`Veuillez confirmer le paiement sur votre téléphone ${phoneNumber}`);
          setProcessing(false);
          startPaymentPolling(data.pay_id);
        }
      } else {
        const errorMessage = data.error || data.message || 'Impossible d\'initier le paiement';
        alert(`Erreur: ${errorMessage}`);
        setProcessing(false);
      }
    } catch (error) {
      alert('Une erreur est survenue lors du paiement');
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
      completed: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Confirmé' },
      success: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Confirmé' },
      paid: { color: 'bg-green-100 text-green-800', icon: CheckCircle, label: 'Payé' },
      failed: { color: 'bg-red-100 text-red-800', icon: XCircle, label: 'Échoué' },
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

  const formatPaymentMethod = (method: string) => {
    const methodMap: { [key: string]: string } = {
      'lp-om-gn': 'Orange Money',
      'lp-momo-gn': 'MTN Mobile Money',
      'lp-card-gn': 'Carte Bancaire',
      'orange_money': 'Orange Money',
      'mtn_momo': 'MTN Mobile Money',
      'card': 'Carte Bancaire',
      'mobile': 'Lengo Pay',
    };

    return methodMap[method] || method;
  };

  const getDaysRemaining = () => {
    if (!subscription?.end_date) return 0;
    const end = new Date(subscription.end_date);
    const now = new Date();
    const diff = Math.ceil((end.getTime() - now.getTime()) / (1000 * 60 * 60 * 24));
    return Math.max(0, diff);
  };

  const handleCancelSubscription = async () => {
    if (!subscription || !user) return;

    const endDate = new Date(subscription.end_date).toLocaleDateString('fr-FR');

    const confirmMessage =
      'Êtes-vous sûr de vouloir annuler votre abonnement?\n\n' +
      '⚠️ IMPORTANT:\n' +
      `• Votre abonnement restera ACTIF jusqu'au ${endDate}\n` +
      '• Vous conservez tous vos accès jusqu\'à cette date\n' +
      '• Aucun remboursement ne sera effectué\n' +
      '• Le renouvellement automatique sera désactivé\n' +
      '• Après expiration, vous perdrez l\'accès aux fonctionnalités premium\n' +
      '• Vous pourrez réactiver votre abonnement à tout moment';

    if (!confirm(confirmMessage)) return;

    try {
      setProcessing(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        throw new Error('Entreprise introuvable');
      }

      const { error } = await supabase
        .from('company_subscriptions')
        .update({
          auto_renew: false
        })
        .eq('id', subscription.id)
        .eq('company_id', profile.company_id);

      if (error) throw error;

      await supabase.from('subscription_history').insert({
        subscription_id: subscription.id,
        action: 'cancellation_scheduled',
        old_status: subscription.status,
        new_status: subscription.status,
        notes: `Annulation planifiée par l'utilisateur. L'abonnement expirera le ${endDate} sans renouvellement.`
      });

      alert(`Annulation programmée!\n\nVotre abonnement restera actif jusqu'au ${endDate}.\nLe renouvellement automatique a été désactivé.`);
      await loadSubscriptionData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'annulation de l\'abonnement');
    } finally {
      setProcessing(false);
    }
  };

  const generateSubscriptionInvoice = async () => {
    if (!subscription || !user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profile.company_id)
        .maybeSingle();

      const latestPayment = payments.length > 0 ? payments[0] : null;

      const doc = new jsPDF();
      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();

      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(3);
      doc.line(15, 10, 70, 10);

      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('LENGO 360', 15, 25);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Solution de Gestion d\'Entreprise', 15, 31);

      doc.setFontSize(16);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text('FACTURE D\'ABONNEMENT', pageWidth - 15, 20, { align: 'right' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      const invoiceNumber = `LENGO-${subscription.id.substring(0, 8).toUpperCase()}`;
      doc.text(`N° ${invoiceNumber}`, pageWidth - 15, 27, { align: 'right' });
      doc.text(`Date: ${new Date().toLocaleDateString('fr-FR')}`, pageWidth - 15, 32, { align: 'right' });

      const leftBoxX = 15;
      const leftBoxWidth = 90;
      const rightBoxX = 110;
      const rightBoxWidth = 85;
      let yPos = 45;

      doc.setFillColor(245, 247, 250);
      doc.rect(leftBoxX, yPos, leftBoxWidth, 35, 'F');
      doc.rect(rightBoxX, yPos, rightBoxWidth, 35, 'F');

      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.5);
      doc.rect(leftBoxX, yPos, leftBoxWidth, 35);
      doc.rect(rightBoxX, yPos, rightBoxWidth, 35);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('FOURNISSEUR', leftBoxX + 5, yPos + 7);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text('LENGO 360', leftBoxX + 5, yPos + 13);

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      doc.text('Conakry, Guinée', leftBoxX + 5, yPos + 18);
      doc.text('Email: contact@lengo360.com', leftBoxX + 5, yPos + 23);
      doc.text('Tél: +224 XXX XXX XXX', leftBoxX + 5, yPos + 28);

      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('CLIENT', rightBoxX + 5, yPos + 7);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      if (company?.name) {
        const companyName = doc.splitTextToSize(company.name, rightBoxWidth - 10);
        doc.text(companyName, rightBoxX + 5, yPos + 13);
      }

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      let rightYPos = yPos + 18;
      if (company?.address) {
        const addressLines = doc.splitTextToSize(company.address, rightBoxWidth - 10);
        doc.text(addressLines, rightBoxX + 5, rightYPos);
        rightYPos += addressLines.length * 3.5;
      }
      if (company?.email) {
        doc.text(`Email: ${company.email}`, rightBoxX + 5, rightYPos);
        rightYPos += 4;
      }
      if (company?.phone) {
        doc.text(`Tél: ${company.phone}`, rightBoxX + 5, rightYPos);
      }

      yPos = 90;

      doc.setFillColor(35, 98, 176);
      doc.rect(15, yPos, pageWidth - 30, 8, 'F');

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('DÉSIGNATION', 20, yPos + 5.5);
      doc.text('PÉRIODE', 110, yPos + 5.5);
      doc.text('MONTANT', pageWidth - 20, yPos + 5.5, { align: 'right' });

      yPos += 8;

      doc.setDrawColor(200, 200, 200);
      doc.setLineWidth(0.1);
      doc.line(15, yPos, pageWidth - 15, yPos);

      yPos += 7;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(30, 30, 30);
      doc.text(`Abonnement ${subscription.plan_name}`, 20, yPos);

      const startDate = new Date(subscription.start_date).toLocaleDateString('fr-FR');
      const endDate = new Date(subscription.end_date).toLocaleDateString('fr-FR');
      doc.text(`${startDate} - ${endDate}`, 110, yPos);

      const convertedPrice = convertPrice(subscription.price, 'GNF', currency);
      const priceText = `${Math.round(convertedPrice)} ${currency}`;
      doc.text(priceText, pageWidth - 20, yPos, { align: 'right' });

      yPos += 10;

      doc.line(15, yPos, pageWidth - 15, yPos);
      yPos += 10;

      doc.setFillColor(245, 247, 250);
      doc.rect(pageWidth - 80, yPos - 5, 65, 18, 'F');

      doc.setDrawColor(35, 98, 176);
      doc.setLineWidth(0.5);
      doc.rect(pageWidth - 80, yPos - 5, 65, 18);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(35, 98, 176);
      doc.text('TOTAL A PAYER', pageWidth - 75, yPos + 2);

      doc.setFontSize(11);
      doc.setTextColor(30, 30, 30);
      doc.text(priceText, pageWidth - 75, yPos + 9);

      yPos += 25;

      if (latestPayment) {
        doc.setFontSize(9);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 150, 0);
        doc.text('STATUT DU PAIEMENT', 15, yPos);

        doc.setFont('helvetica', 'normal');
        const paymentDate = latestPayment.payment_date || latestPayment.created_at;
        const statusText = latestPayment.status === 'completed' ? 'PAYÉ' : latestPayment.status.toUpperCase();
        doc.text(`${statusText} - ${new Date(paymentDate).toLocaleDateString('fr-FR')}`, 15, yPos + 5);

        if (latestPayment.transaction_id) {
          doc.text(`Transaction: ${latestPayment.transaction_id}`, 15, yPos + 10);
        }

        yPos += 20;
      }

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(100, 100, 100);
      doc.text('Cette facture est générée automatiquement par le système Lengo 360.', 15, pageHeight - 30);
      doc.text('Pour toute question, contactez notre support: support@lengo360.com', 15, pageHeight - 25);

      doc.setFontSize(7);
      doc.setTextColor(150, 150, 150);
      doc.text('Lengo 360 - Solution complète de gestion d\'entreprise', pageWidth / 2, pageHeight - 15, { align: 'center' });

      doc.save(`Facture-Abonnement-${invoiceNumber}.pdf`);
    } catch (error) {
      alert('Erreur lors de la génération de la facture');
    }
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
    );
  }

  const daysRemaining = getDaysRemaining();
  const isExpiringSoon = daysRemaining <= 7 && subscription.status === 'active';

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <h2 className="text-2xl font-bold text-gray-900">Mon Abonnement</h2>
        <button
          onClick={loadSubscriptionData}
          className="flex items-center gap-2 px-4 py-2 text-gray-600 hover:text-gray-900 transition-colors"
        >
          <RefreshCw size={20} />
          Actualiser
        </button>
      </div>

      {checkingPayment && (
        <div className="bg-blue-50 border-l-4 border-blue-500 p-4 rounded-r-lg">
          <div className="flex items-center gap-3">
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-600"></div>
            <div>
              <p className="font-semibold text-blue-900">Vérification du paiement en cours...</p>
              <p className="text-sm text-blue-700">Veuillez confirmer le paiement sur votre téléphone</p>
            </div>
          </div>
        </div>
      )}

      {subscription.status === 'active' && !subscription.auto_renew && (
        <div className="bg-yellow-50 border-l-4 border-yellow-500 p-4 rounded-r-lg">
          <div className="flex items-start gap-3">
            <AlertCircle className="text-yellow-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-semibold text-yellow-900">
                Annulation programmée
              </h3>
              <p className="text-sm text-yellow-800">
                Votre abonnement restera actif jusqu'au {new Date(subscription.end_date).toLocaleDateString('fr-FR')}.
                Le renouvellement automatique a été désactivé. Vous pouvez le réactiver à tout moment.
              </p>
            </div>
          </div>
        </div>
      )}

      {isExpiringSoon && subscription.auto_renew && (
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
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  {subscription.plan_name}
                </h3>
                <div className="flex items-center gap-2 flex-wrap">
                  {getStatusBadge(subscription.status)}
                  <span className={`text-xs px-2 py-1 rounded ${subscription.auto_renew ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-700'}`}>
                    Renouvellement auto: {subscription.auto_renew ? 'Activé' : 'Désactivé'}
                  </span>
                </div>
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
                <h4 className="font-semibold text-gray-900 mb-3">
                  Limites de l'Abonnement
                </h4>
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
                  <h4 className="font-semibold text-gray-900 mb-3">
                    Fonctionnalités Incluses
                  </h4>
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
                          {new Date(payment.payment_date || payment.created_at || '').toLocaleDateString('fr-FR')}
                        </td>
                        <td className="py-3 px-4 text-sm font-medium text-gray-900">
                          {(typeof payment.amount === 'string' ? parseFloat(payment.amount) : payment.amount).toLocaleString('fr-FR')} {currency}
                        </td>
                        <td className="py-3 px-4 text-sm text-gray-600">
                          {formatPaymentMethod(payment.payment_method)}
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
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h3 className="font-semibold text-gray-900 mb-4">Actions Rapides</h3>
            <div className="space-y-3">
              <button
                onClick={() => setShowUpgradeModal(true)}
                className="w-full flex items-center justify-center gap-2 bg-gradient-to-r from-blue-600 to-purple-600 text-white px-4 py-3 rounded-lg hover:from-blue-700 hover:to-purple-700 transition-all shadow-md"
              >
                <TrendingUp size={20} />
                Upgrader Mon Abonnement
              </button>

              <button
                onClick={() => setShowPaymentModal(true)}
                className="w-full flex items-center justify-center gap-2 bg-blue-600 text-white px-4 py-3 rounded-lg hover:bg-blue-700 transition-colors"
              >
                <CreditCard size={20} />
                Renouveler Maintenant
              </button>

              <button
                onClick={generateSubscriptionInvoice}
                className="w-full flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-4 py-3 rounded-lg hover:bg-gray-200 transition-colors"
              >
                <Download size={20} />
                Télécharger la Facture
              </button>

              {subscription.status === 'active' && subscription.auto_renew === true && (
                <button
                  onClick={handleCancelSubscription}
                  disabled={processing}
                  className="w-full flex items-center justify-center gap-2 bg-red-50 text-red-600 px-4 py-3 rounded-lg hover:bg-red-100 transition-colors border border-red-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <XCircle size={20} />
                  {processing ? 'Annulation...' : 'Annuler Mon Abonnement'}
                </button>
              )}

              {subscription.status === 'active' && subscription.auto_renew !== true && (
                <div className="text-xs text-gray-500 p-2 bg-gray-50 rounded">
                  Auto-renewal: {subscription.auto_renew === false ? 'Désactivé' : 'Non défini'}
                </div>
              )}

              {subscription.status === 'active' && !subscription.auto_renew && (
                <button
                  onClick={async () => {
                    if (!confirm('Voulez-vous réactiver le renouvellement automatique de votre abonnement?')) return;

                    try {
                      setProcessing(true);
                      const { data: profile } = await supabase
                        .from('profiles')
                        .select('company_id')
                        .eq('id', user.id)
                        .maybeSingle();

                      if (!profile?.company_id) {
                        throw new Error('Entreprise introuvable');
                      }

                      const { error } = await supabase
                        .from('company_subscriptions')
                        .update({ auto_renew: true })
                        .eq('id', subscription.id)
                        .eq('company_id', profile.company_id);

                      if (error) throw error;

                      await supabase.from('subscription_history').insert({
                        subscription_id: subscription.id,
                        action: 'reactivated',
                        old_status: subscription.status,
                        new_status: subscription.status,
                        notes: 'Renouvellement automatique réactivé par l\'utilisateur'
                      });

                      alert('Le renouvellement automatique a été réactivé!');
                      await loadSubscriptionData();
                    } catch (error: any) {
                      alert(error.message || 'Erreur lors de la réactivation');
                    } finally {
                      setProcessing(false);
                    }
                  }}
                  disabled={processing}
                  className="w-full flex items-center justify-center gap-2 bg-green-50 text-green-600 px-4 py-3 rounded-lg hover:bg-green-100 transition-colors border border-green-200 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  <RefreshCw size={20} />
                  {processing ? 'Réactivation...' : 'Réactiver le Renouvellement'}
                </button>
              )}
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
        </div>
      </div>

      {showPaymentModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50 overflow-y-auto">
          <div className="bg-white rounded-xl shadow-xl max-w-4xl w-full my-8 overflow-hidden">
            <div className="px-8 py-6" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-2xl font-bold text-white">
                Upgrade l'Abonnement
              </h3>
            </div>

            <div className="p-8 grid lg:grid-cols-2 gap-6">
              <div className="lg:col-span-2">
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200 mb-4">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="text-sm font-medium text-gray-700">Méthodes de paiement disponibles:</div>
                    {country !== 'Maroc' && country !== 'Morocco' && (
                      <>
                        <span className="px-3 py-1 bg-white border border-orange-300 text-orange-700 rounded-full text-xs font-medium">
                          Orange Money
                        </span>
                        <span className="px-3 py-1 bg-white border border-yellow-300 text-yellow-700 rounded-full text-xs font-medium">
                          MTN Mobile Money
                        </span>
                      </>
                    )}
                    <span className="px-3 py-1 bg-white border border-blue-300 text-blue-700 rounded-full text-xs font-medium">
                      Carte bancaire
                    </span>
                  </div>
                </div>

                {country !== 'Maroc' && country !== 'Morocco' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Numéro de Téléphone
                    </label>
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, '').substring(0, 9))}
                      placeholder="620124578"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      maxLength={9}
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Saisissez votre numéro (9 chiffres, ex: 620124578)
                    </p>
                  </div>
                )}
              </div>

              <div className="bg-gray-50 rounded-lg p-6">
                {selectedPlan ? (
                  <>
                    <div className="mb-3 pb-3 border-b border-gray-200">
                      <p className="text-sm text-blue-600 font-medium mb-2">
                        Upgrade vers: {selectedPlan.name}
                      </p>
                      <div className="space-y-1 text-xs text-gray-600">
                        <div className="flex justify-between">
                          <span>Plan actuel ({subscription.plan_name}):</span>
                          <span>{convertPrice(subscription.price, 'GNF', currency).toLocaleString('fr-FR')} {currency}/mois</span>
                        </div>
                        <div className="flex justify-between">
                          <span>Nouveau plan ({selectedPlan.name}):</span>
                          <span>{convertPrice(parseFloat(selectedPlan.price_monthly), 'GNF', currency).toLocaleString('fr-FR')} {currency}/mois</span>
                        </div>
                        <div className="flex justify-between text-green-600 font-medium">
                          <span>Différence au prorata ({getDaysRemaining()} jours):</span>
                          <span>{convertPrice(calculateProratedAmount(), 'GNF', currency).toLocaleString('fr-FR')} {currency}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-gray-600 font-medium">Montant à payer aujourd'hui</span>
                      <span className="text-2xl font-bold text-blue-600">
                        {calculateProratedAmount().toLocaleString('fr-FR')} {currency}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500 mt-2">
                      Vous ne payez que la différence pour les jours restants
                    </p>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between items-center mb-2">
                      <span className="text-gray-600">Montant à payer</span>
                      <span className="text-2xl font-bold text-blue-600">
                        {convertPrice(subscription.price, 'GNF', currency).toLocaleString('fr-FR')} {currency}
                      </span>
                    </div>
                    <p className="text-xs text-gray-500">
                      Abonnement mensuel - {subscription.plan_name}
                    </p>
                  </>
                )}
              </div>

              <div className="lg:col-span-2 flex gap-3">
                <button
                  onClick={() => {
                    setShowPaymentModal(false);
                    setSelectedPlan(null);
                  }}
                  disabled={processing}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={handleRenewSubscription}
                  disabled={processing || !phoneNumber}
                  className="flex-1 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {processing ? 'Traitement...' : 'Payer'}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showUpgradeModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div>
                <h2 className="text-2xl font-bold text-gray-900">Upgrader Mon Abonnement</h2>
                <p className="text-sm text-gray-600 mt-1">
                  Plan actuel : <span className="font-semibold text-blue-600">{subscription?.plan_name}</span>
                </p>
              </div>
              <button
                onClick={() => setShowUpgradeModal(false)}
                className="text-gray-500 hover:text-gray-700"
              >
                <XCircle size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {availablePlans.map((plan) => {
                  const isCurrentPlan = subscription?.plan_id === plan.id;
                  const monthlyPrice = parseFloat(plan.price_monthly);
                  const yearlyPrice = parseFloat(plan.price_yearly);

                  return (
                    <div
                      key={plan.id}
                      className={`relative rounded-xl border-2 p-6 transition-all ${
                        isCurrentPlan
                          ? 'border-blue-600 bg-blue-50'
                          : 'border-gray-200 hover:border-blue-300'
                      }`}
                    >
                      {isCurrentPlan && (
                        <div className="absolute -top-3 left-1/2 transform -translate-x-1/2">
                          <span className="bg-blue-600 text-white px-4 py-1 rounded-full text-sm font-semibold">
                            Plan Actuel
                          </span>
                        </div>
                      )}

                      <div className="text-center mb-6">
                        <h3 className="text-2xl font-bold text-gray-900 mb-2">{plan.name}</h3>
                        <div className="space-y-2">
                          <div>
                            <span className="text-3xl font-bold text-blue-600">
                              {monthlyPrice.toLocaleString('fr-FR')}
                            </span>
                            <span className="text-gray-600"> {currency}/mois</span>
                          </div>
                          <div className="text-sm text-gray-500">
                            ou {yearlyPrice.toLocaleString('fr-FR')} {currency}/an
                          </div>
                        </div>
                      </div>

                      <div className="space-y-3 mb-6">
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle size={16} className="text-green-600" />
                          <span className="text-gray-700">
                            {plan.max_users === -1 ? 'Utilisateurs illimités' : `${plan.max_users} utilisateurs`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle size={16} className="text-green-600" />
                          <span className="text-gray-700">
                            {plan.max_projects === -1 ? 'Projets illimités' : `${plan.max_projects} projets`}
                          </span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <CheckCircle size={16} className="text-green-600" />
                          <span className="text-gray-700">
                            {plan.max_storage_gb === -1 ? 'Stockage illimité' : `${plan.max_storage_gb} GB de stockage`}
                          </span>
                        </div>
                        {plan.features && plan.features.length > 0 && (
                          <>
                            {plan.features.slice(0, 5).map((feature, idx) => (
                              <div key={idx} className="flex items-center gap-2 text-sm">
                                <CheckCircle size={16} className="text-green-600" />
                                <span className="text-gray-700">{feature}</span>
                              </div>
                            ))}
                          </>
                        )}
                      </div>

                      <button
                        onClick={() => {
                          if (!isCurrentPlan) {
                            setSelectedPlan(plan);
                            setShowUpgradeModal(false);
                            setShowPaymentModal(true);
                          }
                        }}
                        disabled={isCurrentPlan}
                        className={`w-full py-3 rounded-lg font-semibold transition-colors ${
                          isCurrentPlan
                            ? 'bg-gray-200 text-gray-500 cursor-not-allowed'
                            : 'bg-blue-600 text-white hover:bg-blue-700'
                        }`}
                      >
                        {isCurrentPlan ? 'Plan Actuel' : 'Choisir ce Plan'}
                      </button>
                    </div>
                  );
                })}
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
    </div>
  );
}
