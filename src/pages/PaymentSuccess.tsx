import { useEffect, useState } from 'react';
import { CheckCircle, Download, Home, FileText, Loader } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';

export default function PaymentSuccess() {
  const { currency } = useCompanyCurrency();
  const [paymentDetails, setPaymentDetails] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [invoice, setInvoice] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [verifyingPayment, setVerifyingPayment] = useState(true);
  const [invoiceFooterText, setInvoiceFooterText] = useState<string>('By Lengo360');

  useEffect(() => {
    const loadPaymentInfo = async () => {
      // Load platform settings for invoice footer text
      const { data: platformSettings } = await supabase
        .from('platform_settings')
        .select('invoice_footer_text')
        .maybeSingle();

      if (platformSettings?.invoice_footer_text) {
        setInvoiceFooterText(platformSettings.invoice_footer_text);
      }

      const urlParams = new URLSearchParams(window.location.search);
      const pay_id = urlParams.get('pay_id') || urlParams.get('transaction');
      const amount = urlParams.get('amount');
      const type = urlParams.get('type');
      const reference = urlParams.get('reference');
      let invoice_id = urlParams.get('invoice_id');

      // Si pay_id existe mais pas invoice_id, chercher dans la base de données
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
        type: type || (invoice_id ? 'invoice' : 'subscription'),
        reference,
        invoice_id,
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
        await verifyPaymentStatus(pay_id, invoice_id);
      } else {
        setVerifyingPayment(false);
      }
    };

    loadPaymentInfo();
  }, []);

  const verifyPaymentStatus = async (pay_id: string | null, invoice_id: string) => {
    try {
      if (!pay_id) {
        setVerifyingPayment(false);
        return;
      }

      const { data: paymentLink } = await supabase
        .from('invoice_payment_links')
        .select('status, paid_at')
        .eq('pay_id', pay_id)
        .maybeSingle();

      if (paymentLink?.status === 'success') {
        const { data: invoice } = await supabase
          .from('invoices')
          .select('status, paid_at')
          .eq('id', invoice_id)
          .maybeSingle();

        if (invoice) {
          if (invoice.status !== 'paid' && invoice.status !== 'partially_paid') {
            await supabase
              .from('invoices')
              .update({
                status: 'paid',
                paid_at: new Date().toISOString(),
                updated_at: new Date().toISOString()
              })
              .eq('id', invoice_id);

          }
        }
      }
    } catch (error) {
    } finally {
      setVerifyingPayment(false);
    }
  };

  const loadInvoiceDetails = async (invoiceId: string) => {
    try {
      const { data: invoiceData } = await supabase
        .from('invoices')
        .select(`
          *,
          customer:customers(*)
        `)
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

        const mergedSettings = {
          ...company,
          ...settings,
          name: company?.name || settings?.company_name,
          address: company?.address || settings?.address,
          phone: company?.phone || settings?.phone,
          email: company?.email || settings?.email,
          website: company?.website || settings?.website,
        };


        setCompanySettings(mergedSettings);
      }
    } catch (error) {
    }
  };

  const handleDownloadReceipt = async () => {
    if (!paymentDetails) return;

    setLoading(true);
    try {
      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      const pageWidth = doc.internal.pageSize.getWidth();
      const margin = 20;
      let yPos = 0;

      doc.setFillColor(251, 146, 60);
      doc.rect(0, 0, pageWidth, 45, 'F');

      const receiptId = paymentDetails.pay_id?.substring(0, 12).toUpperCase() || 'N/A';
      const verificationUrl = `${window.location.origin}/verify-receipt/${paymentDetails.pay_id}`;
      const qrCodeUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=${encodeURIComponent(verificationUrl)}`;

      try {
        const qrImage = new Image();
        qrImage.crossOrigin = 'anonymous';
        await new Promise((resolve, reject) => {
          qrImage.onload = resolve;
          qrImage.onerror = reject;
          qrImage.src = qrCodeUrl;
        });
        doc.addImage(qrImage, 'PNG', pageWidth - 35, 10, 25, 25);

        doc.setFontSize(5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(255, 255, 255);
        doc.text('Vérifier', pageWidth - 22.5, 37, { align: 'center' });
      } catch (error) {
      }

      yPos = 22;

      doc.setTextColor(255, 255, 255);
      doc.setFontSize(28);
      doc.setFont('helvetica', 'bold');
      doc.text('REÇU DE PAIEMENT', pageWidth / 2, yPos, { align: 'center' });

      yPos += 10;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.text(`N° ${receiptId}`, pageWidth / 2, yPos, { align: 'center' });

      yPos = 60;

      doc.setFillColor(240, 253, 244);
      doc.roundedRect(margin, yPos, pageWidth - margin * 2, 15, 3, 3, 'F');

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(22, 163, 74);
      doc.text('PAIEMENT CONFIRMÉ', pageWidth / 2, yPos + 10, { align: 'center' });

      yPos += 30;

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(14);
      doc.setTextColor(0, 0, 0);
      doc.text('Détails de la Transaction', margin, yPos);

      yPos += 15;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(11);

      const addDetailRow = (label: string, value: string) => {
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(100, 100, 100);
        doc.text(label, margin, yPos);

        doc.setFont('helvetica', 'bold');
        doc.setTextColor(0, 0, 0);
        doc.text(value, pageWidth - margin, yPos, { align: 'right' });

        yPos += 10;
        doc.setDrawColor(220, 220, 220);
        doc.line(margin, yPos - 3, pageWidth - margin, yPos - 3);
        yPos += 5;
      };

      if (paymentDetails.amount) {
        const formattedAmount = parseFloat(paymentDetails.amount).toLocaleString('fr-FR', {
          minimumFractionDigits: 0,
          maximumFractionDigits: 0
        }).replace(/\s/g, ' ');
        addDetailRow('Montant Payé:', `${formattedAmount} {currency}`);
      }

      if (paymentDetails.type) {
        const typeLabel = paymentDetails.type === 'invoice' ? 'Facture' : 'Abonnement';
        addDetailRow('Type de Paiement:', typeLabel);
      }

      if (paymentDetails.pay_id) {
        addDetailRow('Transaction ID:', paymentDetails.pay_id);
      }

      if (paymentDetails.reference) {
        addDetailRow('Référence:', paymentDetails.reference);
      }

      addDetailRow('Date et Heure:', paymentDetails.date);

      yPos += 10;

      const footerY = yPos;

      doc.setFillColor(239, 246, 255);
      doc.roundedRect(margin, footerY, pageWidth - margin * 2, 20, 2, 2, 'F');
      doc.setDrawColor(200, 220, 240);
      doc.setLineWidth(0.2);
      doc.roundedRect(margin, footerY, pageWidth - margin * 2, 20, 2, 2);

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(70, 100, 140);
      doc.text('Ce reçu confirme que votre paiement a été traité avec succès.', pageWidth / 2, footerY + 7, { align: 'center' });

      doc.setFont('helvetica', 'bold');
      doc.setTextColor(251, 146, 60);
      const companyName = companySettings?.name || invoice?.customer?.company_name || 'Lengo360';
      doc.text(`${companyName} vous remercie pour votre confiance.`, pageWidth / 2, footerY + 14, { align: 'center' });

      if (companySettings?.stamp_url) {
        try {
          const stampImg = new Image();
          stampImg.crossOrigin = 'anonymous';
          await new Promise((resolve, reject) => {
            stampImg.onload = resolve;
            stampImg.onerror = reject;
            stampImg.src = companySettings.stamp_url;
          });

          const maxStampWidth = 40;
          const maxStampHeight = 40;
          const stampWidth = maxStampWidth;
          const stampHeight = maxStampHeight;

          doc.addImage(stampImg, 'PNG', pageWidth - margin - stampWidth - 5, footerY + 25, stampWidth, stampHeight);

          doc.setFontSize(7);
          doc.setFont('helvetica', 'italic');
          doc.setTextColor(120, 120, 120);
          doc.text('Cachet', pageWidth - margin - stampWidth/2 - 5, footerY + 68, { align: 'center' });
        } catch (error) {
        }
      }

      yPos = footerY + 70;

      doc.setFontSize(8);
      doc.setTextColor(120, 120, 120);
      doc.text('Généré par Lengo360 - Plateforme de Gestion d\'Entreprise', pageWidth / 2, yPos, { align: 'center' });
      doc.text(`Date de génération: ${new Date().toLocaleString('fr-FR')}`, pageWidth / 2, yPos + 5, { align: 'center' });

      doc.save(`Recu-Paiement-${paymentDetails.pay_id || Date.now()}.pdf`);
    } catch (error) {
      alert('Erreur lors de la génération du reçu');
    } finally {
      setLoading(false);
    }
  };

  const handleDownloadInvoice = async () => {
    if (!invoice || !companySettings) {
      alert('Impossible de télécharger la facture. Données manquantes.');
      return;
    }

    setLoading(true);
    try {
      const jsPDF = (await import('jspdf')).default;
      const doc = new jsPDF();

      const pageWidth = doc.internal.pageSize.getWidth();
      const pageHeight = doc.internal.pageSize.getHeight();
      let yPos = 20;

      doc.setDrawColor(255, 127, 0);
      doc.setLineWidth(3);
      doc.line(15, 10, 70, 10);

      let logoUrl = '';
      let logoDimensions: { width: number; height: number } | null = null;

      if (companySettings?.logo_path) {
        try {
          const { data: logoData } = await supabase.storage
            .from('company-assets')
            .download(companySettings.logo_path);

          if (logoData) {
            const url = URL.createObjectURL(logoData);
            logoUrl = url;

            const img = new Image();
            await new Promise((resolve, reject) => {
              img.onload = () => {
                logoDimensions = { width: img.width, height: img.height };
                resolve(true);
              };
              img.onerror = reject;
              img.src = url;
            });
          }
        } catch (error) {
        }
      }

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
      } else if (companySettings.name || companySettings.company_name) {
        doc.setFontSize(22);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 30, 30);
        const companyName = (companySettings.name || companySettings.company_name).toUpperCase();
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
      doc.text(invoice.invoice_number || 'N/A', pageWidth - 15, 20, { align: 'right' });

      doc.setFontSize(9);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(80, 80, 80);
      let rightInfoYPos = 27;
      doc.text(`Date d'émission : ${new Date(invoice.issue_date || invoice.invoice_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
      rightInfoYPos += 5;

      if (invoice.due_date) {
        doc.text(`Date d'échéance : ${new Date(invoice.due_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
        rightInfoYPos += 5;
      }

      if (invoice.customer?.client_code) {
        doc.text(`Code client : ${invoice.customer.client_code}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
        rightInfoYPos += 5;
      }

      if (invoice.quote?.quote_number) {
        doc.text(`Référence devis : ${invoice.quote.quote_number}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
        rightInfoYPos += 5;
      }

      yPos += 5;

      const leftBoxX = 15;
      const leftBoxWidth = 90;
      const rightBoxX = 110;
      const rightBoxWidth = 85;

      let leftYPos = yPos + 12;
      let leftContentHeight = 12;

      if (companySettings?.name) {
        leftContentHeight += 5;
      }
      if (companySettings?.address) {
        const addressLines = doc.splitTextToSize(companySettings.address, leftBoxWidth - 10);
        leftContentHeight += addressLines.length * 3.5;
      }
      if (companySettings?.tax_id || companySettings?.registration_number) leftContentHeight += 3.5;
      if (companySettings?.vat_number) leftContentHeight += 3.5;
      if (companySettings?.phone) leftContentHeight += 3.5;
      if (companySettings?.email) leftContentHeight += 3.5;

      let rightContentHeight = 12;
      if (invoice.customer) {
        rightContentHeight += 5;
        if (invoice.customer.legal_entity_type) rightContentHeight += 3.5;
        if (invoice.customer.address) {
          const addrLines = doc.splitTextToSize(invoice.customer.address, rightBoxWidth - 10);
          rightContentHeight += addrLines.length * 3.5;
        }
        if (invoice.customer.city && invoice.customer.postal_code) rightContentHeight += 3.5;
        if (invoice.customer.country) rightContentHeight += 3.5;
        if (invoice.customer.nif_code) rightContentHeight += 3.5;
        if (invoice.customer.vat_number) rightContentHeight += 3.5;
        if (invoice.customer.phone) rightContentHeight += 3.5;
        if (invoice.customer.email) rightContentHeight += 3.5;
        if (invoice.customer.website) rightContentHeight += 3.5;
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
      if (companySettings?.name) {
        doc.text(companySettings.name.toUpperCase(), leftBoxX + 5, leftYPos);
        leftYPos += 5;
      }

      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      if (companySettings?.address) {
        doc.setFont('helvetica', 'bold');
        doc.text('Adresse : ', leftBoxX + 5, leftYPos);
        const addrWidth = doc.getTextWidth('Adresse : ');
        doc.setFont('helvetica', 'normal');
        const addressLines = doc.splitTextToSize(companySettings.address, leftBoxWidth - 10 - addrWidth);
        doc.text(addressLines, leftBoxX + 5 + addrWidth, leftYPos);
        leftYPos += addressLines.length * 3.5;
      }

      if (companySettings?.tax_id || companySettings?.registration_number) {
        doc.setFont('helvetica', 'bold');
        doc.text('NIF : ', leftBoxX + 5, leftYPos);
        const nifWidth = doc.getTextWidth('NIF : ');
        doc.setFont('helvetica', 'normal');
        doc.text(companySettings.tax_id || companySettings.registration_number, leftBoxX + 5 + nifWidth, leftYPos);
        leftYPos += 3.5;
      }

      if (companySettings?.vat_number) {
        doc.setFont('helvetica', 'bold');
        doc.text('N° TVA : ', leftBoxX + 5, leftYPos);
        const vatWidth = doc.getTextWidth('N° TVA : ');
        doc.setFont('helvetica', 'normal');
        doc.text(companySettings.vat_number, leftBoxX + 5 + vatWidth, leftYPos);
        leftYPos += 3.5;
      }

      if (companySettings?.phone) {
        doc.setFont('helvetica', 'bold');
        doc.text('Tél. : ', leftBoxX + 5, leftYPos);
        const phoneWidth = doc.getTextWidth('Tél. : ');
        doc.setFont('helvetica', 'normal');
        doc.text(companySettings.phone, leftBoxX + 5 + phoneWidth, leftYPos);
        leftYPos += 3.5;
      }
      if (companySettings?.email) {
        doc.setFont('helvetica', 'bold');
        doc.text('Email : ', leftBoxX + 5, leftYPos);
        const emailWidth = doc.getTextWidth('Email : ');
        doc.setFont('helvetica', 'normal');
        doc.text(companySettings.email, leftBoxX + 5 + emailWidth, leftYPos);
        leftYPos += 3.5;
      }

      let rightYPos = yPos + 6;
      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(50, 50, 50);
      doc.text('Facturer à', rightBoxX + 5, rightYPos);

      rightYPos += 6;
      if (invoice.customer) {
        doc.setFontSize(10);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(30, 30, 30);
        const customerName = invoice.customer.company_name || invoice.customer.name;
        doc.text(customerName.toUpperCase(), rightBoxX + 5, rightYPos);
        rightYPos += 5;

        doc.setFontSize(7.5);
        doc.setFont('helvetica', 'normal');
        doc.setTextColor(60, 60, 60);

        if (invoice.customer.legal_entity_type) {
          doc.setFont('helvetica', 'bold');
          doc.text('Type d\'entité légale : ', rightBoxX + 5, rightYPos);
          const typeWidth = doc.getTextWidth('Type d\'entité légale : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.legal_entity_type, rightBoxX + 5 + typeWidth, rightYPos);
          rightYPos += 3.5;
        }

        if (invoice.customer.address) {
          doc.setFont('helvetica', 'bold');
          doc.text('Adresse : ', rightBoxX + 5, rightYPos);
          const addrWidth = doc.getTextWidth('Adresse : ');
          doc.setFont('helvetica', 'normal');
          const addrLines = doc.splitTextToSize(invoice.customer.address, rightBoxWidth - 10 - addrWidth);
          doc.text(addrLines, rightBoxX + 5 + addrWidth, rightYPos);
          rightYPos += addrLines.length * 3.5;
        }
        if (invoice.customer.city && invoice.customer.postal_code) {
          doc.text(`${invoice.customer.postal_code} ${invoice.customer.city}`, rightBoxX + 5, rightYPos);
          rightYPos += 3.5;
        }
        if (invoice.customer.nif_code) {
          doc.setFont('helvetica', 'bold');
          doc.text('NIF : ', rightBoxX + 5, rightYPos);
          const nifWidth = doc.getTextWidth('NIF : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.nif_code, rightBoxX + 5 + nifWidth, rightYPos);
          rightYPos += 3.5;
        }
        if (invoice.customer.vat_number) {
          doc.setFont('helvetica', 'bold');
          doc.text('TVA : ', rightBoxX + 5, rightYPos);
          const vatWidth = doc.getTextWidth('TVA : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.vat_number, rightBoxX + 5 + vatWidth, rightYPos);
          rightYPos += 3.5;
        }
        if (invoice.customer.phone) {
          doc.setFont('helvetica', 'bold');
          doc.text('Tél. : ', rightBoxX + 5, rightYPos);
          const phoneWidth = doc.getTextWidth('Tél. : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.phone, rightBoxX + 5 + phoneWidth, rightYPos);
          rightYPos += 3.5;
        }
        if (invoice.customer.email) {
          doc.setFont('helvetica', 'bold');
          doc.text('Email : ', rightBoxX + 5, rightYPos);
          const emailWidth = doc.getTextWidth('Email : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.email, rightBoxX + 5 + emailWidth, rightYPos);
          rightYPos += 3.5;
        }
        if (invoice.customer.website) {
          doc.setFont('helvetica', 'bold');
          doc.text('Web : ', rightBoxX + 5, rightYPos);
          const webWidth = doc.getTextWidth('Web : ');
          doc.setFont('helvetica', 'normal');
          doc.text(invoice.customer.website, rightBoxX + 5 + webWidth, rightYPos);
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

      const { data: items } = await supabase
        .from('invoice_items')
        .select('*')
        .eq('invoice_id', invoice.id)
        .order('order_index');

      doc.setFont('helvetica', 'normal');
      doc.setTextColor(40, 40, 40);
      if (items && items.length > 0) {
        items.forEach((item: any) => {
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

      const totalHT = (items || []).reduce((sum: number, item: any) => {
        const subtotal = (item.quantity || 0) * (item.unit_price || 0);
        return sum + subtotal;
      }, 0);
      const totalDiscount = (items || []).reduce((sum: number, item: any) => {
        const subtotal = (item.quantity || 0) * (item.unit_price || 0);
        return sum + (subtotal * (item.discount_rate || 0) / 100);
      }, 0);
      const totalAfterDiscount = totalHT - totalDiscount;
      const totalVAT = (items || []).reduce((sum: number, item: any) => {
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
      doc.text(`Mode de règlement: ${invoice.payment_method || 'Virement bancaire'}`, 15, yPos);
      yPos += 4;

      doc.setFontSize(9);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(34, 197, 94);
      doc.text('Statut: PAYÉE', 15, yPos);
      yPos += 6;

      if (companySettings?.bank_name || companySettings?.bank_account_number || companySettings?.bank_iban) {
        doc.setFontSize(7);
        doc.setFont('helvetica', 'bold');
        doc.setTextColor(80, 80, 80);
        doc.text('Coordonnées bancaires pour virement:', 15, yPos);
        yPos += 4;

        doc.setFont('helvetica', 'normal');
        doc.setTextColor(60, 60, 60);
        if (companySettings?.bank_name) {
          doc.text(`Banque: ${companySettings.bank_name}`, 15, yPos);
          yPos += 3.5;
        }
        if (companySettings?.bank_account_number) {
          doc.text(`Compte: ${companySettings.bank_account_number}`, 15, yPos);
          yPos += 3.5;
        }
        if (companySettings?.bank_iban) {
          doc.text(`IBAN: ${companySettings.bank_iban}`, 15, yPos);
          yPos += 3.5;
        }
        if (companySettings?.bank_swift) {
          doc.text(`SWIFT: ${companySettings.bank_swift}`, 15, yPos);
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

      let stampUrl = '';
      let stampDimensions: { width: number; height: number } | null = null;

      if (companySettings?.stamp_path) {
        try {
          const { data: stampData } = await supabase.storage
            .from('company-assets')
            .download(companySettings.stamp_path);

          if (stampData) {
            const url = URL.createObjectURL(stampData);
            stampUrl = url;

            const img = new Image();
            await new Promise((resolve, reject) => {
              img.onload = () => {
                stampDimensions = { width: img.width, height: img.height };
                resolve(true);
              };
              img.onerror = reject;
              img.src = url;
            });
          }
        } catch (error) {
        }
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

      doc.save(`Facture-${invoice.invoice_number || Date.now()}.pdf`);
    } catch (error) {
      alert('Erreur lors de la génération de la facture');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-green-50 via-emerald-50 to-teal-50 flex items-center justify-center p-4">
      <div className="max-w-3xl w-full animate-fade-in">
        <div className="bg-white rounded-2xl shadow-xl overflow-hidden border border-green-100">
          <div className="bg-gradient-to-r from-green-500 to-emerald-600 px-6 py-5 text-center relative overflow-hidden">
            <div className="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_50%_120%,rgba(255,255,255,0.3),transparent)]"></div>
            <div className="relative">
              <div className="inline-flex items-center justify-center w-14 h-14 bg-white rounded-full mb-2 shadow-lg">
                <CheckCircle className="text-green-500" size={32} strokeWidth={2.5} />
              </div>
              <h1 className="text-xl font-bold text-white mb-0.5">Paiement Réussi !</h1>
              <p className="text-sm text-green-50">
                {verifyingPayment ? 'Vérification du paiement en cours...' : 'Traité avec succès'}
              </p>
            </div>
          </div>

          <div className="p-6">
            {paymentDetails && (
              <div className="space-y-5">
                <div className="bg-gray-50 rounded-xl p-4 border border-gray-200">
                  <h2 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                    <FileText size={16} className="text-gray-600" />
                    Détails du Paiement
                  </h2>
                  <div className="space-y-2">
                    {paymentDetails.amount && (
                      <div className="flex justify-between items-center py-1.5 border-b border-gray-200">
                        <span className="text-sm text-gray-600">Montant</span>
                        <span className="text-lg font-bold text-green-600">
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

                <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex items-start gap-2">
                    <CheckCircle className="text-blue-500 flex-shrink-0 mt-0.5" size={18} />
                    <p className="text-xs text-blue-900">
                      <strong className="font-semibold">Note:</strong> Un reçu de paiement a été envoyé à votre email. Vous pouvez télécharger vos documents ci-dessous.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <button
                    onClick={handleDownloadReceipt}
                    disabled={loading}
                    className="flex items-center justify-center gap-2 bg-white border-2 border-green-500 text-green-700 px-5 py-3 rounded-lg hover:bg-green-50 hover:border-green-600 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-sm"
                  >
                    {loading ? (
                      <Loader className="animate-spin" size={18} />
                    ) : (
                      <Download size={18} />
                    )}
                    Reçu
                  </button>

                  {paymentDetails.type === 'invoice' && invoice && (
                    <button
                      onClick={handleDownloadInvoice}
                      disabled={loading}
                      className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-5 py-3 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all duration-200 font-medium disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-green-500/30"
                    >
                      {loading ? (
                        <Loader className="animate-spin" size={18} />
                      ) : (
                        <FileText size={18} />
                      )}
                      Facture
                    </button>
                  )}

                  {paymentDetails.type === 'subscription' && (
                    <button
                      onClick={() => window.location.href = '/my-subscription'}
                      className="flex items-center justify-center gap-2 bg-gradient-to-r from-green-500 to-emerald-600 text-white px-5 py-3 rounded-lg hover:from-green-600 hover:to-emerald-700 transition-all duration-200 font-medium shadow-lg shadow-green-500/30"
                    >
                      <FileText size={18} />
                      Mon Abonnement
                    </button>
                  )}
                </div>

                <div className="flex justify-center">
                  <button
                    onClick={() => window.location.href = '/'}
                    className="flex items-center justify-center gap-2 bg-gray-100 text-gray-700 px-5 py-3 rounded-lg hover:bg-gray-200 transition-all duration-200 font-medium border border-gray-300"
                  >
                    <Home size={18} />
                    Essayer Lengo 360 gratuitement
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>

        {companySettings && (companySettings.email || companySettings.phone) ? (
          <div className="text-center mt-4 space-y-1">
            <p className="text-xs font-semibold text-gray-700">Besoin d'aide ?</p>
            {companySettings.email && (
              <p className="text-xs text-gray-600">
                Email : <a href={`mailto:${companySettings.email}`} className="text-green-600 hover:underline">{companySettings.email}</a>
              </p>
            )}
            {companySettings.phone && (
              <p className="text-xs text-gray-600">
                Téléphone : {companySettings.phone}
              </p>
            )}
          </div>
        ) : (
          <div className="text-center mt-4">
            <p className="text-xs text-gray-600">
              Besoin d'aide ? <a href="mailto:support@lengo360.com" className="text-green-600 hover:underline">support@lengo360.com</a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
