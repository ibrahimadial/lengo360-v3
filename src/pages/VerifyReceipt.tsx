import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Loader, ShieldCheck, FileText, Calendar, CreditCard } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../utils/formatCurrency';

export default function VerifyReceipt() {
  const [payment, setPayment] = useState<any>(null);
  const [invoice, setInvoice] = useState<any>(null);
  const [company, setCompany] = useState<any>(null);
  const [customer, setCustomer] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const paymentId = window.location.pathname.split('/').pop();
    if (paymentId) {
      verifyReceipt(paymentId);
    }
  }, []);

  const verifyReceipt = async (paymentId: string) => {
    try {
      setLoading(true);

      const { data: paymentData, error: paymentError } = await supabase
        .from('payments')
        .select('*')
        .eq('id', paymentId)
        .maybeSingle();

      if (paymentError || !paymentData) {
        setError('Reçu introuvable ou invalide');
        setLoading(false);
        return;
      }

      setPayment(paymentData);

      const { data: invoiceData } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', paymentData.invoice_id)
        .maybeSingle();

      if (invoiceData) {
        setInvoice(invoiceData);

        const { data: companyData } = await supabase
          .from('companies')
          .select('*')
          .eq('id', invoiceData.company_id)
          .maybeSingle();

        const { data: customerData } = await supabase
          .from('customers')
          .select('*')
          .eq('id', invoiceData.customer_id)
          .maybeSingle();

        setCompany(companyData);
        setCustomer(customerData);
      }

      setLoading(false);
    } catch (error) {
      setError('Erreur lors de la vérification du reçu');
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-gray-50 to-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader className="animate-spin text-orange-500 mx-auto mb-4" size={48} />
          <p className="text-gray-600">Vérification en cours...</p>
        </div>
      </div>
    );
  }

  if (error || !payment) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-red-50 to-gray-100 flex items-center justify-center p-4">
        <div className="max-w-md w-full bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <XCircle className="text-red-600" size={32} />
          </div>
          <h1 className="text-2xl font-bold text-gray-900 mb-2">Reçu Non Valide</h1>
          <p className="text-gray-600 mb-6">{error}</p>
          <p className="text-sm text-gray-500">
            Ce reçu n'existe pas dans notre système ou a été supprimé.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 py-8 px-4">
      <div className="max-w-4xl mx-auto">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border-2 border-green-200">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 p-6 text-white">
            <div className="flex items-center justify-center mb-3">
              <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center">
                <ShieldCheck className="text-green-600" size={32} />
              </div>
            </div>
            <h1 className="text-3xl font-black text-center mb-2">Reçu Authentique</h1>
            <p className="text-center text-green-50 text-sm">
              Ce reçu a été vérifié et est valide
            </p>
          </div>

          <div className="p-8">
            <div className="bg-gradient-to-br from-orange-50 to-orange-100 rounded-xl p-6 mb-6 border-2 border-orange-200">
              <div className="flex items-center gap-3 mb-4">
                <FileText className="text-orange-600" size={24} />
                <h2 className="text-xl font-bold text-gray-900">Informations du Reçu</h2>
              </div>
              <div className="grid md:grid-cols-2 gap-4">
                <div>
                  <p className="text-sm text-gray-600 mb-1">Numéro de Reçu</p>
                  <p className="font-mono font-semibold text-gray-900">
                    {payment.id.substring(0, 8).toUpperCase()}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Date de Paiement</p>
                  <div className="flex items-center gap-2">
                    <Calendar size={16} className="text-gray-600" />
                    <p className="font-semibold text-gray-900">
                      {new Date(payment.payment_date).toLocaleDateString('fr-FR', {
                        day: '2-digit',
                        month: 'long',
                        year: 'numeric'
                      })}
                    </p>
                  </div>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Montant Payé</p>
                  <p className="text-2xl font-black text-green-600">
                    {formatCurrency(parseFloat(payment.amount), payment.currency)}
                  </p>
                </div>
                <div>
                  <p className="text-sm text-gray-600 mb-1">Méthode de Paiement</p>
                  <div className="flex items-center gap-2">
                    <CreditCard size={16} className="text-gray-600" />
                    <p className="font-semibold text-gray-900">
                      {payment.payment_method || 'Non spécifiée'}
                    </p>
                  </div>
                </div>
                {payment.verification_code && (
                  <div className="md:col-span-2">
                    <p className="text-sm text-gray-600 mb-1">Code de Vérification</p>
                    <p className="font-mono font-semibold text-gray-900 bg-white px-3 py-2 rounded border border-orange-300">
                      {payment.verification_code}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {company && (
              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <h3 className="font-bold text-gray-900 mb-3">Émetteur</h3>
                <div className="space-y-2 text-sm">
                  <p className="font-bold text-gray-900">{company.name}</p>
                  {company.address && <p className="text-gray-700">{company.address}</p>}
                  {company.phone && <p className="text-gray-700">Tél: {company.phone}</p>}
                  {company.email && <p className="text-gray-700">Email: {company.email}</p>}
                </div>
              </div>
            )}

            {customer && (
              <div className="bg-gray-50 rounded-xl p-6 mb-6">
                <h3 className="font-bold text-gray-900 mb-3">Bénéficiaire</h3>
                <div className="space-y-2 text-sm">
                  <p className="font-bold text-gray-900">
                    {customer.company_name || customer.contact_name}
                  </p>
                  {customer.address && <p className="text-gray-700">{customer.address}</p>}
                  {customer.phone && <p className="text-gray-700">Tél: {customer.phone}</p>}
                  {customer.email && <p className="text-gray-700">Email: {customer.email}</p>}
                </div>
              </div>
            )}

            {invoice && (
              <div className="bg-blue-50 rounded-xl p-6 border border-blue-200">
                <h3 className="font-bold text-gray-900 mb-3">Facture Associée</h3>
                <div className="grid md:grid-cols-2 gap-4 text-sm">
                  <div>
                    <p className="text-gray-600 mb-1">Numéro de Facture</p>
                    <p className="font-mono font-semibold text-gray-900">{invoice.invoice_number}</p>
                  </div>
                  <div>
                    <p className="text-gray-600 mb-1">Montant Total de la Facture</p>
                    <p className="font-semibold text-gray-900">
                      {formatCurrency(invoice.total, invoice.currency)}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <div className="mt-8 pt-6 border-t border-gray-200">
              <div className="flex items-center justify-center gap-2 text-green-600 mb-3">
                <CheckCircle size={20} />
                <p className="font-semibold">Paiement Confirmé</p>
              </div>
              <p className="text-center text-sm text-gray-600">
                Ce document a été généré automatiquement par Lengo360 et certifie que le paiement a été effectué avec succès.
              </p>
            </div>
          </div>

          <div className="bg-gray-50 px-8 py-4 border-t border-gray-200">
            <p className="text-center text-xs text-gray-500">
              Généré par Lengo360 - Plateforme de Gestion d'Entreprise
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
