import { useState } from 'react';
import { Link2, Mail, MessageSquare, Copy, Check, Loader2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { formatCurrency } from '../../utils/formatCurrency';

interface PaymentLinkGeneratorProps {
  invoice: any;
  onClose: () => void;
  onSuccess: () => void;
}

export default function PaymentLinkGenerator({ invoice, onClose, onSuccess }: PaymentLinkGeneratorProps) {
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(false);
  const [paymentUrl, setPaymentUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [sendingEmail, setSendingEmail] = useState(false);
  const [sendingSms, setSendingSms] = useState(false);

  const generatePaymentLink = async () => {
    setLoading(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const amountDue = invoice.amount_due || invoice.total_amount;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/generate-payment-link`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            invoice_id: invoice.id,
            amount: parseFloat(amountDue),
            currency: invoice.currency || '{currency}',
            return_url: `${window.location.origin}/payment-callback`,
          }),
        }
      );

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || 'Failed to generate payment link');
      }

      setPaymentUrl(data.payment_url);

      localStorage.setItem(`payment_${invoice.id}`, JSON.stringify({
        pay_id: data.pay_id,
        invoice_id: invoice.id,
        amount: parseFloat(amountDue),
        timestamp: Date.now()
      }));

      alert('Lien de paiement généré avec succès!');
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la génération du lien de paiement');
    } finally {
      setLoading(false);
    }
  };

  const copyToClipboard = async () => {
    if (!paymentUrl) return;

    try {
      await navigator.clipboard.writeText(paymentUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (error) {
    }
  };

  const sendViaEmail = async () => {
    if (!paymentUrl) return;

    setSendingEmail(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const customerName = invoice.customer?.company_name || invoice.customer?.name || 'Client';

      const emailBody = `
Bonjour ${customerName},

Veuillez trouver ci-dessous le lien de paiement pour votre facture ${invoice.invoice_number} :

Montant à payer : ${invoice.amount_due || invoice.total_amount} ${invoice.currency || '{currency}'}

Lien de paiement : ${paymentUrl}

Ce lien vous permettra de régler votre facture en toute sécurité via Lengo Pay.

Cordialement
      `.trim();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-test-email`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            to: invoice.customer.email,
            subject: `Lien de paiement - Facture ${invoice.invoice_number}`,
            body: emailBody,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to send email');
      }

      alert('Email envoyé avec succès!');
      onSuccess();
    } catch (error: any) {
      alert('Erreur lors de l\'envoi de l\'email');
    } finally {
      setSendingEmail(false);
    }
  };

  const sendViaSms = async () => {
    if (!paymentUrl) return;

    setSendingSms(true);
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session) throw new Error('Not authenticated');

      const smsMessage = `Facture ${invoice.invoice_number}: Montant ${invoice.amount_due || invoice.total_amount} ${invoice.currency || '{currency}'}. Payer ici: ${paymentUrl}`;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-invoice-sms`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Bearer ${session.access_token}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify({
            phone: invoice.customer.phone || invoice.customer.mobile,
            message: smsMessage,
          }),
        }
      );

      if (!response.ok) {
        throw new Error('Failed to send SMS');
      }

      alert('SMS envoyé avec succès!');
      onSuccess();
    } catch (error: any) {
      alert('Erreur lors de l\'envoi du SMS');
    } finally {
      setSendingSms(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
        <div className="border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-gray-900">Générer un lien de paiement</h3>
            <p className="text-sm text-gray-600">Facture {invoice.invoice_number}</p>
          </div>
          <button onClick={onClose} className="text-gray-500 hover:text-gray-700">
            <X size={24} />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <h4 className="font-semibold text-gray-900 mb-2">Détails de la facture</h4>
            <div className="space-y-1 text-sm">
              <p><span className="text-gray-600">Client:</span> <span className="font-medium">{invoice.customer?.name || invoice.customer?.company_name}</span></p>
              <p><span className="text-gray-600">Montant total:</span> <span className="font-medium">{formatCurrency(invoice.total_amount || 0, invoice.currency || currency || 'GNF')}</span></p>
              <p><span className="text-gray-600">Montant dû:</span> <span className="font-medium text-blue-600">{formatCurrency(invoice.amount_due || invoice.total_amount || 0, invoice.currency || currency || 'GNF')}</span></p>
            </div>
          </div>

          {!paymentUrl ? (
            <button
              onClick={generatePaymentLink}
              disabled={loading}
              className="w-full px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
            >
              {loading ? (
                <>
                  <Loader2 className="animate-spin" size={20} />
                  Génération en cours...
                </>
              ) : (
                <>
                  <Link2 size={20} />
                  Générer le lien de paiement
                </>
              )}
            </button>
          ) : (
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Lien de paiement généré</label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    value={paymentUrl}
                    readOnly
                    className="flex-1 px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-sm"
                  />
                  <button
                    onClick={copyToClipboard}
                    className="px-4 py-2 bg-gray-900 text-white rounded-lg hover:bg-gray-800 transition-colors flex items-center gap-2"
                  >
                    {copied ? <Check size={18} /> : <Copy size={18} />}
                    {copied ? 'Copié!' : 'Copier'}
                  </button>
                </div>
              </div>

              <div className="border-t pt-4">
                <h4 className="text-sm font-semibold text-gray-700 mb-3">Envoyer le lien au client</h4>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    onClick={sendViaEmail}
                    disabled={sendingEmail || !invoice.customer?.email}
                    className="px-4 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
                  >
                    {sendingEmail ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Envoi...
                      </>
                    ) : (
                      <>
                        <Mail size={18} />
                        Par Email
                      </>
                    )}
                  </button>

                  <button
                    onClick={sendViaSms}
                    disabled={sendingSms || (!invoice.customer?.phone && !invoice.customer?.mobile)}
                    className="px-4 py-3 bg-orange-600 text-white rounded-lg hover:bg-orange-700 disabled:bg-gray-400 transition-colors flex items-center justify-center gap-2"
                  >
                    {sendingSms ? (
                      <>
                        <Loader2 className="animate-spin" size={18} />
                        Envoi...
                      </>
                    ) : (
                      <>
                        <MessageSquare size={18} />
                        Par SMS
                      </>
                    )}
                  </button>
                </div>
                {!invoice.customer?.email && !invoice.customer?.phone && !invoice.customer?.mobile && (
                  <p className="text-sm text-amber-600 mt-2">
                    Aucun email ni téléphone configuré pour ce client
                  </p>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="bg-gray-50 border-t border-gray-200 px-6 py-4 flex justify-end gap-3">
          <button
            onClick={onClose}
            className="px-4 py-2 border border-gray-300 rounded-lg text-gray-700 hover:bg-gray-100 transition-colors"
          >
            Fermer
          </button>
        </div>
      </div>
    </div>
  );
}
