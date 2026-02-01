import { useEffect, useState } from 'react';
import { CreditCard, Download, FileText, AlertCircle } from 'lucide-react';
import { supabase } from '../lib/supabase';
import jsPDF from 'jspdf';
import { formatCurrency } from '../utils/formatCurrency';
import { getMainUrl } from '../utils/navigation';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';

export default function PublicInvoice() {
  const { currency } = useCompanyCurrency();
  const [invoice, setInvoice] = useState<any>(null);
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [paymentSettings, setPaymentSettings] = useState<any>(null);
  const [customerInfo, setCustomerInfo] = useState<any>(null);
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);
  const [invoiceFooterText, setInvoiceFooterText] = useState<string>('By Lengo360');

  useEffect(() => {
    const invoiceId = window.location.pathname.split('/').pop();
    if (invoiceId) {
      fetchInvoiceData(invoiceId);
    }
  }, []);

  const fetchInvoiceData = async (invoiceId: string) => {
    try {
      setLoading(true);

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
        .select('*')
        .eq('id', invoiceId)
        .maybeSingle();

      if (invoiceError || !invoiceData) {
        setError('Facture introuvable');
        setLoading(false);
        return;
      }

      setInvoice(invoiceData);

      const { data: company } = await supabase
        .from('companies')
        .select('*')
        .eq('id', invoiceData.company_id)
        .maybeSingle();

      setCompanyInfo(company);

      const { data: settings } = await supabase
        .from('company_settings')
        .select('*')
        .eq('company_id', invoiceData.company_id)
        .maybeSingle();

      setCompanySettings(settings);

      const { data: paymentSettings } = await supabase
        .from('payment_settings')
        .select('*')
        .eq('company_id', invoiceData.company_id)
        .maybeSingle();

      setPaymentSettings(paymentSettings);

      const { data: customer } = await supabase
        .from('customers')
        .select('*')
        .eq('id', invoiceData.customer_id)
        .maybeSingle();

      setCustomerInfo(customer);

      const { data: items } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoiceData.id)
        .order('id');

      setInvoiceItems(items || []);

      const { data: schedulesData } = await supabase
        .from('payment_schedules')
        .select('*')
        .eq('invoice_id', invoiceData.id)
        .order('installment_number');

      setPaymentSchedules(schedulesData || []);

      if (settings?.logo_path) {
        const { data: logoData } = await supabase.storage
          .from('company-assets')
          .download(settings.logo_path);

        if (logoData) {
          const url = URL.createObjectURL(logoData);
          setLogoUrl(url);

          const img = new Image();
          img.onload = () => {
            setLogoDimensions({ width: img.width, height: img.height });
          };
          img.src = url;
        }
      }

      if (settings?.stamp_path) {
        const { data: stampData } = await supabase.storage
          .from('company-assets')
          .download(settings.stamp_path);

        if (stampData) {
          const url = URL.createObjectURL(stampData);
          setStampUrl(url);

          const img = new Image();
          img.onload = () => {
            setStampDimensions({ width: img.width, height: img.height });
          };
          img.src = url;
        }
      }

      setLoading(false);
    } catch (err) {
      setError('Erreur lors du chargement de la facture');
      setLoading(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    let yPos = 20;

    doc.setDrawColor(255, 127, 0);
    doc.setLineWidth(3);
    doc.line(15, 10, 70, 10);

    if (logoUrl && logoDimensions) {
      try {
        const maxWidth = 50;
        const maxHeight = 25;
        const imgRatio = logoDimensions.width / logoDimensions.height;
        let pdfWidth = maxWidth;
        let pdfHeight = maxWidth / imgRatio;

        if (pdfHeight > maxHeight) {
          pdfHeight = maxHeight;
          pdfWidth = maxHeight * imgRatio;
        }

        doc.addImage(logoUrl, 'PNG', 15, 15, pdfWidth, pdfHeight);
        yPos = 15 + pdfHeight + 5;
      } catch (error) {
      }
    } else if (companyInfo?.name) {
      doc.setFontSize(22);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      const companyName = companyInfo.name.toUpperCase();
      doc.text(companyName, 15, yPos);
      yPos += 8;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(255, 127, 0);
      doc.text('OSER LE DIGITAL', 15, yPos);
      yPos += 12;
    } else {
      yPos += 5;
    }

    doc.setFontSize(16);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    doc.text(invoice.invoice_number, pageWidth - 15, 20, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    let rightInfoYPos = 27;
    doc.text(`Date d'émission : ${new Date(invoice.issue_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;

    if (invoice.due_date) {
      doc.text(`Date d'échéance : ${new Date(invoice.due_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
      rightInfoYPos += 5;
    }

    if (customerInfo?.client_code) {
      doc.text(`Code client : ${customerInfo.client_code}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
      rightInfoYPos += 5;
    }

    if (invoice.quote?.quote_number) {
      doc.text(`Référence devis : ${invoice.quote.quote_number}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
      rightInfoYPos += 5;
    }

    const getStatusLabel = (status: string) => {
      switch (status) {
        case 'draft': return 'BROUILLON';
        case 'sent': return 'ENVOYÉE';
        case 'validated': return 'VALIDÉE';
        case 'paid': return 'PAYÉE';
        case 'partially_paid': return 'PAIEMENT PARTIEL';
        case 'overdue': return 'EN RETARD';
        case 'cancelled': return 'ANNULÉE';
        default: return status.toUpperCase();
      }
    };

    const getStatusColor = (status: string): [number, number, number] => {
      switch (status) {
        case 'draft': return [156, 163, 175];
        case 'sent': return [59, 130, 246];
        case 'validated': return [75, 85, 99];
        case 'paid': return [34, 197, 94];
        case 'partially_paid': return [251, 146, 60];
        case 'overdue': return [239, 68, 68];
        case 'cancelled': return [107, 114, 128];
        default: return [107, 114, 128];
      }
    };

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    const statusColor = getStatusColor(invoice.status);
    doc.setTextColor(statusColor[0], statusColor[1], statusColor[2]);
    doc.text(`Statut: ${getStatusLabel(invoice.status)}`, pageWidth - 15, rightInfoYPos, { align: 'right' });

    yPos += 5;

    const leftBoxX = 15;
    const leftBoxWidth = 90;
    const rightBoxX = 110;
    const rightBoxWidth = 85;

    let leftYPos = yPos + 12;
    let leftContentHeight = 12;

    if (companyInfo?.name) {
      leftContentHeight += 5;
    }
    if (companyInfo?.address) {
      const addressLines = doc.splitTextToSize(companyInfo.address, leftBoxWidth - 10);
      leftContentHeight += addressLines.length * 3.5;
    }
    if (companyInfo?.phone) leftContentHeight += 3.5;
    if (companyInfo?.email) leftContentHeight += 3.5;
    if (companyInfo?.website) leftContentHeight += 3.5;

    let rightContentHeight = 12;
    if (customerInfo) {
      rightContentHeight += 5;
      if (customerInfo.legal_entity_type) rightContentHeight += 3.5;
      if (customerInfo.address) {
        const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10);
        rightContentHeight += addrLines.length * 3.5;
      }
      if (customerInfo.city && customerInfo.postal_code) rightContentHeight += 3.5;
      if (customerInfo.country) rightContentHeight += 3.5;
      if (customerInfo.nif_code) rightContentHeight += 3.5;
      if (customerInfo.vat_number) rightContentHeight += 3.5;
      if (customerInfo.phone) rightContentHeight += 3.5;
      if (customerInfo.email) rightContentHeight += 3.5;
      if (customerInfo.website) rightContentHeight += 3.5;
    }

    const boxHeight = Math.max(leftContentHeight, rightContentHeight) + 3;

    doc.setFillColor(240, 240, 240);
    doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, 2, 2, 'F');
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, 2, 2);
    doc.roundedRect(rightBoxX, yPos, rightBoxWidth, boxHeight, 2, 2);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);
    doc.text('Émetteur', leftBoxX + 5, yPos + 6);

    leftYPos = yPos + 12;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    if (companyInfo?.name) {
      doc.text(companyInfo.name.toUpperCase(), leftBoxX + 5, leftYPos);
      leftYPos += 5;
    }

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    if (companyInfo?.address) {
      const addressLines = doc.splitTextToSize(companyInfo.address, leftBoxWidth - 10);
      doc.text(addressLines, leftBoxX + 5, leftYPos);
      leftYPos += addressLines.length * 3.5;
    }

    if (companyInfo?.phone) {
      doc.text(`Tél.: ${companyInfo.phone}`, leftBoxX + 5, leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.email) {
      doc.text(`Email: ${companyInfo.email}`, leftBoxX + 5, leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.website) {
      doc.text(`Web: ${companyInfo.website}`, leftBoxX + 5, leftYPos);
      leftYPos += 3.5;
    }

    let rightYPos = yPos + 6;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);
    doc.text('Facturer à', rightBoxX + 5, rightYPos);

    rightYPos += 6;
    if (customerInfo) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      const customerName = customerInfo.company_name || customerInfo.name;
      doc.text(customerName.toUpperCase(), rightBoxX + 5, rightYPos);
      rightYPos += 5;

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      if (customerInfo.legal_entity_type) {
        doc.setFont('helvetica', 'bold');
        doc.text('Type d\'entité légale : ', rightBoxX + 5, rightYPos);
        const typeWidth = doc.getTextWidth('Type d\'entité légale : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.legal_entity_type, rightBoxX + 5 + typeWidth, rightYPos);
        rightYPos += 3.5;
      }

      if (customerInfo.address) {
        doc.setFont('helvetica', 'bold');
        doc.text('Adresse : ', rightBoxX + 5, rightYPos);
        const addrWidth = doc.getTextWidth('Adresse : ');
        doc.setFont('helvetica', 'normal');
        const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10 - addrWidth);
        doc.text(addrLines, rightBoxX + 5 + addrWidth, rightYPos);
        rightYPos += addrLines.length * 3.5;
      }
      if (customerInfo.po_box) {
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.po_box, rightBoxX + 5, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.city && customerInfo.postal_code) {
        doc.text(`${customerInfo.postal_code} ${customerInfo.city}`, rightBoxX + 5, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.country) {
        doc.text(customerInfo.country, rightBoxX + 5, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.nif_code) {
        doc.setFont('helvetica', 'bold');
        doc.text('NIF : ', rightBoxX + 5, rightYPos);
        const nifWidth = doc.getTextWidth('NIF : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.nif_code, rightBoxX + 5 + nifWidth, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.vat_number) {
        doc.setFont('helvetica', 'bold');
        doc.text('TVA : ', rightBoxX + 5, rightYPos);
        const vatWidth = doc.getTextWidth('TVA : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.vat_number, rightBoxX + 5 + vatWidth, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.phone) {
        doc.setFont('helvetica', 'bold');
        doc.text('Tél. : ', rightBoxX + 5, rightYPos);
        const phoneWidth = doc.getTextWidth('Tél. : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.phone, rightBoxX + 5 + phoneWidth, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.email) {
        doc.setFont('helvetica', 'bold');
        doc.text('Email : ', rightBoxX + 5, rightYPos);
        const emailWidth = doc.getTextWidth('Email : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.email, rightBoxX + 5 + emailWidth, rightYPos);
        rightYPos += 3.5;
      }
      if (customerInfo.website) {
        doc.setFont('helvetica', 'bold');
        doc.text('Web : ', rightBoxX + 5, rightYPos);
        const webWidth = doc.getTextWidth('Web : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.website, rightBoxX + 5 + webWidth, rightYPos);
        rightYPos += 3.5;
      }
    }

    yPos = yPos + boxHeight + 5;

    if (invoice.title && invoice.title !== `FACTURE | ${invoice.invoice_number}`) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      const titleLines = doc.splitTextToSize(invoice.title, pageWidth - 30);
      doc.text(titleLines, 15, yPos);
      yPos += titleLines.length * 5 + 5;
    }

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Montants exprimés en Francs Guinéen', pageWidth - 15, yPos, { align: 'right' });
    yPos += 5;

    doc.setFillColor(250, 250, 250);
    doc.rect(15, yPos, pageWidth - 30, 8, 'F');

    doc.setFontSize(8);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);
    doc.text('Nom / Description', 18, yPos + 5);
    doc.text('Qté', 100, yPos + 5, { align: 'center' });
    doc.text('Prix U. HT', 125, yPos + 5, { align: 'center' });
    doc.text('Remise (%)', 150, yPos + 5, { align: 'center' });
    doc.text('TVA (%)', 170, yPos + 5, { align: 'center' });
    doc.text('TTC', pageWidth - 18, yPos + 5, { align: 'right' });
    yPos += 8;

    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(15, yPos, pageWidth - 15, yPos);
    yPos += 5;

    doc.setFont('helvetica', 'normal');
    doc.setTextColor(40, 40, 40);
    if (invoiceItems && invoiceItems.length > 0) {
      invoiceItems.forEach((item: any) => {
        if (yPos > 250) {
          doc.addPage();
          yPos = 20;
        }

        const nameText = item.name || '';
        const description = item.description || '';
        const fullText = description ? `${nameText}\n${description}` : nameText;
        const lines = doc.splitTextToSize(fullText, 85);

        const discount = item.discount_rate || 0;
        const vat = item.tax_rate || 0;
        const subtotal = (item.quantity || 0) * (item.unit_price || 0);
        const afterDiscount = subtotal * (1 - discount / 100);
        const ttc = afterDiscount * (1 + vat / 100);

        lines.forEach((line: string, index: number) => {
          doc.setFontSize(7.5);
          if (index === 0) {
            doc.setFont('helvetica', 'bold');
          } else {
            doc.setFont('helvetica', 'normal');
          }
          doc.text(line, 18, yPos);

          if (index === 0) {
            doc.setFont('helvetica', 'normal');
            const formatAmount = (amount: number) => {
              return amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\s/g, ' ');
            };
            doc.text(item.quantity?.toString() || '0', 100, yPos, { align: 'center' });
            doc.text(formatAmount(item.unit_price || 0), 125, yPos, { align: 'center' });
            doc.text((discount || 0).toString(), 150, yPos, { align: 'center' });
            doc.text((vat || 0).toString(), 170, yPos, { align: 'center' });
            doc.text(formatAmount(ttc), pageWidth - 18, yPos, { align: 'right' });
          }
          yPos += 4;
        });

        yPos += 3;
      });
    }

    yPos += 3;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(15, yPos, pageWidth - 15, yPos);
    yPos += 8;

    const totalHT = (invoiceItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      return sum + subtotal;
    }, 0);
    const totalDiscount = (invoiceItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      return sum + (subtotal * (item.discount_rate || 0) / 100);
    }, 0);
    const totalAfterDiscount = totalHT - totalDiscount;
    const totalVAT = (invoiceItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
      return sum + (afterDiscount * (item.tax_rate || 0) / 100);
    }, 0);
    const totalTTC = totalAfterDiscount + totalVAT;

    const leftInfoStartY = yPos;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Conditions de règlement: ${invoice.payment_terms || '30 jours'}`, 15, yPos);
    yPos += 4;

    if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
      doc.text(`Mode de règlement: Paiement échelonné (${paymentSchedules.length} échéances)`, 15, yPos);
      yPos += 4;
    } else {
      doc.text(`Mode de règlement: ${invoice.payment_method || 'Virement bancaire'}`, 15, yPos);
      yPos += 4;
    }

    if (companyInfo?.bank_name || companyInfo?.bank_account_number || companyInfo?.bank_iban) {
      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(80, 80, 80);
      doc.text('Coordonnées bancaires pour virement:', 15, yPos);
      yPos += 4;

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      if (companyInfo?.bank_name) {
        doc.text(`Banque: ${companyInfo.bank_name}`, 15, yPos);
        yPos += 3.5;
      }
      if (companyInfo?.bank_account_number) {
        doc.text(`Compte: ${companyInfo.bank_account_number}`, 15, yPos);
        yPos += 3.5;
      }
      if (companyInfo?.bank_iban) {
        doc.text(`IBAN: ${companyInfo.bank_iban}`, 15, yPos);
        yPos += 3.5;
      }
      if (companyInfo?.bank_swift) {
        doc.text(`SWIFT: ${companyInfo.bank_swift}`, 15, yPos);
        yPos += 3.5;
      }
    }

    const rightSectionY = leftInfoStartY - 5;

    const cardX = pageWidth - 75;
    const cardY = rightSectionY;
    const cardWidth = 60;
    const cardHeight = 28;

    doc.setFillColor(245, 245, 245);
    doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 1, 1, 'F');
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.roundedRect(cardX, cardY, cardWidth, cardHeight, 1, 1);

    let cardYPos = cardY + 5;
    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);

    const formatAmount = (amount: number) => {
      return amount.toLocaleString('fr-FR', { minimumFractionDigits: 0, maximumFractionDigits: 0 }).replace(/\s/g, ' ');
    };

    doc.text('Sous-total HT:', cardX + 3, cardYPos);
    doc.text(formatAmount(totalHT), cardX + cardWidth - 3, cardYPos, { align: 'right' });
    cardYPos += 4.5;

    doc.text('Remise:', cardX + 3, cardYPos);
    doc.text(formatAmount(totalDiscount), cardX + cardWidth - 3, cardYPos, { align: 'right' });
    cardYPos += 4.5;

    doc.text('TVA:', cardX + 3, cardYPos);
    doc.text(formatAmount(totalVAT), cardX + cardWidth - 3, cardYPos, { align: 'right' });
    cardYPos += 4.5;

    doc.setDrawColor(200, 200, 200);
    doc.setLineWidth(0.2);
    doc.line(cardX + 3, cardYPos - 1, cardX + cardWidth - 3, cardYPos - 1);
    cardYPos += 3;

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(8.5);
    doc.setTextColor(30, 30, 30);
    doc.text('Total TTC:', cardX + 3, cardYPos);
    doc.text(formatAmount(totalTTC), cardX + cardWidth - 3, cardYPos, { align: 'right' });

    yPos = Math.max(yPos, cardY + cardHeight + 5);

    if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
      yPos += 4;

      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(251, 146, 60);
      doc.text('Échéancier de paiement', 15, yPos);
      yPos += 4;

      const tableX = 15;
      const tableWidth = 95;
      const colWidths = [15, 28, 28, 24];
      const rowHeight = 5;
      const headerHeight = 5.5;

      doc.setFillColor(251, 146, 60);
      doc.rect(tableX, yPos, tableWidth, headerHeight, 'F');

      doc.setFontSize(6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      let colX = tableX + 1.5;
      doc.text('#', colX, yPos + 3.5);
      colX += colWidths[0];
      doc.text('Date échéance', colX, yPos + 3.5);
      colX += colWidths[1];
      doc.text('Montant', colX, yPos + 3.5);
      colX += colWidths[2];
      doc.text('Statut', colX, yPos + 3.5);
      yPos += headerHeight;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);

      paymentSchedules.forEach((schedule, index) => {
        if (index % 2 === 0) {
          doc.setFillColor(255, 252, 245);
        } else {
          doc.setFillColor(255, 255, 255);
        }
        doc.rect(tableX, yPos, tableWidth, rowHeight, 'F');

        doc.setDrawColor(240, 240, 240);
        doc.setLineWidth(0.1);
        doc.line(tableX, yPos, tableX + tableWidth, yPos);

        doc.setTextColor(60, 60, 60);
        colX = tableX + 1.5;

        doc.text(`${schedule.installment_number}`, colX, yPos + 3.5);

        colX += colWidths[0];
        const dueDate = new Date(schedule.due_date).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: '2-digit',
          year: 'numeric'
        });
        doc.text(dueDate, colX, yPos + 3.5);

        colX += colWidths[1];
        doc.setFont('helvetica', 'bold');
        const scheduleAmount = schedule.amount.toLocaleString('fr-FR', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).replace(/\s/g, ' ');
        doc.text(scheduleAmount, colX, yPos + 3.5);

        colX += colWidths[2];
        doc.setFont('helvetica', 'normal');
        const statusText = schedule.status === 'paid' ? 'Payé' :
                          schedule.status === 'pending' ? 'En attente' :
                          'En retard';
        doc.setTextColor(
          schedule.status === 'paid' ? 34 : schedule.status === 'pending' ? 251 : 239,
          schedule.status === 'paid' ? 197 : schedule.status === 'pending' ? 146 : 68,
          schedule.status === 'paid' ? 94 : schedule.status === 'pending' ? 60 : 68
        );
        doc.text(statusText, colX, yPos + 3.5);

        yPos += rowHeight;
      });

      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.2);
      doc.rect(tableX, yPos - (paymentSchedules.length * rowHeight) - headerHeight, tableWidth, (paymentSchedules.length * rowHeight) + headerHeight);

      yPos += 6;
    }

    if (companySettings?.sales_conditions) {
      yPos += 8;
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text('Conditions de vente:', 15, yPos);
      yPos += 2;

      const boxWidth = 90;
      const boxHeight = 25;
      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.rect(15, yPos, boxWidth, boxHeight);

      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      const conditionsLines = doc.splitTextToSize(companySettings.sales_conditions, boxWidth - 4);
      doc.text(conditionsLines.slice(0, 5), 17, yPos + 4);
      yPos += boxHeight + 5;
    }

    if (stampUrl && stampDimensions) {
      try {
        yPos += 10;
        doc.setFontSize(8);
        doc.setFont('helvetica', 'normal');
        doc.text('Cachet de l\'entreprise', pageWidth - 15, yPos, { align: 'right' });
        yPos += 3;

        const maxStampWidth = 40;
        const maxStampHeight = 40;
        const stampRatio = stampDimensions.width / stampDimensions.height;
        let stampPdfWidth = maxStampWidth;
        let stampPdfHeight = maxStampWidth / stampRatio;

        if (stampPdfHeight > maxStampHeight) {
          stampPdfHeight = maxStampHeight;
          stampPdfWidth = maxStampHeight * stampRatio;
        }

        doc.addImage(stampUrl, 'PNG', pageWidth - 15 - stampPdfWidth, yPos, stampPdfWidth, stampPdfHeight);
      } catch (error) {
      }
    }

    const footerY = pageHeight - 20;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(15, footerY, pageWidth - 15, footerY);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(invoiceFooterText, 15, footerY + 6);

    doc.setFontSize(6);
    doc.setTextColor(100, 100, 100);
    doc.text(`1 / 1`, pageWidth - 15, pageHeight - 10, { align: 'right' });

    return doc;
  };

  const handleDownload = () => {
    const doc = generatePDF();
    doc.save(`facture-${invoice.invoice_number}.pdf`);
  };

  const handlePayment = async () => {
    try {
      if (!paymentSettings?.lengo_pay_enabled) {
        alert('Les paramètres de paiement Lengo Pay ne sont pas configurés pour cette entreprise.');
        return;
      }

      let amountToPay: number;
      let paymentScheduleId: string | undefined;

      // Check if invoice has payment schedules
      if (invoice.payment_type === 'installments' && paymentSchedules.length > 0) {
        // Find the first unpaid schedule
        const unpaidSchedule = paymentSchedules.find(
          (schedule) => schedule.status === 'pending' || schedule.status === 'overdue'
        );

        if (!unpaidSchedule) {
          alert('Toutes les échéances ont déjà été payées');
          return;
        }

        amountToPay = unpaidSchedule.amount;
        paymentScheduleId = unpaidSchedule.id;
      } else {
        const subtotal = invoiceItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
        const totalTax = invoiceItems.reduce((sum, item) => sum + (item.quantity * item.unit_price * item.tax_rate / 100), 0);
        amountToPay = subtotal + totalTax;
      }

      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
      const apiUrl = `${supabaseUrl}/functions/v1/lengo-pay-payment/initiate`;
      const successUrl = `${window.location.origin}/payment-callback?type=invoice&invoice_id=${invoice.id}&amount=${amountToPay}&reference=INVOICE_${invoice.invoice_number}`;
      const failureUrl = `${window.location.origin}/payment-failure?type=invoice&invoice_id=${invoice.id}&amount=${amountToPay}&reference=INVOICE_${invoice.invoice_number}`;

      const requestBody: any = {
        invoice_id: invoice.id,
        amount: amountToPay.toString(),
        currency: invoice.currency || 'GNF',
        websiteid: paymentSettings.lengo_pay_website_id,
        licenseKey: paymentSettings.lengo_pay_license_key,
        return_url: successUrl,
        failure_url: failureUrl,
        callback_url: `${supabaseUrl}/functions/v1/lengo-pay-webhook`,
      };

      // Add schedule ID if paying an installment
      if (paymentScheduleId) {
        requestBody.payment_schedule_id = paymentScheduleId;
      }

      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
        },
        body: JSON.stringify(requestBody),
      });

      const data = await response.json();


      if (data.payment_url && data.pay_id) {
        localStorage.setItem(`payment_${invoice.id}`, JSON.stringify({
          pay_id: data.pay_id,
          invoice_id: invoice.id,
          amount: amountToPay,
          payment_schedule_id: paymentScheduleId,
          timestamp: Date.now()
        }));
        window.location.href = data.payment_url;
      } else if (data.status === 'success' && data.payment_url) {
        if (data.pay_id) {
          localStorage.setItem(`payment_${invoice.id}`, JSON.stringify({
            pay_id: data.pay_id,
            invoice_id: invoice.id,
            amount: amountToPay,
            payment_schedule_id: paymentScheduleId,
            timestamp: Date.now()
          }));
        }
        window.location.href = data.payment_url;
      } else {
        const errorMsg = data.message || data.error || 'Erreur lors de la génération du lien de paiement';
        alert(`Erreur: ${errorMsg}`);
      }
    } catch (error) {
      alert('Erreur lors de l\'initialisation du paiement. Veuillez réessayer.');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <FileText className="text-white" size={32} />
          </div>
          <p className="text-gray-600 font-medium">Chargement de la facture...</p>
        </div>
      </div>
    );
  }

  if (error || !invoice) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 via-white to-blue-50 flex items-center justify-center p-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle className="text-red-600" size={32} />
          </div>
          <h2 className="text-2xl font-black text-dark mb-2">Facture introuvable</h2>
          <p className="text-gray-600 mb-6">
            La facture que vous recherchez n'existe pas ou a été supprimée.
          </p>
          <button
            onClick={() => window.location.href = getMainUrl('/')}
            className="px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
          >
            Essayer Lengo 360 gratuitement
          </button>
        </div>
      </div>
    );
  }

  const subtotal = invoiceItems.reduce((sum, item) => sum + (item.quantity * item.unit_price), 0);
  const totalTax = invoiceItems.reduce((sum, item) => sum + (item.quantity * item.unit_price * item.tax_rate / 100), 0);
  const totalTTC = subtotal + totalTax;

  const getStatusColor = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'PAID':
      case 'PAYÉE':
        return 'text-green-600 bg-green-50 border-green-200';
      case 'SENT':
      case 'ENVOYÉE':
        return 'text-blue-600 bg-blue-50 border-blue-200';
      case 'DRAFT':
      case 'BROUILLON':
        return 'text-gray-600 bg-gray-50 border-gray-200';
      case 'OVERDUE':
      case 'EN RETARD':
        return 'text-red-600 bg-red-50 border-red-200';
      case 'PARTIALLY_PAID':
      case 'PARTIELLEMENT PAYÉE':
        return 'text-orange-600 bg-orange-50 border-orange-200';
      default:
        return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status?.toUpperCase()) {
      case 'PAID': return 'PAYÉE';
      case 'SENT': return 'ENVOYÉE';
      case 'VALIDATED': return 'VALIDÉE';
      case 'DRAFT': return 'BROUILLON';
      case 'OVERDUE': return 'EN RETARD';
      case 'PARTIALLY_PAID': return 'PARTIELLEMENT PAYÉE';
      default: return status?.toUpperCase() || 'BROUILLON';
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="container mx-auto px-4 py-8">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white shadow-lg overflow-hidden">
            <div className="h-2 bg-gradient-to-r from-orange-500 to-orange-400"></div>

            <div className="p-8">
              <div className="flex items-start justify-between mb-8">
                <div className="flex items-center gap-4">
                  {logoUrl && (
                    <img src={logoUrl} alt="Logo" className="h-16 w-auto object-contain" />
                  )}
                </div>
                <div className="text-right">
                  <h1 className="text-4xl font-black text-gray-900 mb-2">{invoice.invoice_number}</h1>
                  <div className="text-sm text-gray-600 space-y-1">
                    <p><span className="font-medium">Date d'émission :</span> {invoice.issue_date ? new Date(invoice.issue_date).toLocaleDateString('fr-FR') : 'Non définie'}</p>
                    {invoice.due_date && (
                      <p><span className="font-medium">Date d'échéance :</span> {new Date(invoice.due_date).toLocaleDateString('fr-FR')}</p>
                    )}
                    {customerInfo?.client_code && (
                      <p><span className="font-medium">Code client :</span> {customerInfo.client_code}</p>
                    )}
                    {invoice.quote_id && (
                      <p><span className="font-medium">Référence devis :</span> {invoice.quote_id}</p>
                    )}
                    <div className={`inline-block px-3 py-1 rounded border font-bold text-sm mt-2 ${getStatusColor(invoice.status)}`}>
                      Statut: {getStatusLabel(invoice.status)}
                    </div>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-2 gap-6 mb-8">
                <div className="bg-gray-50 rounded-lg p-6">
                  <h3 className="font-bold text-gray-900 mb-3">Émetteur</h3>
                  <div className="space-y-1 text-sm">
                    {companyInfo?.name && <p className="font-bold text-gray-900">{companyInfo.name}</p>}
                    {companyInfo?.address && <p className="text-gray-700">{companyInfo.address}</p>}
                    {(companySettings?.email || companyInfo?.email) && (
                      <p className="text-gray-700">{companySettings?.email || companyInfo?.email}</p>
                    )}
                    {(companySettings?.phone || companyInfo?.phone) && (
                      <p className="text-gray-700">{companySettings?.phone || companyInfo?.phone}</p>
                    )}
                    {companySettings?.tax_id && (
                      <p className="text-gray-700"><span className="font-semibold">NIF :</span> {companySettings.tax_id}</p>
                    )}
                    {companySettings?.registration_number && (
                      <p className="text-gray-700"><span className="font-semibold">RCCM :</span> {companySettings.registration_number}</p>
                    )}
                  </div>
                </div>
                <div className="border border-gray-200 rounded-lg p-6">
                  <h3 className="font-bold text-gray-900 mb-3">Client</h3>
                  <div className="space-y-1 text-sm">
                    {customerInfo ? (
                      <>
                        <p className="font-bold text-gray-900">{customerInfo.company_name || customerInfo.name}</p>
                        {customerInfo.legal_entity_type && (
                          <p className="text-gray-700"><span className="font-semibold">Type d'entité légale :</span> {customerInfo.legal_entity_type}</p>
                        )}
                        {customerInfo.address && (
                          <p className="text-gray-700"><span className="font-semibold">Adresse :</span> {customerInfo.address}</p>
                        )}
                        {customerInfo.po_box && <p className="text-gray-700">{customerInfo.po_box}</p>}
                        {customerInfo.city && customerInfo.postal_code && (
                          <p className="text-gray-700">{customerInfo.postal_code} {customerInfo.city}</p>
                        )}
                        {customerInfo.country && <p className="text-gray-700">{customerInfo.country}</p>}
                        {customerInfo.nif_code && (
                          <p className="text-gray-700"><span className="font-semibold">NIF :</span> {customerInfo.nif_code}</p>
                        )}
                        {customerInfo.vat_number && (
                          <p className="text-gray-700"><span className="font-semibold">TVA :</span> {customerInfo.vat_number}</p>
                        )}
                        {customerInfo.phone && (
                          <p className="text-gray-700"><span className="font-semibold">Tél. :</span> {customerInfo.phone}</p>
                        )}
                        {customerInfo.email && (
                          <p className="text-gray-700"><span className="font-semibold">Email :</span> {customerInfo.email}</p>
                        )}
                        {customerInfo.website && (
                          <p className="text-gray-700"><span className="font-semibold">Web :</span> {customerInfo.website}</p>
                        )}
                      </>
                    ) : (
                      <p className="text-gray-500 italic">Aucune information client disponible</p>
                    )}
                  </div>
                </div>
              </div>

              <p className="text-right text-sm text-gray-600 mb-2">Montants exprimés en {invoice.currency}</p>

              <div className="border border-gray-200 rounded-lg overflow-hidden mb-8">
                <table className="w-full text-sm">
                  <thead className="bg-gray-50 border-b border-gray-200">
                    <tr>
                      <th className="text-left px-4 py-3 font-semibold text-gray-700">Nom / Description</th>
                      <th className="text-center px-4 py-3 font-semibold text-gray-700">Qté</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">Prix U. HT</th>
                      <th className="text-center px-4 py-3 font-semibold text-gray-700">Remise (%)</th>
                      <th className="text-center px-4 py-3 font-semibold text-gray-700">TVA (%)</th>
                      <th className="text-right px-4 py-3 font-semibold text-gray-700">TTC</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-gray-200">
                    {invoiceItems.map((item, index) => {
                      const itemTotal = item.quantity * item.unit_price * (1 - (item.discount_rate || 0) / 100) * (1 + item.tax_rate / 100);
                      return (
                        <tr key={index} className="hover:bg-gray-50">
                          <td className="px-4 py-3 text-gray-900">{item.name || item.description}</td>
                          <td className="px-4 py-3 text-center text-gray-700">{item.quantity}</td>
                          <td className="px-4 py-3 text-right text-gray-700">{formatCurrency(item.unit_price, '').trim()}</td>
                          <td className="px-4 py-3 text-center text-gray-700">{item.discount_rate || 0}</td>
                          <td className="px-4 py-3 text-center text-gray-700">{item.tax_rate}</td>
                          <td className="px-4 py-3 text-right font-medium text-gray-900">{formatCurrency(itemTotal, '').trim()}</td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>

              <div className="grid md:grid-cols-2 gap-8 mb-8">
                <div className="text-sm text-gray-700 space-y-1">
                  {invoice.payment_terms && (
                    <p><span className="font-semibold">Conditions de règlement:</span> {invoice.payment_terms}</p>
                  )}
                  {invoice.payment_type === 'installments' && paymentSchedules.length > 0 ? (
                    <p>
                      <span className="font-semibold">Mode de règlement:</span>
                      <span className="text-orange-600 ml-1">Paiement échelonné ({paymentSchedules.length} échéances)</span>
                    </p>
                  ) : invoice.payment_method && (
                    <p><span className="font-semibold">Mode de règlement:</span> {invoice.payment_method}</p>
                  )}
                </div>
                <div className="border-l-4 border-gray-200 pl-4 space-y-2 text-sm">
                  <div className="flex justify-between">
                    <span className="text-gray-600">Sous-total HT:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(subtotal, '').trim()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">Remise:</span>
                    <span className="font-medium text-gray-900">0</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-gray-600">TVA:</span>
                    <span className="font-medium text-gray-900">{formatCurrency(totalTax, '').trim()}</span>
                  </div>
                  <div className="flex justify-between pt-2 border-t border-gray-300">
                    <span className="font-bold text-gray-900">Total TTC:</span>
                    <span className="text-xl font-black text-gray-900">{formatCurrency(totalTTC, '').trim()}</span>
                  </div>
                </div>
              </div>

              {invoice.payment_type === 'installments' && paymentSchedules.length > 0 && (
                <div className="border-2 border-orange-200 rounded-lg p-4 mb-8 bg-orange-50">
                  <h3 className="font-semibold text-gray-900 mb-3 text-sm">Échéancier de paiement</h3>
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
                            {formatCurrency(schedule.amount, '')}
                          </span>
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {companySettings?.sales_conditions && (
                <div className="border border-gray-200 rounded-lg p-4 mb-8 bg-gray-50">
                  <h3 className="font-semibold text-gray-900 mb-2 text-sm">Conditions de vente:</h3>
                  <p className="text-xs text-gray-700 leading-relaxed whitespace-pre-wrap">{companySettings.sales_conditions}</p>
                </div>
              )}

              <div className="flex items-end justify-between mb-4">
                <button
                  onClick={handleDownload}
                  className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors font-medium"
                >
                  <Download size={18} />
                  Télécharger PDF
                </button>
                <div className="text-right">
                  {stampUrl && (
                    <div>
                      <p className="text-xs text-gray-600 mb-2">Cachet de l'entreprise</p>
                      <img src={stampUrl} alt="Cachet" className="h-24 w-auto ml-auto" />
                    </div>
                  )}
                </div>
              </div>

              {invoice.status?.toUpperCase() !== 'PAID' && invoice.status?.toUpperCase() !== 'PAYÉE' && (
                <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border-2 border-green-200 mt-8">
                  <div className="text-center mb-4">
                    <div className="w-16 h-16 bg-green-600 rounded-full flex items-center justify-center mx-auto mb-3">
                      <CreditCard className="text-white" size={32} />
                    </div>
                    <h3 className="text-lg font-bold text-dark mb-1">Payer cette facture</h3>
                    <p className="text-sm text-gray-600">Paiement sécurisé en ligne</p>
                  </div>
                  <button
                    onClick={handlePayment}
                    className="w-full py-4 bg-green-600 text-white rounded-xl hover:bg-green-700 transition-all font-bold text-lg shadow-lg hover:shadow-xl transform hover:scale-105"
                  >
                    Payer maintenant
                  </button>
                  <p className="text-xs text-gray-500 text-center mt-3">
                    Paiement sécurisé via Lengo Pay
                  </p>
                </div>
              )}

              <div className="text-center pt-4 border-t border-gray-200 mt-8">
                <p className="text-xs text-gray-500">{invoiceFooterText}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
