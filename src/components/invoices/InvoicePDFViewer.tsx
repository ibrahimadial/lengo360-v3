import { useEffect, useState, useRef } from 'react';
import { Download, X, Link as LinkIcon, Copy, Send, MessageSquare, Mail, Smartphone, ChevronDown, ChevronUp, Receipt } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { generateInvoicePDF } from '../../utils/invoicePDFGenerator';
import PaymentReceiptPDF from '../payments/PaymentReceiptPDF';

interface InvoicePDFViewerProps {
  invoice: any;
  onClose: () => void;
}

export default function InvoicePDFViewer({ invoice, onClose }: InvoicePDFViewerProps) {
  const { user } = useAuth();
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [customerInfo, setCustomerInfo] = useState<any>(null);
  const [invoiceItems, setInvoiceItems] = useState<any[]>([]);
  const [payments, setPayments] = useState<any[]>([]);
  const [paymentSchedules, setPaymentSchedules] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);
  const [paymentLink, setPaymentLink] = useState<string>('');
  const [showLinkCopied, setShowLinkCopied] = useState(false);
  const [showSendMenu, setShowSendMenu] = useState(false);
  const [showReceiptMenu, setShowReceiptMenu] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<any>(null);
  const [invoiceFooterText, setInvoiceFooterText] = useState<string>('By Lengo360');
  const sendMenuRef = useRef<HTMLDivElement>(null);
  const receiptMenuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    fetchData();
    generatePaymentLink();
  }, [invoice]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (sendMenuRef.current && !sendMenuRef.current.contains(event.target as Node)) {
        setShowSendMenu(false);
      }
      if (receiptMenuRef.current && !receiptMenuRef.current.contains(event.target as Node)) {
        setShowReceiptMenu(false);
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const generatePaymentLink = () => {
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
    const link = `${baseUrl}/pay-invoice/${invoice.id}`;
    setPaymentLink(link);
  };

  const copyPaymentLink = async () => {
    try {
      await navigator.clipboard.writeText(paymentLink);
      setShowLinkCopied(true);
      setTimeout(() => setShowLinkCopied(false), 2000);
    } catch (error) {
    }
  };

  const sendViaSMS = async () => {
    try {
      if (!customerInfo?.phone) {
        alert('Le client n\'a pas de numéro de téléphone enregistré.');
        return;
      }

      if (!paymentLink) {
        alert('Erreur: Le lien de paiement n\'a pas été généré.');
        return;
      }

      const customerName = customerInfo?.company_name || customerInfo?.name || 'Client';
      const message = `Bonjour ${customerName},\n\nVoici votre facture ${invoice.invoice_number}.\nVous pouvez la consulter et la payer en ligne via ce lien :\n${paymentLink}\n\nCordialement,\n${companyInfo?.name}`;


      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-invoice-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            company_id: profileData.company_id,
            to: customerInfo.phone,
            message: message,
          }),
        }
      );

      const result = await response.json();


      if (response.ok && result.success) {
        alert('SMS envoyé avec succès !');
      } else {
        const errorDetails = result.details ? `\n\nDétails: ${JSON.stringify(result.details)}` : '';
        alert(`Erreur lors de l'envoi du SMS: ${result.error || 'Erreur inconnue'}${errorDetails}`);
      }
    } catch (error) {
      alert(`Erreur lors de l'envoi du SMS: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
    setShowSendMenu(false);
  };

  const sendViaWhatsApp = () => {
    if (!customerInfo?.phone) {
      alert('Le client n\'a pas de numéro de téléphone enregistré.');
      return;
    }

    const customerName = customerInfo?.company_name || customerInfo?.name || 'Client';
    const message = `Bonjour ${customerName},\n\nVoici votre facture ${invoice.invoice_number}.\nVous pouvez la consulter et la payer en ligne via ce lien :\n${paymentLink}\n\nCordialement,\n${companyInfo?.name}`;

    const phone = customerInfo.phone.replace(/\D/g, '');
    const whatsappUrl = `https://wa.me/${phone}?text=${encodeURIComponent(message)}`;
    window.open(whatsappUrl, '_blank');
    setShowSendMenu(false);
  };

  const sendViaEmail = async () => {
    if (!customerInfo?.email) {
      alert('Le client n\'a pas d\'adresse email enregistrée.');
      return;
    }

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      const customerName = customerInfo?.company_name || customerInfo?.name || 'Client';
      const subject = `Facture ${invoice.invoice_number} - ${companyInfo?.name}`;
      const invoiceCurrency = invoice.currency || companySettings?.currency || 'GNF';
      const formattedAmount = formatCurrency(invoice.total_amount || 0, invoiceCurrency);
      const content = `Bonjour ${customerName},\n\nVeuillez trouver ci-joint votre facture ${invoice.invoice_number}.\n\nVous pouvez consulter et payer votre facture en ligne via ce lien :\n${paymentLink}\n\nMontant total : ${formattedAmount}\nDate d'échéance : ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('fr-FR') : 'N/A'}\n\nCordialement,\n${companyInfo?.name}`;

      const html = `
        <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #333;">
          <h2 style="color: #2563eb;">Facture ${invoice.invoice_number}</h2>
          <p>Bonjour ${customerName},</p>
          <p>Veuillez trouver ci-joint votre facture <strong>${invoice.invoice_number}</strong>.</p>
          <div style="background: linear-gradient(135deg, #3b82f6 0%, #2563eb 100%); padding: 20px; border-radius: 10px; margin: 20px 0; text-align: center;">
            <p style="color: white; margin: 0 0 15px 0; font-size: 16px;">Vous pouvez consulter et payer votre facture en ligne :</p>
            <a href="${paymentLink}" style="display: inline-block; background: white; color: #2563eb; padding: 12px 30px; text-decoration: none; border-radius: 6px; font-weight: bold; font-size: 16px;">Voir et payer la facture</a>
          </div>
          <div style="background: #f3f4f6; padding: 15px; border-radius: 8px; margin: 20px 0;">
            <p style="margin: 5px 0;"><strong>Montant total :</strong> ${formattedAmount}</p>
            <p style="margin: 5px 0;"><strong>Date d'échéance :</strong> ${invoice.due_date ? new Date(invoice.due_date).toLocaleDateString('fr-FR') : 'N/A'}</p>
          </div>
          <p>Cordialement,</p>
          <p><strong>${companyInfo?.name}</strong></p>
        </div>
      `;

      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-email`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session?.access_token}`,
          },
          body: JSON.stringify({
            companyId: profileData.company_id,
            to: customerInfo.email,
            subject: subject,
            content: content,
            html: html,
          }),
        }
      );

      const result = await response.json();

      if (response.ok && result.success) {
        alert('✅ Email envoyé avec succès !');
      } else {
        alert(`❌ Erreur lors de l'envoi de l'email: ${result.error || 'Erreur inconnue'}`);
      }
    } catch (error) {
      alert(`❌ Erreur lors de l'envoi de l'email: ${error instanceof Error ? error.message : 'Erreur inconnue'}`);
    }
    setShowSendMenu(false);
  };

  const fetchData = async () => {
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

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: company } = await supabase
          .from('companies')
          .select('*')
          .eq('id', profileData.company_id)
          .maybeSingle();

        setCompanyInfo(company);

        const { data: settings } = await supabase
          .from('company_settings')
          .select('*')
          .eq('company_id', profileData.company_id)
          .maybeSingle();

        setCompanySettings(settings);

        if (company?.logo_url) {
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
            img.src = company.logo_url;
          } catch (error) {
                      }
        }

        if (company?.stamp_url) {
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
            img.src = company.stamp_url;
          } catch (error) {
                      }
        }
      }

      if (invoice.customer) {
        setCustomerInfo(invoice.customer);
      } else if (invoice.customer_id) {
        const { data: customer } = await supabase
          .from('customers')
          .select('*')
          .eq('id', invoice.customer_id)
          .maybeSingle();

        setCustomerInfo(customer);
      }

      if (invoice.id) {
        const { data: items } = await supabase
          .from('invoice_items')
          .select('*')
          .eq('invoice_id', invoice.id)
          .order('order_index');

        setInvoiceItems(items || []);

        const { data: paymentsData } = await supabase
          .from('payments')
          .select('*')
          .eq('invoice_id', invoice.id)
          .order('payment_date', { ascending: false });

        setPayments(paymentsData || []);

        const { data: schedulesData } = await supabase
          .from('payment_schedules')
          .select('*')
          .eq('invoice_id', invoice.id)
          .order('installment_number');

        setPaymentSchedules(schedulesData || []);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    return generateInvoicePDF({
      invoice,
      companyInfo,
      companySettings,
      customerInfo,
      invoiceItems,
      payments,
      paymentSchedules,
      logoUrl,
      logoDimensions,
      stampUrl,
      stampDimensions,
      invoiceFooterText
    });
  };

  const generatePDFOld = () => {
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

    // S'assurer que yPos est en dessous des informations de facture en haut à droite
    yPos = Math.max(yPos, rightInfoYPos + 10);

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
      doc.setFont('helvetica', 'bold');
      doc.text('Tél.: ', leftBoxX + 5, leftYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(companyInfo.phone, leftBoxX + 5 + doc.getTextWidth('Tél.: '), leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.email) {
      doc.setFont('helvetica', 'bold');
      doc.text('Email: ', leftBoxX + 5, leftYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(companyInfo.email, leftBoxX + 5 + doc.getTextWidth('Email: '), leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.tax_id && companySettings?.show_nif_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('NIF: ', leftBoxX + 5, leftYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(companyInfo.tax_id, leftBoxX + 5 + doc.getTextWidth('NIF: '), leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.vat_number && companySettings?.show_vat_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('TVA: ', leftBoxX + 5, leftYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(companyInfo.vat_number, leftBoxX + 5 + doc.getTextWidth('TVA: '), leftYPos);
      leftYPos += 3.5;
    }
    if (companyInfo?.website && companySettings?.show_website_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('Web: ', leftBoxX + 5, leftYPos);
      doc.setFont('helvetica', 'normal');
      doc.text(companyInfo.website, leftBoxX + 5 + doc.getTextWidth('Web: '), leftYPos);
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

    // Statut de la facture - encadré visible
    const statusLabel = getStatusLabel(invoice.status);
    const statusColor = getStatusColor(invoice.status);
    const statusBoxWidth = 45;
    const statusBoxHeight = 8;
    const statusBoxX = pageWidth - 15 - statusBoxWidth;

    // Fond coloré pour le statut
    doc.setFillColor(statusColor[0], statusColor[1], statusColor[2]);
    doc.roundedRect(statusBoxX, yPos, statusBoxWidth, statusBoxHeight, 1.5, 1.5, 'F');

    // Texte du statut en blanc
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(255, 255, 255);
    doc.text(`STATUT: ${statusLabel}`, statusBoxX + statusBoxWidth / 2, yPos + 5.5, { align: 'center' });

    doc.setFontSize(8);
    doc.setTextColor(100, 100, 100);
    doc.text('Montants exprimés en Francs Guinéen', 15, yPos + 4);
    yPos += statusBoxHeight + 2;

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

    if (payments && payments.length > 0) {
      yPos += 4;

      doc.setFontSize(7);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(251, 146, 60);
      doc.text('Récapitulatif des paiements', 15, yPos);
      yPos += 4;

      const tableX = 15;
      const tableWidth = 110;
      const colWidths = [18, 25, 25, 42];
      const rowHeight = 5;
      const headerHeight = 5.5;

      doc.setFillColor(251, 146, 60);
      doc.rect(tableX, yPos, tableWidth, headerHeight, 'F');

      doc.setFontSize(6);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(255, 255, 255);
      let colX = tableX + 1.5;
      doc.text('Date', colX, yPos + 3.5);
      colX += colWidths[0];
      doc.text('Payé', colX, yPos + 3.5);
      colX += colWidths[1];
      doc.text('Reste', colX, yPos + 3.5);
      colX += colWidths[2];
      doc.text('Méthode', colX, yPos + 3.5);
      yPos += headerHeight;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(6);

      let cumulativePaid = 0;
      const sortedPayments = [...payments].sort((a, b) =>
        new Date(a.payment_date).getTime() - new Date(b.payment_date).getTime()
      );

      sortedPayments.forEach((payment, index) => {
        cumulativePaid += parseFloat(payment.amount) || 0;
        const remaining = totalTTC - cumulativePaid;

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

        const paymentDate = new Date(payment.payment_date).toLocaleDateString('fr-FR', {
          day: '2-digit',
          month: '2-digit'
        });
        doc.text(paymentDate, colX, yPos + 3.5);

        colX += colWidths[0];
        doc.setTextColor(34, 197, 94);
        doc.setFont('helvetica', 'bold');
        doc.text(formatAmount(parseFloat(payment.amount)), colX, yPos + 3.5);

        colX += colWidths[1];
        doc.setTextColor(remaining > 0 ? 239 : 34, remaining > 0 ? 68 : 197, remaining > 0 ? 68 : 94);
        doc.text(formatAmount(remaining), colX, yPos + 3.5);

        colX += colWidths[2];
        doc.setTextColor(70, 70, 70);
        doc.setFont('helvetica', 'normal');
        let method = payment.payment_method || 'N/A';
        if (payment.payment_number) {
          method = `${method} N°${payment.payment_number}`;
        }
        const truncatedMethod = method.length > 25 ? method.substring(0, 23) + '..' : method;
        doc.text(truncatedMethod, colX, yPos + 3.5);

        yPos += rowHeight;
      });

      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.2);
      doc.rect(tableX, yPos - (sortedPayments.length * rowHeight) - headerHeight, tableWidth, (sortedPayments.length * rowHeight) + headerHeight);

      yPos += 2;

      const totalPaid = payments.reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0);
      const finalRemaining = totalTTC - totalPaid;

      doc.setFillColor(248, 248, 248);
      doc.roundedRect(tableX, yPos, tableWidth, 6, 0.5, 0.5, 'F');
      doc.setDrawColor(220, 220, 220);
      doc.setLineWidth(0.2);
      doc.roundedRect(tableX, yPos, tableWidth, 6, 0.5, 0.5);

      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(60, 60, 60);
      doc.text('Total payé:', tableX + 2, yPos + 4);
      doc.setTextColor(34, 197, 94);
      doc.text(formatAmount(totalPaid), tableX + 22, yPos + 4);

      doc.setTextColor(60, 60, 60);
      doc.text('Reste:', tableX + 50, yPos + 4);
      doc.setTextColor(finalRemaining > 0 ? 239 : 34, finalRemaining > 0 ? 68 : 197, finalRemaining > 0 ? 68 : 94);
      doc.text(formatAmount(finalRemaining), tableX + tableWidth - 2, yPos + 4, { align: 'right' });

      yPos += 10;
    }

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
        doc.text(formatAmount(schedule.amount), colX, yPos + 3.5);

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

        const maxStampWidth = 35;
        const maxStampHeight = 28;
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

  const handlePreview = () => {
    const doc = generatePDF();
    const pdfBlob = doc.output('blob');
    const pdfUrl = URL.createObjectURL(pdfBlob);
    window.open(pdfUrl, '_blank');
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-2xl shadow-2xl p-8">
          <div className="flex flex-col items-center gap-4">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
            <p className="text-gray-600">Chargement des données...</p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-hidden flex flex-col">
        <div className="flex items-center justify-between p-6 border-b border-gray-200">
          <div>
            <h2 className="text-2xl font-black text-dark">Aperçu de la facture</h2>
            <p className="text-sm text-gray-600 mt-1">{invoice.invoice_number}</p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} className="text-gray-600" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-6">
          <div className="space-y-4">
            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-dark mb-2">Informations de la facture</h3>
              <div className="grid grid-cols-2 gap-3 text-sm">
                <div>
                  <span className="text-gray-600">Numéro:</span>
                  <span className="ml-2 font-medium">{invoice.invoice_number}</span>
                </div>
                <div>
                  <span className="text-gray-600">Date d'émission:</span>
                  <span className="ml-2 font-medium">{new Date(invoice.issue_date).toLocaleDateString('fr-FR')}</span>
                </div>
                {invoice.due_date && (
                  <div>
                    <span className="text-gray-600">Date d'échéance:</span>
                    <span className="ml-2 font-medium">{new Date(invoice.due_date).toLocaleDateString('fr-FR')}</span>
                  </div>
                )}
                <div>
                  <span className="text-gray-600">Montant total:</span>
                  <span className="ml-2 font-bold text-primary">{formatCurrency(invoice.total_amount || 0, invoice.currency || companySettings?.currency || 'GNF')}</span>
                </div>
                {payments && payments.length > 0 && (() => {
                  const totalPaid = payments.reduce((sum, p) => sum + parseFloat(p.amount || '0'), 0);
                  const amountDue = invoice.total_amount - totalPaid;
                  const isOverpaid = amountDue < 0;

                  return (
                    <>
                      <div>
                        <span className="text-gray-600">Montant payé:</span>
                        <span className="ml-2 font-bold text-green-600">
                          {formatCurrency(totalPaid, invoice.currency)}
                        </span>
                      </div>
                      {isOverpaid ? (
                        <div>
                          <span className="text-gray-600">Trop-perçu:</span>
                          <span className="ml-2 font-bold text-orange-600">
                            {formatCurrency(Math.abs(amountDue), invoice.currency)}
                          </span>
                        </div>
                      ) : (
                        <div>
                          <span className="text-gray-600">Reste à payer:</span>
                          <span className="ml-2 font-bold text-red-600">
                            {formatCurrency(amountDue, invoice.currency)}
                          </span>
                        </div>
                      )}
                    </>
                  );
                })()}
                {invoice.payment_type === 'installments' && paymentSchedules.length > 0 && (
                  <div className="col-span-2">
                    <span className="text-gray-600">Mode de paiement:</span>
                    <span className="ml-2 font-medium text-orange-600">Paiement échelonné ({paymentSchedules.length} échéances)</span>
                  </div>
                )}
              </div>
            </div>

            {invoice.payment_type === 'installments' && paymentSchedules.length > 0 && (
              <div className="bg-orange-50 rounded-lg p-4 border border-orange-200">
                <h3 className="font-semibold text-dark mb-2">Échéancier de paiement</h3>
                <div className="space-y-2">
                  {paymentSchedules.map((schedule, index) => (
                    <div key={index} className="flex justify-between items-center text-sm border-b border-orange-200 pb-2 last:border-0">
                      <div>
                        <span className="font-medium text-gray-900">Échéance {schedule.installment_number}</span>
                        <span className="text-gray-600 ml-2">
                          - {new Date(schedule.due_date).toLocaleDateString('fr-FR')}
                        </span>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-2 py-0.5 text-xs rounded ${
                          schedule.status === 'paid' ? 'bg-green-100 text-green-700' :
                          schedule.status === 'pending' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-red-100 text-red-700'
                        }`}>
                          {schedule.status === 'paid' ? 'Payé' :
                           schedule.status === 'pending' ? 'En attente' :
                           'En retard'}
                        </span>
                        <span className="font-bold text-gray-900">
                          {formatCurrency(schedule.amount, invoice.currency)}
                        </span>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {customerInfo && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-dark mb-2">Client</h3>
                <p className="text-sm font-medium">
                  {customerInfo.company_name || customerInfo.name}
                </p>
                {customerInfo.legal_entity_type && (
                  <p className="text-sm text-gray-600">
                    <span className="font-semibold">Type d'entité légale :</span> {customerInfo.legal_entity_type}
                  </p>
                )}
                {customerInfo.address && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">Adresse :</span> {customerInfo.address}</p>
                )}
                {customerInfo.po_box && (
                  <p className="text-sm text-gray-600">{customerInfo.po_box}</p>
                )}
                {customerInfo.nif_code && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">NIF :</span> {customerInfo.nif_code}</p>
                )}
                {customerInfo.vat_number && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">TVA :</span> {customerInfo.vat_number}</p>
                )}
                {customerInfo.phone && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">Tél. :</span> {customerInfo.phone}</p>
                )}
                {customerInfo.email && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">Email :</span> {customerInfo.email}</p>
                )}
                {customerInfo.website && (
                  <p className="text-sm text-gray-600"><span className="font-semibold">Web :</span> {customerInfo.website}</p>
                )}
              </div>
            )}

            <div className="bg-gray-50 rounded-lg p-4">
              <h3 className="font-semibold text-dark mb-2">Articles ({invoiceItems.length})</h3>
              <div className="space-y-2">
                {invoiceItems.length === 0 ? (
                  <div className="text-center py-6 bg-yellow-50 border border-yellow-200 rounded-lg">
                    <p className="text-sm text-yellow-700 font-medium">
                      ⚠️ Aucun article trouvé pour cette facture
                    </p>
                    <p className="text-xs text-yellow-600 mt-1">
                      La commande d'origine n'avait probablement pas d'articles.
                    </p>
                  </div>
                ) : (
                  invoiceItems.map((item, index) => {
                    // Calculer le total si non disponible
                    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
                    const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
                    const itemTotal = afterDiscount * (1 + (item.tax_rate || 0) / 100);
                    const displayTotal = item.total || itemTotal;

                    return (
                      <div key={index} className="text-sm border-b border-gray-200 pb-2 last:border-0">
                        <div className="flex justify-between">
                          <span className="font-medium">{item.name}</span>
                          <span className="font-semibold">{formatCurrency(displayTotal, invoice.currency)}</span>
                        </div>
                        {item.description && (
                          <p className="text-xs text-gray-600 mt-1">{item.description}</p>
                        )}
                        <div className="text-xs text-gray-500 mt-1">
                          Qté: {item.quantity} × {formatCurrency(item.unit_price, invoice.currency)} | TVA: {item.tax_rate || 0}%
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {payments && payments.length > 0 && (
              <div className="bg-gray-50 rounded-lg p-4">
                <h3 className="font-semibold text-dark mb-2">Paiements ({payments.length})</h3>
                <div className="space-y-2">
                  {payments.map((payment, index) => (
                    <div key={index} className="text-sm border-b border-gray-200 pb-2 last:border-0">
                      <div className="flex justify-between items-center">
                        <div className="flex-1">
                          <div className="flex items-center gap-2">
                            <span className="font-medium">
                              {new Date(payment.payment_date).toLocaleDateString('fr-FR')}
                            </span>
                            <span className="text-xs px-2 py-0.5 bg-blue-100 text-blue-700 rounded">
                              {payment.payment_method}
                            </span>
                          </div>
                          {payment.payment_number && (
                            <p className="text-xs text-gray-600 mt-1">Réf: {payment.payment_number}</p>
                          )}
                        </div>
                        <div className="flex items-center gap-2">
                          <span className="font-bold text-green-600">
                            {formatCurrency(parseFloat(payment.amount), payment.currency)}
                          </span>
                          <button
                            onClick={() => setSelectedPaymentForReceipt(payment)}
                            className="p-1.5 text-green-600 hover:bg-green-50 rounded-lg transition-colors"
                            title="Générer le reçu"
                          >
                            <Receipt size={16} />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="p-6 border-t border-gray-200 bg-gray-50 space-y-4">
          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-center gap-2 mb-3">
              <LinkIcon size={18} className="text-blue-600" />
              <h4 className="font-semibold text-dark text-sm">Lien de paiement en ligne</h4>
            </div>
            <div className="flex items-stretch gap-3">
              <input
                type="text"
                value={paymentLink}
                readOnly
                className="flex-1 px-4 py-3 bg-white border border-blue-200 rounded-lg text-sm text-gray-700 focus:outline-none focus:ring-2 focus:ring-blue-500"
              />
              <button
                onClick={copyPaymentLink}
                className="flex items-center justify-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-semibold whitespace-nowrap min-w-[120px]"
              >
                <Copy size={18} />
                {showLinkCopied ? 'Copié !' : 'Copier'}
              </button>
              <div className="relative" ref={sendMenuRef}>
                <button
                  onClick={() => setShowSendMenu(!showSendMenu)}
                  className="flex items-center justify-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-semibold shadow-lg whitespace-nowrap min-w-[120px]"
                >
                  <Send size={20} />
                  Envoyer
                  <ChevronDown size={16} className={`transition-transform ${showSendMenu ? 'rotate-180' : ''}`} />
                </button>

                {showSendMenu && (
                  <div className="absolute right-0 bottom-full mb-2 w-56 bg-white rounded-lg shadow-xl border border-gray-200 py-2 z-50">
                    <button
                      onClick={sendViaSMS}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Smartphone size={20} className="text-blue-600" />
                      </div>
                      <div>
                        <div className="font-semibold text-dark text-sm">Par SMS</div>
                        <div className="text-xs text-gray-500">Via Lengo SMS</div>
                      </div>
                    </button>
                    <button
                      onClick={sendViaWhatsApp}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                        <MessageSquare size={20} className="text-green-600" />
                      </div>
                      <div>
                        <div className="font-semibold text-dark text-sm">Par WhatsApp</div>
                        <div className="text-xs text-gray-500">Messagerie instantanée</div>
                      </div>
                    </button>
                    <button
                      onClick={sendViaEmail}
                      className="w-full flex items-center gap-3 px-4 py-3 hover:bg-gray-50 transition-colors text-left"
                    >
                      <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                        <Mail size={20} className="text-purple-600" />
                      </div>
                      <div>
                        <div className="font-semibold text-dark text-sm">Par Email</div>
                        <div className="text-xs text-gray-500">Courrier électronique</div>
                      </div>
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>

          <div className="flex gap-3">
            <button
              onClick={handlePreview}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-white border-2 border-orange-500 text-orange-600 rounded-lg hover:bg-orange-50 hover:border-orange-600 hover:shadow-md hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 font-medium text-sm"
            >
              Aperçu PDF
            </button>
            <button
              onClick={handleDownload}
              className="flex-1 flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-orange-500 to-orange-600 text-white rounded-lg hover:from-orange-600 hover:to-orange-700 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 font-medium text-sm"
            >
              <Download size={18} />
              Télécharger PDF
            </button>
            {payments.length > 0 && (
              <div className="flex-1 relative" ref={receiptMenuRef}>
                <button
                  onClick={() => {
                    if (payments.length === 1) {
                      setSelectedPaymentForReceipt(payments[0]);
                    } else {
                      setShowReceiptMenu(!showReceiptMenu);
                    }
                  }}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-green-500 to-green-600 text-white rounded-lg hover:from-green-600 hover:to-green-700 hover:shadow-lg hover:scale-[1.02] active:scale-[0.98] transition-all duration-200 font-medium text-sm"
                  title={payments.length === 1 ? "Télécharger le reçu" : "Choisir un paiement"}
                >
                  <Receipt size={18} />
                  Reçu
                  {payments.length > 1 && <ChevronUp size={16} />}
                </button>

                {showReceiptMenu && payments.length > 1 && (
                  <div className="absolute bottom-full right-0 mb-2 w-80 bg-white rounded-xl shadow-2xl border border-gray-200 z-50 overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-200">
                    <div className="p-3 bg-gradient-to-r from-green-500 to-green-600">
                      <p className="text-sm font-semibold text-white">Choisir un paiement</p>
                    </div>
                    <div className="max-h-64 overflow-y-auto">
                      {payments.map((payment, index) => (
                        <button
                          key={index}
                          onClick={() => {
                            setSelectedPaymentForReceipt(payment);
                            setShowReceiptMenu(false);
                          }}
                          className="w-full px-4 py-3 text-left hover:bg-gradient-to-r hover:from-green-50 hover:to-green-100 hover:scale-[1.01] transition-all duration-150 border-b border-gray-100 last:border-0"
                        >
                          <div className="flex items-center justify-between">
                            <div className="flex-1">
                              <div className="flex items-center gap-2">
                                <span className="text-sm font-medium text-gray-900">
                                  {new Date(payment.payment_date).toLocaleDateString('fr-FR')}
                                </span>
                                <span className="text-xs px-2 py-0.5 bg-gradient-to-r from-blue-500 to-blue-600 text-white rounded-full font-medium">
                                  {payment.payment_method}
                                </span>
                              </div>
                              {payment.payment_number && (
                                <p className="text-xs text-gray-600 mt-1">Réf: {payment.payment_number}</p>
                              )}
                            </div>
                            <span className="font-bold text-green-600 text-sm ml-2">
                              {formatCurrency(parseFloat(payment.amount), payment.currency)}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {selectedPaymentForReceipt && (
        <PaymentReceiptPDF
          payment={selectedPaymentForReceipt}
          onClose={() => setSelectedPaymentForReceipt(null)}
        />
      )}
    </div>
  );
}
