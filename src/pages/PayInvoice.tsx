import { useEffect, useState } from 'react';
import { Loader2, FileText, CreditCard, Download, CheckCircle2, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { formatCurrency } from '../utils/formatCurrency';
import { generateInvoicePDF } from '../utils/invoicePDFGenerator';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';

interface Invoice {
  id: string;
  invoice_number: string;
  issue_date: string;
  due_date: string;
  subtotal: number;
  tax_amount: number;
  total_amount: number;
  amount_paid: number;
  status: string;
  company_id: string;
  customer_id: string;
  items: any[];
  notes?: string;
}

interface Customer {
  name: string;
  company_name?: string;
  contact_person?: string;
  email: string;
  phone: string;
  address: string;
  city?: string;
  postal_code?: string;
  country?: string;
  type?: string;
  tax_id?: string;
}

interface Company {
  name: string;
  logo_url?: string;
  address?: string;
  phone?: string;
  email?: string;
  country?: string;
}

interface CompanySettings {
  currency?: string;
  tax_id?: string;
  vat_number?: string;
  website?: string;
  address?: string;
  phone?: string;
  email?: string;
  company_name?: string;
}

interface PaymentSettings {
  lengo_pay_enabled?: boolean;
  lengo_pay_api_key?: string;
  lengo_pay_secret_key?: string;
  lengo_pay_license_key?: string;
  lengo_pay_website_id?: string;
  lengo_pay_base_url?: string;
}

export default function PayInvoice() {
  const { currency } = useCompanyCurrency();
  const [invoice, setInvoice] = useState<Invoice | null>(null);
  const [customer, setCustomer] = useState<Customer | null>(null);
  const [company, setCompany] = useState<Company | null>(null);
  const [companySettings, setCompanySettings] = useState<CompanySettings | null>(null);
  const [paymentSettings, setPaymentSettings] = useState<PaymentSettings | null>(null);
  const [paymentSchedules, setPaymentSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [paying, setPaying] = useState(false);
  const [downloading, setDownloading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);
  const [invoiceFooterText, setInvoiceFooterText] = useState<string>('By Lengo360');

  const invoiceId = window.location.pathname.split('/').pop();

  useEffect(() => {
    loadInvoiceData();
  }, [invoiceId]);

  const loadInvoiceData = async () => {
    try {
      setLoading(true);
      setError(null);

      // Load platform settings for invoice footer text
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('invoice_footer_text')
        .maybeSingle();

      if (platformSettings?.invoice_footer_text) {
        setInvoiceFooterText(platformSettings.invoice_footer_text);
      }

      const { data: invoiceData, error: invoiceError } = await supabase
        .from('invoices')
        .select(`
          *,
          items:invoice_items(
            id,
            name,
            description,
            quantity,
            unit_price,
            tax_rate,
            discount_rate,
            total,
            order_index
          )
        `)
        .eq('id', invoiceId)
        .order('order_index', { foreignTable: 'invoice_items', ascending: true })
        .maybeSingle();

      if (invoiceError || !invoiceData) {
        setError('Facture introuvable');
        return;
      }

      setInvoice(invoiceData);

      const [
        { data: customerData },
        { data: companyData },
        { data: settingsData },
        { data: paymentData },
        { data: schedulesData }
      ] = await Promise.all([
        supabase
          .from('customers')
          .select('*')
          .eq('id', invoiceData.customer_id)
          .maybeSingle(),
        supabase
          .from('companies')
          .select('*')
          .eq('id', invoiceData.company_id)
          .maybeSingle(),
        supabase
          .from('company_settings')
          .select('*')
          .eq('company_id', invoiceData.company_id)
          .maybeSingle(),
        supabase
          .from('payment_settings')
          .select('lengo_pay_enabled, lengo_pay_api_key, lengo_pay_secret_key, lengo_pay_license_key, lengo_pay_website_id, lengo_pay_base_url')
          .eq('company_id', invoiceData.company_id)
          .maybeSingle(),
        supabase
          .from('payment_schedules')
          .select('*')
          .eq('invoice_id', invoiceData.id)
          .order('installment_number')
      ]);

      setCustomer(customerData);
      setCompany(companyData);
      setCompanySettings(settingsData);
      setPaymentSettings(paymentData);
      setPaymentSchedules(schedulesData || []);

      // Load logo as base64
      if (companyData?.logo_url) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              setLogoUrl(dataUrl);
              setLogoDimensions({ width: img.width, height: img.height });
            }
          };
          img.onerror = () => {
                      };
          img.src = companyData.logo_url;
        } catch (error) {
                  }
      }

      // Load stamp as base64
      if (companyData?.stamp_url) {
        try {
          const img = new Image();
          img.crossOrigin = 'anonymous';
          img.onload = () => {
            const canvas = document.createElement('canvas');
            canvas.width = img.width;
            canvas.height = img.height;
            const ctx = canvas.getContext('2d');
            if (ctx) {
              ctx.drawImage(img, 0, 0);
              const dataUrl = canvas.toDataURL('image/png');
              setStampUrl(dataUrl);
              setStampDimensions({ width: img.width, height: img.height });
            }
          };
          img.onerror = () => {
                      };
          img.src = companyData.stamp_url;
        } catch (error) {
                  }
      }
    } catch (err) {
      setError('Erreur lors du chargement de la facture');
    } finally {
      setLoading(false);
    }
  };

  const handlePayment = async () => {
    if (!invoice || !paymentSettings) return;

    if (!paymentSettings.lengo_pay_enabled) {
      setError('Lengo Pay n\'est pas activé pour cette entreprise');
      return;
    }

    try {
      setPaying(true);
      setError(null);

      let amountToPay: number;
      let paymentScheduleId: string | undefined;

      // Check if invoice has payment schedules
      if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
        // Find the first unpaid schedule
        const unpaidSchedule = paymentSchedules.find(
          (schedule) => schedule.status === 'pending' || schedule.status === 'overdue'
        );

        if (!unpaidSchedule) {
          setError('Toutes les échéances ont déjà été payées');
          return;
        }

        amountToPay = unpaidSchedule.amount;
        paymentScheduleId = unpaidSchedule.id;
      } else {
        amountToPay = invoice.total_amount - (invoice.amount_paid || 0);
      }

      const currentUrl = window.location.origin;
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL || '';

      const requestBody: any = {
        invoice_id: invoice.id,
        amount: amountToPay,
        currency: companySettings?.currency || 'GNF',
        websiteid: paymentSettings.lengo_pay_website_id,
        licenseKey: paymentSettings.lengo_pay_license_key,
        return_url: `${currentUrl}/payment-success?invoice_id=${invoice.id}`,
        failure_url: `${currentUrl}/payment-failure?invoice_id=${invoice.id}`,
        callback_url: `${supabaseUrl}/functions/v1/lengo-pay-webhook`
      };

      // Add schedule ID if paying an installment
      if (paymentScheduleId) {
        requestBody.payment_schedule_id = paymentScheduleId;
      }

      const { data, error } = await supabase.functions.invoke('lengo-pay-payment/initiate', requestBody);

      if (error) throw error;

      if (data?.payment_url || data?.url) {
        window.location.href = data.payment_url || data.url;
      } else {
        throw new Error('URL de paiement non reçue');
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'initialisation du paiement');
    } finally {
      setPaying(false);
    }
  };

  const handleDownloadPDF = async () => {
    if (!invoice || !company || !customer) return;

    setDownloading(true);
    try {
      const doc = generateInvoicePDF({
        invoice,
        companyInfo: company,
        companySettings,
        customerInfo: customer,
        invoiceItems: invoice.items || [],
        payments: [],
        paymentSchedules,
        logoUrl,
        logoDimensions,
        stampUrl,
        stampDimensions,
        invoiceFooterText
      });

      doc.save(`facture-${invoice.invoice_number}.pdf`);
    } catch (err) {
            alert('Erreur lors de la génération du PDF');
    } finally {
      setDownloading(false);
    }
  };

  const getStatusText = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Payée';
      case 'partially_paid':
        return 'Partiellement payée';
      case 'sent':
        return 'Envoyée';
      case 'overdue':
        return 'En retard';
      default:
        return 'En attente';
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin mx-auto mb-4" />
          <p className="text-gray-600">Chargement de la facture...</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center p-4">
        <div className="bg-white rounded-lg shadow-lg p-8 max-w-md w-full text-center">
          <AlertCircle className="w-16 h-16 text-red-500 mx-auto mb-4" />
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Erreur</h2>
          <p className="text-gray-600 mb-6">{error || 'Facture introuvable'}</p>
          <a
            href="/"
            className="inline-block px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Essayer Lengo 360 gratuitement
          </a>
        </div>
      </div>
    );
  }

  const amountDue = invoice.total_amount - (invoice.amount_paid || 0);
  const isPaid = invoice.status === 'paid';

  // Find next unpaid schedule if payment is installments
  const nextUnpaidSchedule = invoice.payment_type === 'installments' && paymentSchedules.length > 0
    ? paymentSchedules.find((schedule) => schedule.status === 'pending' || schedule.status === 'overdue')
    : null;

  const allSchedulesPaid = invoice.payment_type === 'installments' &&
    paymentSchedules.length > 0 &&
    !nextUnpaidSchedule;

  return (
    <div className="min-h-screen bg-gray-100">
      <div className="max-w-7xl mx-auto px-4 py-8">
        <div className="bg-white rounded-lg shadow-lg overflow-hidden">
          <div className="bg-[#2362B0] px-8 py-6 flex items-center justify-between text-white">
            <div>
              <h1 className="text-3xl font-bold mb-1">Facture</h1>
              <p className="text-blue-100">N° {invoice.invoice_number}</p>
            </div>
            <FileText className="w-12 h-12 text-white opacity-80" />
          </div>

          <div className="p-8">
            <div className="grid lg:grid-cols-3 gap-8 mb-8">
              <div className="lg:col-span-2">
                <div className="grid md:grid-cols-2 gap-6 mb-8">
                  <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border-2 border-blue-200">
                    <h3 className="text-xs font-bold text-blue-800 uppercase tracking-wider mb-4">
                      ÉMETTEUR
                    </h3>
                    <div className="space-y-2">
                      <p className="font-bold text-gray-900 text-lg">
                        {companySettings?.company_name || company?.name}
                      </p>
                      {(companySettings?.address || company?.address) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Adresse:</span> {companySettings?.address || company?.address}
                        </p>
                      )}
                      {companySettings?.tax_id && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">NIF:</span> {companySettings.tax_id}
                        </p>
                      )}
                      {companySettings?.vat_number && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Clé TVA:</span> {companySettings.vat_number}
                        </p>
                      )}
                      {(companySettings?.phone || company?.phone) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Téléphone:</span> {companySettings?.phone || company?.phone}
                        </p>
                      )}
                      {(companySettings?.email || company?.email) && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Email:</span> {companySettings?.email || company?.email}
                        </p>
                      )}
                      {companySettings?.website && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Site web:</span> {companySettings.website}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-xl p-6 border-2 border-gray-200">
                    <h3 className="text-xs font-bold text-gray-700 uppercase tracking-wider mb-4">
                      CLIENT
                    </h3>
                    <div className="space-y-2">
                      <p className="font-bold text-gray-900 text-lg">
                        {customer?.company_name || customer?.name}
                      </p>
                      {customer?.address && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Adresse:</span> {customer.address}
                        </p>
                      )}
                      {customer?.tax_id && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">NIF/TVA:</span> {customer.tax_id}
                        </p>
                      )}
                      {customer?.email && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Email:</span> {customer.email}
                        </p>
                      )}
                      {customer?.phone && (
                        <p className="text-gray-700 text-sm">
                          <span className="font-semibold">Téléphone:</span> {customer.phone}
                        </p>
                      )}
                    </div>
                  </div>
                </div>

                <div className="mb-8">
                  <h3 className="text-lg font-bold text-gray-900 mb-4">Détails de la facture</h3>
                  <div className="overflow-hidden rounded-lg border border-gray-200">
                    <table className="w-full">
                      <thead>
                        <tr className="bg-[#2362B0] text-white">
                          <th className="px-4 py-3 text-left font-semibold">Description</th>
                          <th className="px-4 py-3 text-center font-semibold">Qté</th>
                          <th className="px-4 py-3 text-right font-semibold">P.U.</th>
                          <th className="px-4 py-3 text-right font-semibold">TVA</th>
                          <th className="px-4 py-3 text-right font-semibold">Total</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-200 bg-white">
                        {invoice.items && invoice.items.length > 0 ? (
                          invoice.items.map((item: any, index: number) => (
                            <tr key={index} className="hover:bg-gray-50">
                              <td className="px-4 py-4 text-sm text-gray-900">
                                <div className="font-semibold">{item.name}</div>
                                {item.description && (
                                  <div className="text-xs text-gray-500 mt-1">{item.description}</div>
                                )}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 text-center">
                                {item.quantity}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 text-right">
                                {formatCurrency(item.unit_price)}
                              </td>
                              <td className="px-4 py-4 text-sm text-gray-600 text-right">
                                {item.tax_rate || 0}%
                              </td>
                              <td className="px-4 py-4 text-sm font-semibold text-gray-900 text-right">
                                {formatCurrency(item.total)}
                              </td>
                            </tr>
                          ))
                        ) : (
                          <tr>
                            <td colSpan={5} className="px-4 py-8 text-center text-gray-500">
                              Aucun article dans cette facture
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                </div>

                <div className="flex items-center justify-between text-sm text-gray-600 mb-4">
                  <div>
                    <p className="mb-1">
                      <span className="font-semibold">Date d'émission:</span>{' '}
                      {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                    </p>
                    <p>
                      <span className="font-semibold">Date d'échéance:</span>{' '}
                      {new Date(invoice.due_date).toLocaleDateString('fr-FR')}
                    </p>
                    {invoice.payment_type === 'installments' && paymentSchedules.length > 0 && (
                      <p className="mt-2 text-orange-600 font-semibold">
                        Mode de paiement échelonné ({paymentSchedules.length} échéances)
                      </p>
                    )}
                  </div>
                  <button
                    onClick={handleDownloadPDF}
                    disabled={downloading}
                    className="flex items-center gap-2 px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg transition-colors disabled:opacity-50"
                  >
                    <Download className="w-4 h-4" />
                    Télécharger PDF
                  </button>
                </div>

                {invoice.payment_type === 'installments' && paymentSchedules.length > 0 && (
                  <div className="mb-6 bg-orange-50 rounded-lg p-4 border border-orange-200">
                    <h3 className="font-semibold text-dark mb-3">Échéancier de paiement</h3>
                    <div className="space-y-2">
                      {paymentSchedules.map((schedule, index) => (
                        <div key={index} className="flex justify-between items-center text-sm bg-white rounded p-3 border border-orange-100">
                          <div className="flex-1">
                            <span className="font-medium text-gray-900">Échéance {schedule.installment_number}</span>
                            <span className="text-gray-600 ml-2">
                              - {new Date(schedule.due_date).toLocaleDateString('fr-FR')}
                            </span>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className={`px-2 py-1 text-xs rounded font-medium ${
                              schedule.status === 'paid' ? 'bg-green-100 text-green-700' :
                              schedule.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                              'bg-red-100 text-red-700'
                            }`}>
                              {schedule.status === 'paid' ? 'Payé' :
                               schedule.status === 'pending' ? 'En attente' :
                               'En retard'}
                            </span>
                            <span className="font-bold text-gray-900 min-w-[100px] text-right">
                              {formatCurrency(schedule.amount)}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              <div className="space-y-6">
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="text-sm font-bold text-gray-600 uppercase mb-4">RÉCAPITULATIF</h3>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">Sous-total HT</span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(invoice.subtotal || invoice.total_amount)}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-gray-700">TVA</span>
                      <span className="font-semibold text-gray-900">
                        {formatCurrency(invoice.tax_amount || 0)}
                      </span>
                    </div>
                    <div className="pt-3 border-t-2 border-gray-300">
                      <div className="flex items-center justify-between">
                        <span className="text-gray-900 font-bold">Total TTC</span>
                        <span className="text-2xl font-bold text-blue-600">
                          {formatCurrency(invoice.total_amount)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {!isPaid && !allSchedulesPaid ? (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border-2 border-green-200">
                    <div className="text-center mb-4">
                      <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                        <CreditCard className="w-8 h-8 text-white" />
                      </div>
                      <h3 className="text-lg font-bold text-gray-900 mb-1">
                        {nextUnpaidSchedule
                          ? `Payer l'échéance ${nextUnpaidSchedule.installment_number}`
                          : 'Payer cette facture'}
                      </h3>
                      {nextUnpaidSchedule ? (
                        <div className="text-sm text-gray-700 mt-2">
                          <p className="font-semibold">Montant: {formatCurrency(nextUnpaidSchedule.amount)}</p>
                          <p className="text-gray-600">Date d'échéance: {new Date(nextUnpaidSchedule.due_date).toLocaleDateString('fr-FR')}</p>
                        </div>
                      ) : (
                        <p className="text-sm text-gray-600">Paiement sécurisé en ligne</p>
                      )}
                    </div>

                    <button
                      onClick={handlePayment}
                      disabled={paying}
                      className="w-full bg-green-600 hover:bg-green-700 text-white font-bold py-3 px-6 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed mb-3"
                    >
                      {paying ? (
                        <span className="flex items-center justify-center gap-2">
                          <Loader2 className="w-5 h-5 animate-spin" />
                          Redirection...
                        </span>
                      ) : nextUnpaidSchedule ? (
                        `Payer ${formatCurrency(nextUnpaidSchedule.amount)}`
                      ) : (
                        'Payer maintenant'
                      )}
                    </button>

                    <p className="text-xs text-center text-gray-600">
                      Paiement sécurisé via Lengo Pay
                    </p>
                  </div>
                ) : allSchedulesPaid ? (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border-2 border-green-200 text-center">
                    <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-green-900 mb-1">Toutes les échéances payées</h3>
                    <p className="text-sm text-green-700">
                      Toutes les échéances de cette facture ont été payées
                    </p>
                  </div>
                ) : (
                  <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-6 border-2 border-green-200 text-center">
                    <CheckCircle2 className="w-16 h-16 text-green-600 mx-auto mb-3" />
                    <h3 className="text-lg font-bold text-green-900 mb-1">Facture Payée</h3>
                    <p className="text-sm text-green-700">
                      Cette facture a été payée intégralement
                    </p>
                  </div>
                )}

                <div className="bg-gray-50 rounded-lg p-4">
                  <h4 className="text-sm font-bold text-gray-600 mb-2">Statut</h4>
                  <p className="text-gray-900 font-semibold">
                    {getStatusText(invoice.status)}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="text-center mt-6 text-sm text-gray-600">
          Propulsé par{' '}
          <a href="/" className="text-blue-600 hover:text-blue-700 font-semibold">
            Lengo360
          </a>
        </div>
      </div>
    </div>
  );
}
