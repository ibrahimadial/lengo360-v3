import { useEffect, useState } from 'react';
import { X, Download } from 'lucide-react';
import jsPDF from 'jspdf';
import QRCode from 'qrcode';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';

interface PaymentReceiptPDFProps {
  payment: any;
  onClose: () => void;
}

export default function PaymentReceiptPDF({ payment, onClose }: PaymentReceiptPDFProps) {
  const { user } = useAuth();
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [invoiceInfo, setInvoiceInfo] = useState<any>(null);
  const [customerInfo, setCustomerInfo] = useState<any>(null);
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [pdfUrl, setPdfUrl] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);

  useEffect(() => {
    fetchData();
  }, [payment]);

  const fetchData = async () => {
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', profileData.company_id)
        .maybeSingle();

      const { data: settings } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', profileData.company_id)
        .maybeSingle();

      const { data: invoice } = await supabase
        .from('invoices')
        .select('*')
        .eq('id', payment.invoice_id)
        .maybeSingle();

      if (invoice) {
        const { data: customer } = await supabase
          .from('customers')
          .select('*')
          .eq('id', invoice.customer_id)
          .maybeSingle();

        const { data: items } = await supabase
          .from('invoice_items')
          .select('*')
          .eq('invoice_id', invoice.id)
          .order('id');

        setCustomerInfo(customer);
        setInvoiceItems(items || []);
      }

      setCompanyInfo(company);
      setCompanySettings(settings);
      setInvoiceInfo(invoice);

      const logoPath = company?.logo_url || settings?.logo_path;
      if (logoPath) {
        await loadImage(logoPath, setLogoUrl, setLogoDimensions);
      }

      const stampPath = settings?.stamp_url || settings?.stamp_path;
      if (stampPath) {
        await loadImage(stampPath, setStampUrl, setStampDimensions);
      }

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const loadImage = async (
    path: string,
    setUrl: (url: string) => void,
    setDimensions: (dims: { width: number; height: number }) => void
  ) => {
    try {
      const { data } = await supabase.storage
        .from('company-assets')
        .createSignedUrl(path, 3600);

      if (data?.signedUrl) {
        const img = new Image();
        img.crossOrigin = 'anonymous';
        img.onload = () => {
          setDimensions({ width: img.width, height: img.height });
        };
        img.src = data.signedUrl;
        setUrl(data.signedUrl);
      }
    } catch (error) {
    }
  };

  const formatAmount = (amount: number | string) => {
    const num = typeof amount === 'string' ? parseFloat(amount) : amount;
    if (isNaN(num)) return '0';
    const formatted = num.toLocaleString('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    });
    return formatted.replace(/\s/g, ' ');
  };

  const numberToWords = (num: number): string => {
    const units = ['', 'un', 'deux', 'trois', 'quatre', 'cinq', 'six', 'sept', 'huit', 'neuf'];
    const teens = ['dix', 'onze', 'douze', 'treize', 'quatorze', 'quinze', 'seize', 'dix-sept', 'dix-huit', 'dix-neuf'];
    const tens = ['', '', 'vingt', 'trente', 'quarante', 'cinquante', 'soixante', 'soixante-dix', 'quatre-vingt', 'quatre-vingt-dix'];

    if (num === 0) return 'zéro';
    if (num < 10) return units[num];
    if (num < 20) return teens[num - 10];
    if (num < 100) {
      const ten = Math.floor(num / 10);
      const unit = num % 10;
      if (ten === 7 || ten === 9) {
        return tens[ten - 1] + '-' + teens[unit];
      }
      return tens[ten] + (unit ? '-' + units[unit] : '');
    }
    if (num < 1000) {
      const hundred = Math.floor(num / 100);
      const rest = num % 100;
      return (hundred > 1 ? units[hundred] + ' ' : '') + 'cent' + (rest ? ' ' + numberToWords(rest) : '');
    }
    if (num < 1000000) {
      const thousand = Math.floor(num / 1000);
      const rest = num % 1000;
      return (thousand > 1 ? numberToWords(thousand) + ' ' : '') + 'mille' + (rest ? ' ' + numberToWords(rest) : '');
    }
    const million = Math.floor(num / 1000000);
    const rest = num % 1000000;
    return numberToWords(million) + ' million' + (million > 1 ? 's' : '') + (rest ? ' ' + numberToWords(rest) : '');
  };

  const generatePDF = async () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    let yPos = 15;

    const currency = payment.currency || invoiceInfo?.currency || companyInfo?.currency || 'GNF';

    doc.setFillColor(251, 146, 60);
    doc.rect(0, 0, pageWidth, 45, 'F');

    if (logoUrl && logoDimensions) {
      const maxWidth = 40;
      const maxHeight = 30;
      const ratio = Math.min(maxWidth / logoDimensions.width, maxHeight / logoDimensions.height);
      const width = logoDimensions.width * ratio;
      const height = logoDimensions.height * ratio;

      const logoY = 22.5 - (height / 2);

      doc.addImage(logoUrl, 'PNG', 15, logoY, width, height);
    }

    const receiptId = payment.id.substring(0, 8).toUpperCase();
    const verificationCode = payment.verification_code || payment.id;
    const verificationUrl = `${window.location.origin}/verify-receipt/${payment.id}`;

    const qrData = JSON.stringify({
      id: payment.id,
      receiptId: receiptId,
      amount: payment.amount,
      currency: currency,
      date: payment.payment_date,
      verificationCode: verificationCode,
      url: verificationUrl
    });

    try {
      const qrCodeDataUrl = await QRCode.toDataURL(qrData, {
        width: 300,
        margin: 1,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      doc.addImage(qrCodeDataUrl, 'PNG', pageWidth - 35, 10, 25, 25);

      doc.setFontSize(6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      doc.text('Vérifier', pageWidth - 22.5, 37, { align: 'center' });
    } catch (error) {
          }

    doc.setFontSize(28);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text('REÇU DE PAIEMENT', pageWidth / 2, 22, { align: 'center' });

    doc.setFontSize(9.5);
    doc.setFont('helvetica', 'normal');
    doc.text(`N° ${receiptId} | ${new Date(payment.payment_date).toLocaleDateString('fr-FR')}`, pageWidth / 2, 32, { align: 'center' });

    yPos = 55;

    const cardWidth = 88;
    const cardHeight = 28;
    const cardGap = 4;
    const leftCardX = 15;
    const rightCardX = leftCardX + cardWidth + cardGap;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(leftCardX, yPos, cardWidth, cardHeight, 3, 3, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(leftCardX, yPos, cardWidth, cardHeight, 3, 3);

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 20);
    doc.text(companyInfo?.name || '', leftCardX + 3, yPos + 8);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    let currentY = yPos + 13;
    if (companyInfo?.address) {
      doc.text(companyInfo.address, leftCardX + 3, currentY);
      currentY += 4;
    }
    if (companyInfo?.phone) {
      doc.text(`Tél: ${companyInfo.phone}`, leftCardX + 3, currentY);
      currentY += 4;
    }
    if (companyInfo?.email) {
      doc.text(`Email: ${companyInfo.email}`, leftCardX + 3, currentY);
      currentY += 4;
    }
    if (companyInfo?.website) {
      doc.text(`Web: ${companyInfo.website}`, leftCardX + 3, currentY);
    }

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(rightCardX, yPos, cardWidth, cardHeight, 3, 3, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(rightCardX, yPos, cardWidth, cardHeight, 3, 3);

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(251, 146, 60);
    doc.text('PAYÉ PAR', rightCardX + 3, yPos + 5);

    const clientName = customerInfo?.company_name || customerInfo?.name;
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(20, 20, 20);
    doc.text(clientName || '', rightCardX + 3, yPos + 11);

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);
    if (customerInfo?.address) {
      doc.text(customerInfo.address, rightCardX + 3, yPos + 16);
    }
    if (customerInfo?.phone) {
      doc.text(`Tél: ${customerInfo.phone}`, rightCardX + 3, yPos + 20);
    }

    yPos += cardHeight + 8;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(20, 20, 20);
    doc.text('DÉTAILS DES ARTICLES', 15, yPos);
    yPos += 6;

    const tableX = 15;
    const tableWidth = 180;
    const colWidths = [70, 20, 25, 25, 40];
    const rowHeight = 7;
    const headerHeight = 8;

    doc.setFillColor(251, 146, 60);
    doc.rect(tableX, yPos, tableWidth, headerHeight, 'F');

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    let colX = tableX + 2;
    doc.text('Désignation', colX, yPos + 5);
    colX += colWidths[0];
    doc.text('Qté', colX, yPos + 5);
    colX += colWidths[1];
    doc.text('P.U.', colX, yPos + 5);
    colX += colWidths[2];
    doc.text('TVA', colX, yPos + 5);
    colX += colWidths[3];
    doc.text('TTC', colX + colWidths[4] - 4, yPos + 5, { align: 'right' });
    yPos += headerHeight;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);

    invoiceItems.forEach((item, index) => {
      if (index % 2 === 0) {
        doc.setFillColor(252, 252, 252);
      } else {
        doc.setFillColor(255, 255, 255);
      }
      doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');

      doc.setDrawColor(240, 240, 240);
      doc.setLineWidth(0.1);
      doc.line(tableX, yPos, tableX + tableWidth, yPos);

      doc.setTextColor(40, 40, 40);
      colX = tableX + 2;

      const itemName = item.name.length > 40 ? item.name.substring(0, 38) + '..' : item.name;
      doc.text(itemName, colX, yPos + 4.5);

      colX += colWidths[0];
      doc.text(item.quantity.toString(), colX, yPos + 4.5);

      colX += colWidths[1];
      doc.text(formatAmount(item.unit_price), colX, yPos + 4.5);

      colX += colWidths[2];
      doc.text(`${item.tax_rate}%`, colX, yPos + 4.5);

      colX += colWidths[3];
      doc.setFont('helvetica', 'bold');
      doc.text(formatAmount(item.total), colX + colWidths[4] - 4, yPos + 4.5, { align: 'right' });
      doc.setFont('helvetica', 'normal');

      yPos += rowHeight;
    });

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.2);
    doc.rect(tableX, yPos - (invoiceItems.length * rowHeight) - headerHeight, tableWidth, (invoiceItems.length * rowHeight) + headerHeight);

    yPos += 3;

    const summaryCardX = 15;
    const summaryCardWidth = 180;
    const summaryCardHeight = 24;

    doc.setFillColor(248, 250, 252);
    doc.roundedRect(summaryCardX, yPos, summaryCardWidth, summaryCardHeight, 3, 3, 'F');
    doc.setDrawColor(226, 232, 240);
    doc.setLineWidth(0.3);
    doc.roundedRect(summaryCardX, yPos, summaryCardWidth, summaryCardHeight, 3, 3);

    let summaryYPos = yPos + 6;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);

    const totalHT = invoiceInfo?.subtotal || 0;
    const totalTVA = invoiceInfo?.tax_amount || 0;
    const totalFacture = invoiceInfo?.total_amount || 0;
    const montantPaye = parseFloat(payment.amount);
    const resteAPayer = totalFacture - montantPaye;

    doc.text('Total de la facture:', summaryCardX + 5, summaryYPos);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${formatAmount(totalFacture)} ${currency}`, summaryCardX + summaryCardWidth - 5, summaryYPos, { align: 'right' });
    summaryYPos += 5.5;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.text('TVA de la facture:', summaryCardX + 5, summaryYPos);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${formatAmount(totalTVA)} ${currency}`, summaryCardX + summaryCardWidth - 5, summaryYPos, { align: 'right' });
    summaryYPos += 5.5;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(34, 197, 94);
    doc.text('Montant payé:', summaryCardX + 5, summaryYPos);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${formatAmount(montantPaye)} ${currency}`, summaryCardX + summaryCardWidth - 5, summaryYPos, { align: 'right' });
    summaryYPos += 5.5;

    doc.setFontSize(8.5);
    doc.setFont('helvetica', 'bold');
    const isOverpaid = resteAPayer < 0;
    doc.setTextColor(isOverpaid ? 255 : (resteAPayer > 0 ? 239 : 34), isOverpaid ? 165 : (resteAPayer > 0 ? 68 : 197), isOverpaid ? 0 : (resteAPayer > 0 ? 68 : 94));
    doc.text(isOverpaid ? 'Trop-perçu:' : 'Reste à payer:', summaryCardX + 5, summaryYPos);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.text(`${formatAmount(Math.abs(resteAPayer))} ${currency}`, summaryCardX + summaryCardWidth - 5, summaryYPos, { align: 'right' });

    yPos += summaryCardHeight + 5;

    doc.setFontSize(8);
    doc.setFont('helvetica', 'italic');
    doc.setTextColor(70, 70, 70);
    const amountInWords = numberToWords(Math.floor(parseFloat(payment.amount)));
    doc.text(`Arrêté le présent reçu à la somme de: ${amountInWords} ${currency}`, 15, yPos);

    yPos += 6;

    if (payment.payment_method || payment.payment_number) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(50, 50, 50);
      doc.text('Informations de paiement:', 15, yPos);
      yPos += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      if (payment.payment_method) {
        doc.text(`Méthode: ${payment.payment_method}`, 15, yPos);
        yPos += 4;
      }
      if (payment.payment_number) {
        doc.text(`Référence: ${payment.payment_number}`, 15, yPos);
        yPos += 4;
      }
      if (invoiceInfo?.invoice_number) {
        doc.text(`Facture: ${invoiceInfo.invoice_number}`, 15, yPos);
        yPos += 4;
      }
      yPos += 2;
    }

    if (payment.notes) {
      doc.setFontSize(8.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(50, 50, 50);
      doc.text('Notes:', 15, yPos);
      yPos += 4.5;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(8);
      const splitNotes = doc.splitTextToSize(payment.notes, 180);
      doc.text(splitNotes, 15, yPos);
      yPos += splitNotes.length * 4;
    }

    yPos += 5;

    const footerY = 265;

    doc.setFillColor(239, 246, 255);
    doc.roundedRect(15, footerY, pageWidth - 30, 18, 2, 2, 'F');
    doc.setDrawColor(200, 220, 240);
    doc.setLineWidth(0.2);
    doc.roundedRect(15, footerY, pageWidth - 30, 18, 2, 2);

    doc.setFontSize(8);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(70, 100, 140);
    doc.text('Ce reçu atteste du paiement effectué. Merci de le conserver.', pageWidth / 2, footerY + 6, { align: 'center' });

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(251, 146, 60);
    const companyName = companyInfo?.name || 'Notre entreprise';
    doc.text(`${companyName} vous remercie pour votre confiance.`, pageWidth / 2, footerY + 12, { align: 'center' });

    if (stampUrl && stampDimensions) {
      const maxStampWidth = 40;
      const maxStampHeight = 40;
      const stampRatio = Math.min(maxStampWidth / stampDimensions.width, maxStampHeight / stampDimensions.height);
      const stampWidth = stampDimensions.width * stampRatio;
      const stampHeight = stampDimensions.height * stampRatio;

      doc.addImage(stampUrl, 'PNG', pageWidth - 50, footerY + 20, stampWidth, stampHeight);

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'italic');
      doc.setTextColor(120, 120, 120);
      doc.text('Cachet', pageWidth - 30, footerY + 63, { align: 'center' });
    }

    const pdfBlob = doc.output('blob');
    const url = URL.createObjectURL(pdfBlob);
    setPdfUrl(url);
  };

  useEffect(() => {
    if (!loading && companyInfo && invoiceInfo) {
      generatePDF();
    }
  }, [loading, companyInfo, invoiceInfo, logoUrl, stampUrl]);

  const downloadPDF = () => {
    const link = document.createElement('a');
    link.href = pdfUrl;
    link.download = `Recu_Paiement_${payment.id.substring(0, 8)}.pdf`;
    link.click();
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
        <div className="bg-white rounded-2xl p-8">
          <p className="text-gray-600">Génération du reçu...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-6xl h-[90vh] flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <h2 className="text-2xl font-black text-dark">Reçu de paiement</h2>
          <div className="flex items-center gap-3">
            <button
              onClick={downloadPDF}
              className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors"
            >
              <Download className="w-4 h-4" />
              Télécharger
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="flex-1 overflow-hidden">
          {pdfUrl && (
            <iframe
              src={pdfUrl}
              className="w-full h-full"
              title="Reçu de paiement"
            />
          )}
        </div>
      </div>
    </div>
  );
}
