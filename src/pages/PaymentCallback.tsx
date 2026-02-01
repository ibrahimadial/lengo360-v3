import { useEffect, useState } from 'react';
import { Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';

export default function PaymentCallback() {
  const [checking, setChecking] = useState(true);
  const [message, setMessage] = useState('Vérification du statut de votre paiement...');

  useEffect(() => {
    checkPaymentStatus();
  }, []);

  const checkPaymentStatus = async () => {
    try {
      const urlParams = new URLSearchParams(window.location.search);
      let pay_id = urlParams.get('pay_id') || urlParams.get('transaction') || urlParams.get('id');
      const invoice_id = urlParams.get('invoice_id');
      const status = urlParams.get('status');

      if (!pay_id) {
        const storageKeys = Object.keys(localStorage);
        const paymentKeys = storageKeys.filter(key => key.startsWith('payment_'));

        if (paymentKeys.length > 0) {
          const latestKey = paymentKeys.sort((a, b) => {
            const aData = JSON.parse(localStorage.getItem(a) || '{}');
            const bData = JSON.parse(localStorage.getItem(b) || '{}');
            return (bData.timestamp || 0) - (aData.timestamp || 0);
          })[0];

          const paymentData = JSON.parse(localStorage.getItem(latestKey) || '{}');
          pay_id = paymentData.pay_id;

          if (pay_id) {
            localStorage.removeItem(latestKey);
          }
        }
      }

      if (!pay_id && invoice_id) {
        setMessage('Récupération des informations de paiement...');

        const { data: paymentLink, error } = await supabase
          .from('invoice_payment_links')
          .select('*')
          .eq('invoice_id', invoice_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (paymentLink?.pay_id) {
          pay_id = paymentLink.pay_id;
        } else {

          const { data: allLinks, error: allError } = await supabase
            .from('invoice_payment_links')
            .select('*')
            .limit(5);

        }
      }

      if (!pay_id) {
        window.location.href = '/payment-failure?message=' + encodeURIComponent('ID de transaction manquant');
        return;
      }

      setMessage('Vérification du statut du paiement auprès de Lengo Pay...');

      await new Promise(resolve => setTimeout(resolve, 2000));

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

      const result = await response.json();

      if (!response.ok) {
        window.location.href = '/payment-failure?message=' + encodeURIComponent(result.error || 'Erreur de vérification');
        return;
      }

      if (result.type === 'invoice') {
        const linkStatus = result.payment_link_status;

        if (linkStatus === 'success') {
          const successUrl = new URL('/payment-success', window.location.origin);
          successUrl.searchParams.set('pay_id', pay_id);
          successUrl.searchParams.set('amount', result.invoice.total_amount.toString());
          successUrl.searchParams.set('type', 'invoice');
          successUrl.searchParams.set('reference', result.invoice.invoice_number || '');
          successUrl.searchParams.set('invoice_id', result.invoice.id);
          window.location.href = successUrl.toString();
          return;
        } else if (linkStatus === 'failed') {
          const failureUrl = new URL('/payment-failure', window.location.origin);
          failureUrl.searchParams.set('pay_id', pay_id);
          failureUrl.searchParams.set('amount', result.invoice.total_amount.toString());
          failureUrl.searchParams.set('type', 'invoice');
          failureUrl.searchParams.set('reference', result.invoice.invoice_number || '');
          failureUrl.searchParams.set('invoice_id', result.invoice.id);
          failureUrl.searchParams.set('message', 'Le paiement a échoué. Veuillez réessayer.');
          window.location.href = failureUrl.toString();
          return;
        }
      } else if (result.type === 'subscription') {
        if (result.payment_status === 'completed') {
          const successUrl = new URL('/payment-success', window.location.origin);
          successUrl.searchParams.set('pay_id', pay_id);
          successUrl.searchParams.set('type', 'subscription');
          window.location.href = successUrl.toString();
          return;
        } else if (result.payment_status === 'failed') {
          const failureUrl = new URL('/payment-failure', window.location.origin);
          failureUrl.searchParams.set('pay_id', pay_id);
          failureUrl.searchParams.set('type', 'subscription');
          failureUrl.searchParams.set('message', 'Le paiement de l\'abonnement a échoué.');
          failureUrl.searchParams.set('subscription_id', result.subscription_id || '');
          window.location.href = failureUrl.toString();
          return;
        }
      }

      setMessage('Le paiement est en cours de traitement. Veuillez patienter...');
      setTimeout(() => {
        window.location.href = '/dashboard';
      }, 3000);
    } catch (error) {
      setMessage('Une erreur est survenue lors de la vérification du paiement.');
      setTimeout(() => {
        window.location.href = '/payment-failure?message=' + encodeURIComponent('Erreur de vérification');
      }, 2000);
    } finally {
      setChecking(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-cyan-50 flex items-center justify-center p-4">
      <div className="max-w-md w-full">
        <div className="bg-white rounded-2xl shadow-2xl overflow-hidden border border-blue-100 p-8">
          <div className="text-center">
            <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-6">
              <Loader className="text-blue-600 animate-spin" size={40} />
            </div>

            <h1 className="text-2xl font-bold text-gray-900 mb-3">
              Vérification en cours
            </h1>

            <p className="text-gray-600 mb-6">
              {message}
            </p>

            <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
              <p className="text-sm text-blue-900">
                Veuillez ne pas fermer cette page. Vous serez redirigé automatiquement.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
