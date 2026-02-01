import { useState, useEffect } from 'react';
import { jsPDF } from 'jspdf';
import { supabase } from '../../lib/supabase';
import { X, Download, Printer } from 'lucide-react';

interface SubscriptionInvoicePDFProps {
  paymentId: string;
  onClose: () => void;
}

interface PaymentData {
  id: string;
  amount: number;
  currency: string;
  payment_method: string;
  status: string;
  transaction_id: string;
  payment_date: string;
  created_at: string;
  company_subscriptions?: {
    billing_cycle: string;
    subscription_plans?: {
      name: string;
      description: string;
    };
  };
}

interface CompanyData {
  name: string;
  email: string;
  phone: string;
  address: string;
  business_type: string;
}

export default function SubscriptionInvoicePDF({ paymentId, onClose }: SubscriptionInvoicePDFProps) {
  const [payment, setPayment] = useState<PaymentData | null>(null);
  const [company, setCompany] = useState<CompanyData | null>(null);
  const [loading, setLoading] = useState(true);
  const [platformLogo, setPlatformLogo] = useState<string | null>(null);

  useEffect(() => {
    loadInvoiceData();
    loadPlatformLogo();
  }, [paymentId]);

  const loadPlatformLogo = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('platform_logo_url')
        .maybeSingle();

      if (!error && data?.platform_logo_url) {
        setPlatformLogo(data.platform_logo_url);
      }
    } catch (error) {
    }
  };

  const loadInvoiceData = async () => {
    try {

      const { data: paymentData, error: paymentError } = await supabase
        .from('subscription_payments')
        .select('*')
        .eq('id', paymentId)
        .maybeSingle();


      if (paymentError) {
        return;
      }

      if (!paymentData) {
        return;
      }

      const { data: subscriptionData, error: subError } = await supabase
        .from('company_subscriptions')
        .select('billing_cycle, plan_id')
        .eq('id', paymentData.subscription_id)
        .maybeSingle();


      let planData = null;
      if (subscriptionData?.plan_id) {
        const { data: plan, error: planError } = await supabase
          .from('subscription_plans')
          .select('name, description')
          .eq('id', subscriptionData.plan_id)
          .maybeSingle();

        planData = plan;
      }

      const enrichedPayment = {
        ...paymentData,
        company_subscriptions: {
          billing_cycle: subscriptionData?.billing_cycle || 'monthly',
          subscription_plans: planData || { name: 'Plan LENGO360', description: '' }
        }
      };

      setPayment(enrichedPayment);

      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select('name, email, phone, address, business_type')
        .eq('id', paymentData.company_id)
        .maybeSingle();


      if (companyData) {
        setCompany(companyData);
      } else {
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const getInvoiceNumber = () => {
    if (!payment) return '';
    return `LENGO-${payment.id.substring(0, 8).toUpperCase()}`;
  };

  const getPeriodDates = () => {
    if (!payment) return { start: '', end: '' };
    const startDate = new Date(payment.payment_date || payment.created_at);
    const endDate = new Date(startDate);

    const cycle = payment.company_subscriptions?.billing_cycle || 'monthly';
    if (cycle === 'monthly') {
      endDate.setMonth(endDate.getMonth() + 1);
    } else if (cycle === 'quarterly') {
      endDate.setMonth(endDate.getMonth() + 3);
    } else if (cycle === 'yearly') {
      endDate.setFullYear(endDate.getFullYear() + 1);
    }

    return {
      start: startDate.toLocaleDateString('fr-FR'),
      end: endDate.toLocaleDateString('fr-FR')
    };
  };

  const generatePDF = async () => {
    if (!payment || !company) return;

    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const invoiceNumber = getInvoiceNumber();
    const periodDates = getPeriodDates();

    const drawRoundedRect = (x: number, y: number, w: number, h: number, r: number) => {
      doc.roundedRect(x, y, w, h, r, r, 'S');
    };

    // En-tête gauche - Logo LENGO 360 avec ligne bleue
    doc.setDrawColor(35, 98, 176);
    doc.setLineWidth(1.5);
    doc.line(15, 15, 65, 15);

    // Ajouter le logo si disponible
    if (platformLogo) {
      try {
        const response = await fetch(platformLogo);
        const blob = await response.blob();
        const reader = new FileReader();
        await new Promise((resolve) => {
          reader.onloadend = () => {
            const base64data = reader.result as string;
            doc.addImage(base64data, 'PNG', 15, 20, 30, 12);
            resolve(null);
          };
          reader.readAsDataURL(blob);
        });
      } catch (error) {
        // Fallback au texte si l'image ne charge pas
        doc.setTextColor(35, 98, 176);
        doc.setFontSize(26);
        doc.setFont('helvetica', 'bold');
        doc.text('LENGO 360', 15, 28);
      }
    } else {
      // Fallback au texte si pas de logo
      doc.setTextColor(35, 98, 176);
      doc.setFontSize(26);
      doc.setFont('helvetica', 'bold');
      doc.text('LENGO 360', 15, 28);
    }

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('Solution de Gestion d\'Entreprise', 15, 36);

    // En-tête droite - FACTURE D'ABONNEMENT
    doc.setTextColor(0, 0, 0);
    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.text('FACTURE D\'ABONNEMENT', pageWidth - 15, 22, { align: 'right' });

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text(`N° ${invoiceNumber}`, pageWidth - 15, 29, { align: 'right' });
    doc.text(`Date: ${new Date(payment.created_at).toLocaleDateString('fr-FR')}`, pageWidth - 15, 34, { align: 'right' });

    // Carte FOURNISSEUR
    doc.setDrawColor(35, 98, 176);
    doc.setLineWidth(0.8);
    drawRoundedRect(15, 50, 85, 32, 3);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(35, 98, 176);
    doc.text('FOURNISSEUR', 19, 57);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    doc.text('LENGO 360', 19, 64);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8);
    doc.text('Conakry, Guinée', 19, 69);
    doc.text('Email: contact@lengo360.com', 19, 73);
    doc.text('Tél: +224 XXX XXX XXX', 19, 77);

    // Carte CLIENT
    doc.setDrawColor(35, 98, 176);
    doc.setLineWidth(0.8);
    drawRoundedRect(110, 50, 85, 32, 3);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(35, 98, 176);
    doc.text('CLIENT', 114, 57);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(0, 0, 0);
    const companyNameLines = doc.splitTextToSize(company.name, 70);
    doc.text(companyNameLines[0], 114, 64);

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.setFontSize(8);
    let clientYPos = 69;
    if (company.address) {
      const addressLines = doc.splitTextToSize(company.address, 75);
      doc.text(addressLines[0], 114, clientYPos);
      clientYPos += 4;
    }
    if (company.email) {
      doc.text(`${company.email}`, 114, clientYPos);
      clientYPos += 4;
    }
    if (company.phone) {
      doc.text(`Tél: ${company.phone}`, 114, clientYPos);
    }

    // Tableau des éléments
    doc.setFillColor(35, 98, 176);
    doc.rect(15, 95, pageWidth - 30, 8, 'F');

    doc.setTextColor(255, 255, 255);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8);
    doc.text('DÉSIGNATION', 19, 100.5);
    doc.text('PÉRIODE', 105, 100.5);
    doc.text('MONTANT', pageWidth - 19, 100.5, { align: 'right' });

    // Ligne de détail
    doc.setTextColor(0, 0, 0);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    const planName = payment.company_subscriptions?.subscription_plans?.name || 'Connect';
    doc.text(`Abonnement ${planName}`, 19, 110);
    doc.text(`${periodDates.start} - ${periodDates.end}`, 105, 110);
    const formattedAmount = `${Math.round(payment.amount).toLocaleString('fr-FR', { useGrouping: false })} ${payment.currency}`;
    doc.text(formattedAmount, pageWidth - 19, 110, { align: 'right' });

    // Ligne de séparation
    doc.setDrawColor(220, 220, 220);
    doc.setLineWidth(0.3);
    doc.line(15, 115, pageWidth - 15, 115);

    // Rectangle TOTAL A PAYER
    doc.setDrawColor(35, 98, 176);
    doc.setLineWidth(1);
    drawRoundedRect(pageWidth - 70, 125, 55, 18, 3);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(35, 98, 176);
    doc.text('TOTAL A PAYER', pageWidth - 42.5, 132, { align: 'center' });

    doc.setFontSize(13);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(35, 98, 176);
    const formattedTotal = `${Math.round(payment.amount).toLocaleString('fr-FR', { useGrouping: false })} ${payment.currency}`;
    doc.text(formattedTotal, pageWidth - 42.5, 140, { align: 'center' });

    // Statut du paiement - TOUJOURS AFFICHÉ
    let yPos = 160;

    // Titre
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');

    if (payment.status === 'completed') {
      doc.setTextColor(0, 150, 0);
      doc.text('STATUT DU PAIEMENT', 15, yPos);
      yPos += 6;

      doc.setFontSize(8);
      const paymentDate = new Date(payment.payment_date || payment.created_at).toLocaleDateString('fr-FR');
      doc.text(`PAYÉ - ${paymentDate}`, 15, yPos);
      yPos += 5;

      if (payment.transaction_id) {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(80, 80, 80);
        doc.setFontSize(7);
        doc.text(`Transaction: ${payment.transaction_id}`, 15, yPos);
      }
    } else if (payment.status === 'pending') {
      doc.setTextColor(255, 140, 0);
      doc.text('STATUT DU PAIEMENT', 15, yPos);
      yPos += 6;

      doc.setFontSize(8);
      doc.text('EN ATTENTE DE PAIEMENT', 15, yPos);
    } else if (payment.status === 'failed') {
      doc.setTextColor(220, 38, 38);
      doc.text('STATUT DU PAIEMENT', 15, yPos);
      yPos += 6;

      doc.setFontSize(8);
      doc.text('PAIEMENT ÉCHOUÉ', 15, yPos);
    } else {
      // Pour tout autre statut
      doc.setTextColor(120, 120, 120);
      doc.text('STATUT DU PAIEMENT', 15, yPos);
      yPos += 6;

      doc.setFontSize(8);
      doc.text(`STATUT: ${payment.status.toUpperCase()}`, 15, yPos);
    }

    // Footer
    doc.setFontSize(7);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(120, 120, 120);
    doc.text('Cette facture est générée automatiquement par le système Lengo 360.', pageWidth / 2, pageHeight - 20, { align: 'center' });
    doc.text('Pour toute question, contactez notre support: support@lengo360.com', pageWidth / 2, pageHeight - 15, { align: 'center' });

    doc.setFontSize(6);
    doc.setTextColor(160, 160, 160);
    doc.text('Lengo 360 - Solution complète de gestion d\'entreprise', pageWidth / 2, pageHeight - 10, { align: 'center' });

    return doc;
  };

  const handleDownload = async () => {
    const doc = await generatePDF();
    if (doc) {
      doc.save(`facture_${getInvoiceNumber()}.pdf`);
    }
  };

  const handlePrint = async () => {
    const doc = await generatePDF();
    if (doc) {
      doc.autoPrint();
      window.open(doc.output('bloburl'), '_blank');
    }
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8">
          <div className="animate-spin rounded-full h-12 w-12 border-b-4 border-blue-600 mx-auto"></div>
          <p className="text-gray-600 mt-4">Chargement de la facture...</p>
        </div>
      </div>
    );
  }

  if (!payment || !company) {
    return (
      <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8 max-w-md">
          <h3 className="text-xl font-bold text-red-600 mb-4">Erreur</h3>
          <p className="text-gray-600 mb-6">Impossible de charger les données de la facture.</p>
          <button
            onClick={onClose}
            className="w-full px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700"
          >
            Fermer
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/60 backdrop-blur-sm flex items-center justify-center z-50 p-2 sm:p-4 overflow-y-auto">
      <div className="bg-white rounded-xl sm:rounded-2xl shadow-2xl max-w-4xl w-full my-4 sm:my-8">
        <div className="flex items-center justify-between p-4 sm:p-6 border-b border-gray-200" style={{ background: 'linear-gradient(to right, #2362B0, #1a4d8f)' }}>
          <h2 className="text-lg sm:text-2xl font-bold text-white">Aperçu de la Facture</h2>
          <button
            onClick={onClose}
            className="p-2 text-white hover:bg-white/20 rounded-lg transition-colors"
          >
            <X size={20} className="sm:w-6 sm:h-6" />
          </button>
        </div>

        <div className="p-4 sm:p-6 lg:p-8 bg-gray-50 max-h-[calc(100vh-200px)] overflow-y-auto">
          <div className="bg-white rounded-lg sm:rounded-xl shadow-lg p-4 sm:p-6 lg:p-8 mb-4 sm:mb-6">
            <div className="border-l-4 pl-4 sm:pl-6 mb-6 sm:mb-8" style={{ borderColor: '#2362B0' }}>
              {platformLogo ? (
                <img
                  src={platformLogo}
                  alt="LENGO 360"
                  className="h-12 sm:h-16 mb-2 object-contain"
                />
              ) : (
                <h1 className="text-2xl sm:text-3xl lg:text-4xl font-bold mb-1 sm:mb-2" style={{ color: '#2362B0' }}>LENGO 360</h1>
              )}
              <p className="text-sm sm:text-base text-gray-600">Solution de Gestion d'Entreprise</p>
            </div>

            <div className="flex flex-col sm:flex-row items-start justify-between mb-6 sm:mb-8 gap-4">
              <div></div>
              <div className="text-left sm:text-right w-full sm:w-auto">
                <h2 className="text-xl sm:text-2xl font-bold text-gray-900 mb-2">FACTURE D'ABONNEMENT</h2>
                <div className="text-xs sm:text-sm text-gray-600">
                  <p className="font-semibold">N° {getInvoiceNumber()}</p>
                  <p>Date: {new Date(payment.created_at).toLocaleDateString('fr-FR')}</p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-6 mb-6 sm:mb-8">
              <div className="border-2 p-3 sm:p-4 rounded-lg" style={{ borderColor: '#2362B0' }}>
                <h3 className="font-bold mb-2 sm:mb-3 text-sm sm:text-base" style={{ color: '#2362B0' }}>FOURNISSEUR</h3>
                <p className="font-bold text-gray-900 mb-1 text-sm sm:text-base">LENGO 360</p>
                <p className="text-xs sm:text-sm text-gray-600">Conakry, Guinée</p>
                <p className="text-xs sm:text-sm text-gray-600">Email: contact@lengo360.com</p>
                <p className="text-xs sm:text-sm text-gray-600">Tél: +224 XXX XXX XXX</p>
              </div>

              <div className="border-2 p-3 sm:p-4 rounded-lg" style={{ borderColor: '#2362B0' }}>
                <h3 className="font-bold mb-2 sm:mb-3 text-sm sm:text-base" style={{ color: '#2362B0' }}>CLIENT</h3>
                <p className="font-bold text-gray-900 mb-1 text-sm sm:text-base break-words">{company.name}</p>
                {company.address && <p className="text-xs sm:text-sm text-gray-600 break-words">{company.address}</p>}
                {company.email && <p className="text-xs sm:text-sm text-gray-600 break-words">Email: {company.email}</p>}
                {company.phone && <p className="text-xs sm:text-sm text-gray-600">Tél: {company.phone}</p>}
              </div>
            </div>

            <div className="border border-gray-200 rounded-lg overflow-x-auto mb-4 sm:mb-6">
              <table className="w-full min-w-[500px]">
                <thead className="text-white" style={{ backgroundColor: '#2362B0' }}>
                  <tr>
                    <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-xs sm:text-sm">DÉSIGNATION</th>
                    <th className="text-left py-2 sm:py-3 px-2 sm:px-4 font-semibold text-xs sm:text-sm">PÉRIODE</th>
                    <th className="text-right py-2 sm:py-3 px-2 sm:px-4 font-semibold text-xs sm:text-sm">MONTANT</th>
                  </tr>
                </thead>
                <tbody>
                  <tr className="border-b border-gray-200">
                    <td className="py-3 sm:py-4 px-2 sm:px-4 text-gray-900 text-xs sm:text-base">
                      Abonnement {payment.company_subscriptions?.subscription_plans?.name || 'Connect'}
                    </td>
                    <td className="py-3 sm:py-4 px-2 sm:px-4 text-gray-700 text-xs sm:text-base">
                      {getPeriodDates().start} - {getPeriodDates().end}
                    </td>
                    <td className="py-3 sm:py-4 px-2 sm:px-4 text-right text-gray-900 font-semibold text-xs sm:text-base whitespace-nowrap">
                      {Math.round(payment.amount).toLocaleString('fr-FR', { useGrouping: false })} {payment.currency}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            <div className="flex justify-center sm:justify-end mb-6 sm:mb-8">
              <div className="border-2 p-3 sm:p-4 rounded-lg w-full sm:min-w-[200px] sm:w-auto" style={{ borderColor: '#2362B0' }}>
                <p className="text-center font-bold text-xs sm:text-sm mb-1 sm:mb-2" style={{ color: '#2362B0' }}>TOTAL A PAYER</p>
                <p className="text-center text-xl sm:text-2xl font-bold" style={{ color: '#2362B0' }}>
                  {Math.round(payment.amount).toLocaleString('fr-FR', { useGrouping: false })} {payment.currency}
                </p>
              </div>
            </div>

            {/* STATUT DU PAIEMENT - TOUJOURS AFFICHÉ */}
            {payment.status === 'completed' && (
              <div className="mb-6 sm:mb-8 bg-green-50 p-3 sm:p-4 rounded-lg border-l-4 border-green-500">
                <h3 className="font-bold text-green-600 text-xs sm:text-sm mb-1 sm:mb-2">STATUT DU PAIEMENT</h3>
                <p className="text-green-600 font-semibold text-sm sm:text-base">
                  PAYÉ - {new Date(payment.payment_date || payment.created_at).toLocaleDateString('fr-FR')}
                </p>
                {payment.transaction_id && (
                  <p className="text-xs text-gray-600 mt-1 break-all">Transaction: {payment.transaction_id}</p>
                )}
              </div>
            )}

            {payment.status === 'pending' && (
              <div className="mb-6 sm:mb-8 bg-orange-50 p-3 sm:p-4 rounded-lg border-l-4 border-orange-500">
                <h3 className="font-bold text-orange-600 text-xs sm:text-sm mb-1 sm:mb-2">STATUT DU PAIEMENT</h3>
                <p className="text-orange-600 font-semibold text-sm sm:text-base">EN ATTENTE DE PAIEMENT</p>
              </div>
            )}

            {payment.status === 'failed' && (
              <div className="mb-6 sm:mb-8 bg-red-50 p-3 sm:p-4 rounded-lg border-l-4 border-red-500">
                <h3 className="font-bold text-red-600 text-xs sm:text-sm mb-1 sm:mb-2">STATUT DU PAIEMENT</h3>
                <p className="text-red-600 font-semibold text-sm sm:text-base">PAIEMENT ÉCHOUÉ</p>
              </div>
            )}

            {!['completed', 'pending', 'failed'].includes(payment.status) && (
              <div className="mb-6 sm:mb-8 bg-gray-50 p-3 sm:p-4 rounded-lg border-l-4 border-gray-500">
                <h3 className="font-bold text-gray-600 text-xs sm:text-sm mb-1 sm:mb-2">STATUT DU PAIEMENT</h3>
                <p className="text-gray-600 font-semibold text-sm sm:text-base">STATUT: {payment.status.toUpperCase()}</p>
              </div>
            )}

            <div className="border-t border-gray-200 pt-4 sm:pt-6 text-center text-xs text-gray-500">
              <p className="mb-1">Cette facture est générée automatiquement par le système Lengo 360.</p>
              <p className="mb-2">Pour toute question, contactez notre support: support@lengo360.com</p>
              <p className="text-gray-400">Lengo 360 - Solution complète de gestion d'entreprise</p>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-2 sm:gap-4 p-4 sm:p-6 border-t border-gray-200 bg-gray-50">
          <button
            onClick={onClose}
            className="w-full sm:flex-1 px-4 sm:px-6 py-2.5 sm:py-3 border-2 border-gray-300 text-gray-700 rounded-lg sm:rounded-xl hover:bg-gray-100 transition-all font-semibold text-sm sm:text-base"
          >
            Fermer
          </button>
          <button
            onClick={handlePrint}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-gray-700 text-white rounded-lg sm:rounded-xl hover:bg-gray-800 transition-all font-semibold text-sm sm:text-base"
          >
            <Printer size={18} className="sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Imprimer</span>
            <span className="sm:hidden">Impr.</span>
          </button>
          <button
            onClick={handleDownload}
            className="w-full sm:flex-1 flex items-center justify-center gap-2 px-4 sm:px-6 py-2.5 sm:py-3 bg-blue-600 text-white rounded-lg sm:rounded-xl hover:bg-blue-700 transition-all font-semibold text-sm sm:text-base"
          >
            <Download size={18} className="sm:w-5 sm:h-5" />
            <span className="hidden sm:inline">Télécharger PDF</span>
            <span className="sm:hidden">Téléch.</span>
          </button>
        </div>
      </div>
    </div>
  );
}
