import { useEffect, useState } from 'react';
import { XCircle, RotateCw, Home, Phone, Mail, FileText, AlertTriangle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';

export default function PaymentFailure() {
  const { currency } = useCompanyCurrency();
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);

  useEffect(() => {
    const loadPaymentInfo = async () => {
      const urlParams = new URLSearchParams(window.location.search);
      let pay_id = urlParams.get('pay_id') || urlParams.get('transaction');
      const amount = urlParams.get('amount');
      const type = urlParams.get('type');
      const reference = urlParams.get('reference');
      const message = urlParams.get('message');
      let invoice_id = urlParams.get('invoice_id');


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
          if (!invoice_id) {
            invoice_id = paymentData.invoice_id;
          }

          if (pay_id) {
          }
        }
      }

      if (!pay_id && invoice_id) {
        try {
          const { data: paymentLink } = await supabase
            .from('invoice_payment_links')
            .select('pay_id')
            .eq('invoice_id', invoice_id)
            .order('created_at', { ascending: false })
            .limit(1)
            .maybeSingle();

          if (paymentLink?.pay_id) {
            pay_id = paymentLink.pay_id;
          }
        } catch (error) {
        }
      }

      if (pay_id && !invoice_id) {
        try {
          const { data: paymentLink } = await supabase
            .from('invoice_payment_links')
            .select('invoice_id')
            .eq('pay_id', pay_id)
            .maybeSingle();

          if (paymentLink) {
            invoice_id = paymentLink.invoice_id;
          }
        } catch (error) {
        }
      }


      setPaymentDetails({
        pay_id,
        amount,
        type: type || 'invoice',
        reference,
        invoice_id,
        message: message || 'Le paiement a échoué. Veuillez réessayer.',
        date: new Date().toLocaleString('fr-FR', {
          day: '2-digit',
          month: 'long',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
        }),
      });

      if (invoice_id) {
        loadInvoiceDetails(invoice_id);
      }
    };

    loadPaymentInfo();
  }, []);

  const loadInvoiceDetails = async (invoiceId: string) => {
    try {
      const { data: invoiceData } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', invoiceId)
        .maybeSingle();

      if (invoiceData) {
        setInvoice(invoiceData);

        const [{ data: settings }, { data: company }] = await Promise.all([
          supabase
            .from('company_settings')
            .select('*')
            .eq('company_id', invoiceData.company_id)
            .maybeSingle(),
          supabase
            .from('companies')
            .select('*')
            .eq('id', invoiceData.company_id)
            .maybeSingle()
        ]);

        setCompanySettings({ ...settings, ...company });
      }
    } catch (error) {
    }
  };

  const handleRetry = () => {

    if (paymentDetails?.invoice_id) {
      window.location.href = `/pay-invoice/${paymentDetails.invoice_id}`;
    } else if (paymentDetails?.type === 'subscription') {
      window.location.href = '/my-subscription';
    } else {
      window.location.href = '/';
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-red-50 via-white to-orange-50 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full animate-fade-in">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-red-100">
          <div className="bg-gradient-to-r from-red-500 to-orange-500 px-6 py-5 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.3),transparent)]"></div>
            <div className="relative">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-white rounded-full mb-2 shadow-lg">
                <XCircle className="text-red-500" size={32} strokeWidth={2.5} />
              </div>
              <h1 className="text-xl font-bold text-white mb-0.5">Paiement Échoué</h1>
              <p className="text-sm text-red-50">Une erreur s'est produite</p>
            </div>
          </div>

          <div className="p-6">
            {paymentDetails && (
              <div className="space-y-5">
                <div className="bg-red-50 border-l-4 border-red-500 rounded-r-lg p-4">
                  <div className="flex items-start gap-2">
                    <AlertTriangle className="text-red-500 flex-shrink-0 mt-0.5" size={18} />
                    <p className="text-red-900 text-sm font-medium">
                      {paymentDetails.message}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                    <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <FileText size={16} className="text-gray-600" />
                      Détails de la Transaction
                    </h2>
                    <div className="space-y-2">
                      {paymentDetails.amount && (
                        <div className="flex justify-between items-center py-1.5 border-b border-gray-200">
                          <span className="text-sm text-gray-600">Montant</span>
                          <span className="text-lg font-bold text-gray-900">
                            {parseFloat(paymentDetails.amount).toLocaleString('fr-FR')} {currency}
                          </span>
                        </div>
                      )}
                      {paymentDetails.type && (
                        <div className="flex justify-between items-center py-1.5 border-b border-gray-200">
                          <span className="text-sm text-gray-600">Type</span>
                          <span className="text-sm font-medium text-gray-900">
                            {paymentDetails.type === 'invoice' ? 'Facture' : 'Abonnement'}
                          </span>
                        </div>
                      )}
                      {paymentDetails.reference && (
                        <div className="flex justify-between items-center py-1.5 border-b border-gray-200">
                          <span className="text-sm text-gray-600">Référence</span>
                          <span className="text-xs font-mono text-gray-900">
                            {paymentDetails.reference}
                          </span>
                        </div>
                      )}
                      <div className="flex justify-between items-center py-1.5">
                        <span className="text-sm text-gray-600">Date</span>
                        <span className="text-sm font-medium text-gray-900">
                          {paymentDetails.date}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="bg-amber-50 border border-amber-200 rounded-xl p-4">
                    <h3 className="text-sm font-semibold text-amber-900 mb-3 flex items-center gap-2">
                      <AlertTriangle size={16} className="text-amber-600" />
                      Causes Possibles
                    </h3>
                    <ul className="text-xs text-amber-800 space-y-1.5">
                      <li className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>Solde insuffisant</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>Numéro incorrect</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>Transaction annulée</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>Délai dépassé</span>
                      </li>
                      <li className="flex items-start gap-2">
                        <span className="text-amber-500 font-bold">•</span>
                        <span>Problème réseau</span>
                      </li>
                    </ul>
                  </div>
                </div>

                <div className="bg-blue-50 border-l-4 border-blue-500 rounded-r-lg p-4">
                  <h3 className="text-sm font-bold text-blue-900 mb-3">Informations de Débogage</h3>
                  <div className="space-y-2 text-xs font-mono">
                    <div className="bg-white p-2 rounded border border-blue-200">
                      <strong className="text-blue-700">ID Transaction (pay_id):</strong>
                      <div className="text-gray-900 break-all">
                        {paymentDetails.pay_id ? (
                          <span className="text-green-600">{paymentDetails.pay_id}</span>
                        ) : (
                          <span className="text-amber-600">Non disponible - Paiement non initié ou annulé avant génération</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded border border-blue-200">
                      <strong className="text-blue-700">ID Facture:</strong>
                      <div className="text-gray-900 break-all">
                        {paymentDetails.invoice_id ? (
                          <span className="text-green-600">{paymentDetails.invoice_id}</span>
                        ) : (
                          <span className="text-red-600">Non trouvé</span>
                        )}
                      </div>
                    </div>
                    <div className="bg-white p-2 rounded border border-blue-200">
                      <strong className="text-blue-700">Type de paiement:</strong>
                      <div className="text-gray-900">{paymentDetails.type === 'invoice' ? 'Facture' : paymentDetails.type === 'subscription' ? 'Abonnement' : 'Inconnu'}</div>
                    </div>
                    <div className="bg-white p-2 rounded border border-blue-200">
                      <strong className="text-blue-700">URL de redirection après retry:</strong>
                      <div className="text-gray-900 break-all text-blue-600">
                        {paymentDetails.invoice_id
                          ? `/pay-invoice/${paymentDetails.invoice_id}`
                          : paymentDetails.type === 'subscription'
                            ? '/my-subscription'
                            : '/'}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="flex flex-col sm:flex-row gap-3">
                  <button
                    onClick={handleRetry}
                    className="flex-1 flex items-center justify-center gap-2 bg-gradient-to-r from-red-500 to-orange-500 text-white px-5 py-3 rounded-lg hover:from-red-600 hover:to-orange-600 transition-all duration-200 font-medium shadow-lg shadow-red-500/30"
                  >
                    <RotateCw size={18} />
                    Réessayer
                  </button>
                  <button
                    onClick={() => window.location.href = '/'}
                    className="flex-1 flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-5 py-3 rounded-lg hover:bg-gray-200 transition-all duration-200 font-medium border border-gray-300"
                  >
                    <Home size={18} />
                    Essayer Lengo 360 gratuitement
                  </button>
                </div>

                {companySettings && (companySettings.email || companySettings.phone) && (
                  <div className="border-t border-gray-200 pt-4">
                    <h3 className="text-sm font-semibold text-gray-900 mb-3 flex items-center gap-2">
                      <Phone size={16} className="text-gray-600" />
                      Besoin d'Aide ?
                    </h3>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {companySettings.email && (
                        <a
                          href={`mailto:${companySettings.email}`}
                          className="flex items-center gap-3 p-3 bg-blue-50 rounded-lg hover:bg-blue-100 transition-all duration-200 border border-blue-200 group"
                        >
                          <div className="flex items-center justify-center w-10 h-10 bg-blue-500 rounded-full shadow-sm group-hover:scale-110 transition-transform">
                            <Mail className="text-white" size={18} />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-gray-900">Email</div>
                            <div className="text-xs text-blue-600">{companySettings.email}</div>
                          </div>
                        </a>
                      )}
                      {companySettings.phone && (
                        <a
                          href={`tel:${companySettings.phone}`}
                          className="flex items-center gap-3 p-3 bg-green-50 rounded-lg hover:bg-green-100 transition-all duration-200 border border-green-200 group"
                        >
                          <div className="flex items-center justify-center w-10 h-10 bg-green-500 rounded-full shadow-sm group-hover:scale-110 transition-transform">
                            <Phone className="text-white" size={18} />
                          </div>
                          <div>
                            <div className="text-xs font-semibold text-gray-900">Téléphone</div>
                            <div className="text-xs text-green-600">{companySettings.phone}</div>
                          </div>
                        </a>
                      )}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        <div className="text-center mt-4">
          <p className="text-xs text-gray-600">
            Vos données de paiement sont sécurisées et protégées
          </p>
        </div>
      </div>
    </div>
  );
}
