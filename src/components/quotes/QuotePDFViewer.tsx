import { useEffect, useState } from 'react';
import { Download, CheckCircle, X, Link as LinkIcon } from 'lucide-react';
import jsPDF from 'jspdf';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { formatCurrency } from '../../utils/formatCurrency';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface QuotePDFViewerProps {
  quote: any;
  onClose: () => void;
  onAccept: () => void;
}

export default function QuotePDFViewer({ quote, onClose, onAccept }: QuotePDFViewerProps) {
  const { currency } = useCompanyCurrency();
  const { user } = useAuth();
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [companySettings, setCompanySettings] = useState<any>(null);
  const [customerInfo, setCustomerInfo] = useState<any>(null);
  const [quoteItems, setQuoteItems] = useState<any[]>([]);
  const [isAccepting, setIsAccepting] = useState(false);
  const [quoteLink, setQuoteLink] = useState<string>('');
  const [logoUrl, setLogoUrl] = useState<string>('');
  const [stampUrl, setStampUrl] = useState<string>('');
  const [logoDimensions, setLogoDimensions] = useState<{ width: number; height: number } | null>(null);
  const [stampDimensions, setStampDimensions] = useState<{ width: number; height: number } | null>(null);
  const [invoiceFooterText, setInvoiceFooterText] = useState<string>('By Lengo360');

  useEffect(() => {
    fetchData();
  }, [quote]);

  const fetchData = async () => {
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

      if (quote.customer_id) {
        const { data: customer } = await supabase
          .from('customers')
          .select('*')
          .eq('id', quote.customer_id)
          .maybeSingle();

        setCustomerInfo(customer);
      }
    }

    if (quote.id) {
      const { data: items } = await supabase
        .from('quote_items')
        .select('*')
        .eq('quote_id', quote.id)
        .order('order_index');

      setQuoteItems(items || []);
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
    doc.text(quote.quote_number, pageWidth - 15, 20, { align: 'right' });

    doc.setFontSize(9);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    let rightInfoYPos = 27;
    doc.text(`Date de proposition : ${new Date(quote.issue_date).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;
    doc.text(`Date de fin de validité : ${new Date(quote.valid_until).toLocaleDateString('fr-FR')}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
    rightInfoYPos += 5;

    if (customerInfo?.client_code) {
      doc.text(`Code client : ${customerInfo.client_code}`, pageWidth - 15, rightInfoYPos, { align: 'right' });
      rightInfoYPos += 5;
    }

    // S'assurer que yPos est en dessous des informations de devis en haut à droite
    yPos = Math.max(yPos, rightInfoYPos + 10);

    const leftBoxX = 15;
    const leftBoxWidth = 90;
    const rightBoxX = 110;
    const rightBoxWidth = 85;
    const boxHeight = 45;
    const cornerRadius = 2;

    doc.setFillColor(248, 248, 248);
    doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, cornerRadius, cornerRadius, 'F');
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.roundedRect(leftBoxX, yPos, leftBoxWidth, boxHeight, cornerRadius, cornerRadius);

    doc.roundedRect(rightBoxX, yPos, rightBoxWidth, boxHeight, cornerRadius, cornerRadius);

    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);
    doc.text('Émetteur', leftBoxX + 5, yPos + 6);

    yPos += 12;
    doc.setFontSize(10);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(30, 30, 30);
    if (companyInfo?.name) {
      doc.text(companyInfo.name.toUpperCase(), leftBoxX + 5, yPos);
      yPos += 5;
    }

    doc.setFontSize(8);
    doc.setTextColor(60, 60, 60);

    const displayAddress = companySettings?.address || companyInfo?.address;
    if (displayAddress) {
      doc.setFont('helvetica', 'bold');
      doc.text('Adresse : ', leftBoxX + 5, yPos);
      const addressWidth = doc.getTextWidth('Adresse : ');
      doc.setFont('helvetica', 'normal');
      const addressLines = doc.splitTextToSize(displayAddress, leftBoxWidth - 10 - addressWidth);
      doc.text(addressLines[0], leftBoxX + 5 + addressWidth, yPos);
      yPos += 4;
      for (let i = 1; i < addressLines.length; i++) {
        doc.text(addressLines[i], leftBoxX + 5, yPos);
        yPos += 4;
      }
    }

    const displayPhone = companySettings?.phone || companyInfo?.phone;
    if (displayPhone) {
      doc.setFont('helvetica', 'bold');
      doc.text('Tél.: ', leftBoxX + 5, yPos);
      const phoneWidth = doc.getTextWidth('Tél.: ');
      doc.setFont('helvetica', 'normal');
      doc.text(displayPhone, leftBoxX + 5 + phoneWidth, yPos);
      yPos += 4;
    }

    const displayEmail = companySettings?.email || companyInfo?.email;
    if (displayEmail) {
      doc.setFont('helvetica', 'bold');
      doc.text('Email: ', leftBoxX + 5, yPos);
      const emailWidth = doc.getTextWidth('Email: ');
      doc.setFont('helvetica', 'normal');
      doc.text(displayEmail, leftBoxX + 5 + emailWidth, yPos);
      yPos += 4;
    }

    const displayNIF = companyInfo?.tax_id;
    if (displayNIF && companySettings?.show_nif_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('NIF: ', leftBoxX + 5, yPos);
      const nifWidth = doc.getTextWidth('NIF: ');
      doc.setFont('helvetica', 'normal');
      doc.text(displayNIF, leftBoxX + 5 + nifWidth, yPos);
      yPos += 4;
    }

    const displayVAT = companyInfo?.vat_number;
    if (displayVAT && companySettings?.show_vat_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('TVA: ', leftBoxX + 5, yPos);
      const vatWidth = doc.getTextWidth('TVA: ');
      doc.setFont('helvetica', 'normal');
      doc.text(displayVAT, leftBoxX + 5 + vatWidth, yPos);
      yPos += 4;
    }

    const displayWebsite = companySettings?.website || companyInfo?.website;
    if (displayWebsite && companySettings?.show_website_on_pdf !== false) {
      doc.setFont('helvetica', 'bold');
      doc.text('Web: ', leftBoxX + 5, yPos);
      const webWidth = doc.getTextWidth('Web: ');
      doc.setFont('helvetica', 'normal');
      doc.text(displayWebsite, leftBoxX + 5 + webWidth, yPos);
    }

    yPos = 55;
    doc.setFontSize(9);
    doc.setFont('helvetica', 'bold');
    doc.setTextColor(50, 50, 50);
    doc.text('Adressé à', rightBoxX + 5, yPos);

    yPos += 12;
    if (customerInfo) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      const customerName = customerInfo.company_name || customerInfo.name;
      doc.text(customerName.toUpperCase(), rightBoxX + 5, yPos);
      yPos += 5;

      doc.setFontSize(8);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      if (customerInfo.legal_entity_type) {
        doc.setFont('helvetica', 'bold');
        doc.text('Type d\'entité légale : ', rightBoxX + 5, yPos);
        const typeWidth = doc.getTextWidth('Type d\'entité légale : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.legal_entity_type, rightBoxX + 5 + typeWidth, yPos);
        yPos += 4;
      }

      if (customerInfo.address) {
        doc.setFont('helvetica', 'bold');
        doc.text('Adresse : ', rightBoxX + 5, yPos);
        const addrWidth = doc.getTextWidth('Adresse : ');
        doc.setFont('helvetica', 'normal');
        const addrLines = doc.splitTextToSize(customerInfo.address, rightBoxWidth - 10 - addrWidth);
        doc.text(addrLines, rightBoxX + 5 + addrWidth, yPos);
        yPos += addrLines.length * 4;
      }
      if (customerInfo.po_box) {
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.po_box, rightBoxX + 5, yPos);
        yPos += 4;
      }
      if (customerInfo.phone) {
        doc.setFont('helvetica', 'bold');
        doc.text('Tél. : ', rightBoxX + 5, yPos);
        const phoneWidth = doc.getTextWidth('Tél. : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.phone, rightBoxX + 5 + phoneWidth, yPos);
        yPos += 4;
      }
      if (customerInfo.email) {
        doc.setFont('helvetica', 'bold');
        doc.text('Email : ', rightBoxX + 5, yPos);
        const emailWidth = doc.getTextWidth('Email : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.email, rightBoxX + 5 + emailWidth, yPos);
        yPos += 4;
      }
      if (customerInfo.website) {
        doc.setFont('helvetica', 'bold');
        doc.text('Web : ', rightBoxX + 5, yPos);
        const webWidth = doc.getTextWidth('Web : ');
        doc.setFont('helvetica', 'normal');
        doc.text(customerInfo.website, rightBoxX + 5 + webWidth, yPos);
      }
    }

    yPos = 105;

    if (quote.title && quote.title !== `DEVIS | ${quote.quote_number}`) {
      doc.setFontSize(10);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      const titleLines = doc.splitTextToSize(quote.title, pageWidth - 30);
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
    if (quoteItems && quoteItems.length > 0) {
      quoteItems.forEach((item: any) => {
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

    const totalHT = (quoteItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      return sum + subtotal;
    }, 0);
    const totalDiscount = (quoteItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      return sum + (subtotal * (item.discount_rate || 0) / 100);
    }, 0);
    const totalAfterDiscount = totalHT - totalDiscount;
    const totalVAT = (quoteItems || []).reduce((sum: number, item: any) => {
      const subtotal = (item.quantity || 0) * (item.unit_price || 0);
      const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
      return sum + (afterDiscount * (item.tax_rate || 0) / 100);
    }, 0);
    const totalTTC = totalAfterDiscount + totalVAT;

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(60, 60, 60);
    doc.text(`Conditions de règlement: ${quote.payment_terms || '30 jours'}`, 15, yPos);
    yPos += 4;
    doc.text(`Mode de règlement: ${quote.payment_method || 'Virement bancaire'}`, 15, yPos);

    yPos += 8;

    const cardX = pageWidth - 75;
    const cardY = yPos - 5;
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

    yPos = cardY + cardHeight + 10;

    const signBoxLeftX = 15;
    const signBoxRightX = pageWidth - 85;
    const signBoxWidth = 70;
    const signBoxHeight = 30;
    const signStartY = yPos;

    const salesConditions = companySettings?.sales_conditions || quote.terms_conditions;
    if (quote.notes || salesConditions) {
      doc.setFontSize(7.5);
      doc.setFont('helvetica', 'bold');
      doc.setTextColor(30, 30, 30);
      doc.text('Conditions de vente:', signBoxLeftX, signStartY);

      doc.setDrawColor(230, 230, 230);
      doc.setLineWidth(0.3);
      doc.rect(signBoxLeftX, signStartY + 2, signBoxWidth, signBoxHeight);

      let contentY = signStartY + 6;
      doc.setFontSize(6.5);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);

      if (salesConditions) {
        const termsLines = doc.splitTextToSize(salesConditions, signBoxWidth - 4);
        doc.text(termsLines.slice(0, 6), signBoxLeftX + 2, contentY);
      }

      if (quote.notes) {
        const notesText = `Notes: ${quote.notes}`;
        const notesLines = doc.splitTextToSize(notesText, signBoxWidth - 4);
        if (salesConditions) {
          contentY += 14;
        }
        doc.text(notesLines.slice(0, 3), signBoxLeftX + 2, contentY);
      }
    }

    if (stampUrl && stampDimensions) {
      try {
        const maxStampWidth = 50;
        const maxStampHeight = 28;
        const stampRatio = stampDimensions.width / stampDimensions.height;
        let stampPdfWidth = maxStampWidth;
        let stampPdfHeight = maxStampWidth / stampRatio;

        if (stampPdfHeight > maxStampHeight) {
          stampPdfHeight = maxStampHeight;
          stampPdfWidth = maxStampHeight * stampRatio;
        }

        const stampX = signBoxRightX + (signBoxWidth - stampPdfWidth) / 2;
        const stampY = signStartY;
        doc.addImage(stampUrl, 'PNG', stampX, stampY, stampPdfWidth, stampPdfHeight);

        doc.setFontSize(7);
        doc.setFont('helvetica', 'italic');
        doc.setTextColor(60, 60, 60);
        const bonPourAccordY = stampY + stampPdfHeight + 4;
        doc.text('Mention "Bon pour Accord"', stampX + stampPdfWidth / 2, bonPourAccordY, { align: 'center' });
      } catch (error) {
      }
    }

    yPos = signStartY + signBoxHeight + 5;

    const footerY = pageHeight - 20;
    doc.setDrawColor(230, 230, 230);
    doc.setLineWidth(0.3);
    doc.line(15, footerY, pageWidth - 15, footerY);

    doc.setFontSize(7.5);
    doc.setFont('helvetica', 'normal');
    doc.setTextColor(80, 80, 80);
    doc.text(invoiceFooterText, 15, footerY + 6);

    if (companySettings?.capital_amount && companySettings.capital_amount > 0) {
      doc.setFontSize(7);
      doc.setFont('helvetica', 'normal');
      doc.setTextColor(60, 60, 60);
      const formattedCapital = companySettings.capital_amount.toLocaleString('fr-FR').replace(/\s/g, ' ');
      const capitalText = `Capital : ${formattedCapital} {currency}`;
      doc.text(capitalText, pageWidth / 2, footerY + 6, { align: 'center', maxWidth: pageWidth - 30 });
    }

    doc.setFontSize(6);
    doc.setTextColor(100, 100, 100);
    doc.text(`1 / 1`, pageWidth - 15, pageHeight - 10, { align: 'right' });

    return doc;
  };

  const downloadPDF = () => {
    const doc = generatePDF();
    doc.save(`proposition-${quote.quote_number}.pdf`);
  };

  const generateQuoteLink = () => {
    const baseUrl = import.meta.env.VITE_PUBLIC_URL || window.location.origin;
    const link = `${baseUrl}/quote/${quote.id}`;
    setQuoteLink(link);

    navigator.clipboard.writeText(link).then(() => {
      alert('Lien du devis copié dans le presse-papiers !');
    }).catch(() => {
      alert('Erreur lors de la copie du lien');
    });
  };

  const handleAccept = async () => {
    if (isAccepting) return;

    if (!confirm('Êtes-vous sûr de vouloir accepter ce devis ? Il sera automatiquement converti en facture.')) {
      return;
    }

    setIsAccepting(true);
    try {
      await onAccept();
      onClose();
    } catch (error) {
      alert('Erreur lors de l\'acceptation du devis');
    } finally {
      setIsAccepting(false);
    }
  };

  const totalHT = quote.total_amount || 0;

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl max-h-[95vh] flex flex-col">
        <div className="flex justify-between items-center px-8 py-5 border-b border-gray-200">
          <h2 className="text-2xl font-bold text-gray-800">Aperçu du devis</h2>
          <button
            onClick={onClose}
            className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto bg-gray-50 p-8">
          <div className="bg-white shadow-lg rounded-lg max-w-4xl mx-auto p-12 border border-gray-200">
            <div className="border-l-4 border-orange-500 pl-4 mb-8">
              {(companySettings?.logo_url || companyInfo?.logo_url) ? (
                <div className="flex items-center gap-4">
                  <img src={companySettings?.logo_url || companyInfo?.logo_url} alt={companyInfo?.name || 'Logo'} className="h-16 object-contain" />
                </div>
              ) : companyInfo?.name ? (
                <>
                  <h1 className="text-3xl font-bold text-gray-900 tracking-tight">{companyInfo.name.toUpperCase()}</h1>
                  {companySettings?.slogan && (
                    <p className="text-sm text-orange-500 font-semibold mt-1">{companySettings.slogan}</p>
                  )}
                </>
              ) : null}
            </div>

            <div className="flex justify-between items-start mb-8">
              <div className="flex-1"></div>
              <div className="text-right">
                <h2 className="text-2xl font-bold text-gray-900">{quote.quote_number}</h2>
                <p className="text-sm text-gray-600 mt-1">Date de proposition : {new Date(quote.issue_date).toLocaleDateString('fr-FR')}</p>
                <p className="text-sm text-gray-600">Date de fin de validité : {new Date(quote.valid_until).toLocaleDateString('fr-FR')}</p>
                {customerInfo?.client_code && (
                  <p className="text-sm text-gray-600">Code client : {customerInfo.client_code}</p>
                )}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-6 mb-10">
              <div className="bg-gray-50 p-6 rounded-lg border border-gray-100">
                <h3 className="text-xs font-bold text-gray-600 mb-3 uppercase tracking-wide">Émetteur</h3>
                {companyInfo && (
                  <>
                    <p className="font-bold text-gray-900 mb-2">{(companySettings?.company_name || companyInfo.name)?.toUpperCase()}</p>
                    {(companySettings?.address || companyInfo.address) && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Adresse :</span> {companySettings?.address || companyInfo.address}</p>
                    )}
                    {(companySettings?.phone || companyInfo.phone) && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Téléphone :</span> {companySettings?.phone || companyInfo.phone}</p>
                    )}
                    {(companySettings?.email || companyInfo.email) && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Email :</span> {companySettings?.email || companyInfo.email}</p>
                    )}
                    {(companySettings?.legal_entity_type || companyInfo.legal_entity_type) && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Type d'entité légale :</span> {companySettings?.legal_entity_type || companyInfo.legal_entity_type}</p>
                    )}
                    {(companySettings?.website || companyInfo.website) && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Site web :</span> {companySettings?.website || companyInfo.website}</p>
                    )}
                  </>
                )}
              </div>

              <div className="bg-white p-6 rounded-lg border border-gray-100">
                <h3 className="text-xs font-bold text-gray-600 mb-3 uppercase tracking-wide">Adressé à</h3>
                {customerInfo && (
                  <>
                    <p className="font-bold text-gray-900 mb-2">{(customerInfo.company_name || customerInfo.name)?.toUpperCase()}</p>
                    {customerInfo.legal_entity_type && (
                      <p className="text-sm text-gray-700"><span className="font-bold">Type d'entité légale :</span> {customerInfo.legal_entity_type}</p>
                    )}
                    {customerInfo.address && <p className="text-sm text-gray-700 mb-1"><span className="font-bold">Adresse :</span> {customerInfo.address}</p>}
                    {customerInfo.po_box && <p className="text-sm text-gray-700">{customerInfo.po_box}</p>}
                    {customerInfo.phone && <p className="text-sm text-gray-700"><span className="font-bold">Tél. :</span> {customerInfo.phone}</p>}
                    {customerInfo.email && <p className="text-sm text-gray-700"><span className="font-bold">Email :</span> {customerInfo.email}</p>}
                    {customerInfo.website && <p className="text-sm text-gray-700"><span className="font-bold">Web :</span> {customerInfo.website}</p>}
                  </>
                )}
              </div>
            </div>

            {quote.title && quote.title !== `DEVIS | ${quote.quote_number}` && (
              <div className="mb-6">
                <h3 className="font-bold text-lg text-gray-900">{quote.title}</h3>
              </div>
            )}

            <div className="text-right mb-2">
              <p className="text-xs text-gray-500 italic">Montants exprimés en Francs Guinéen</p>
            </div>

            <table className="w-full mb-8 border-collapse">
              <thead className="bg-gray-50">
                <tr className="border-b-2 border-gray-200">
                  <th className="text-left p-3 text-xs font-bold text-gray-700">Nom / Description</th>
                  <th className="text-center p-3 text-xs font-bold text-gray-700 w-16">Qté</th>
                  <th className="text-center p-3 text-xs font-bold text-gray-700 w-24">Prix U. HT</th>
                  <th className="text-center p-3 text-xs font-bold text-gray-700 w-20">Remise (%)</th>
                  <th className="text-center p-3 text-xs font-bold text-gray-700 w-20">TVA (%)</th>
                  <th className="text-right p-3 text-xs font-bold text-gray-700 w-32">TTC</th>
                </tr>
              </thead>
              <tbody>
                {quoteItems?.map((item: any, index: number) => {
                  const discount = item.discount_rate || 0;
                  const vat = item.tax_rate || 0;
                  const subtotal = (item.quantity || 0) * (item.unit_price || 0);
                  const afterDiscount = subtotal * (1 - discount / 100);
                  const ttc = afterDiscount * (1 + vat / 100);

                  return (
                    <tr key={index} className="border-b border-gray-200 hover:bg-gray-50">
                      <td className="p-3 text-sm text-gray-800">
                        <div className="font-semibold">{item.name}</div>
                        {item.description && <div className="text-xs text-gray-600 mt-1">{item.description}</div>}
                      </td>
                      <td className="p-3 text-sm text-gray-800 text-center">{item.quantity}</td>
                      <td className="p-3 text-sm text-gray-800 text-center">{formatCurrency(item.unit_price || 0, '').trim()}</td>
                      <td className="p-3 text-sm text-gray-800 text-center">{discount}</td>
                      <td className="p-3 text-sm text-gray-800 text-center">{vat}</td>
                      <td className="p-3 text-sm text-gray-800 text-right font-medium">{formatCurrency(ttc, '').trim()}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            <div className="flex justify-between items-start mb-8 pt-4 border-t-2 border-gray-300">
              <div className="space-y-1">
                <p className="text-sm text-gray-700"><span className="font-semibold">Conditions de règlement:</span> {quote.payment_terms || '30 jours'}</p>
                <p className="text-sm text-gray-700"><span className="font-semibold">Mode de règlement:</span> {quote.payment_method || 'Virement bancaire'}</p>
              </div>
              <div className="text-right space-y-2">
                {(() => {
                  const totalHT = (quoteItems || []).reduce((sum: number, item: any) => {
                    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
                    return sum + subtotal;
                  }, 0);
                  const totalDiscount = (quoteItems || []).reduce((sum: number, item: any) => {
                    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
                    return sum + (subtotal * (item.discount_rate || 0) / 100);
                  }, 0);
                  const totalAfterDiscount = totalHT - totalDiscount;
                  const totalVAT = (quoteItems || []).reduce((sum: number, item: any) => {
                    const subtotal = (item.quantity || 0) * (item.unit_price || 0);
                    const afterDiscount = subtotal * (1 - (item.discount_rate || 0) / 100);
                    return sum + (afterDiscount * (item.tax_rate || 0) / 100);
                  }, 0);
                  const totalTTC = totalAfterDiscount + totalVAT;

                  return (
                    <>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Sous-total HT:</span> {formatCurrency(totalHT, '').trim()}
                      </p>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">Remise:</span> {formatCurrency(totalDiscount, '').trim()}
                      </p>
                      <p className="text-sm text-gray-700">
                        <span className="font-medium">TVA:</span> {formatCurrency(totalVAT, '').trim()}
                      </p>
                      <p className="text-lg font-bold text-gray-900 pt-2 border-t border-gray-300">
                        <span>Total TTC:</span> {formatCurrency(totalTTC, '').trim()}
                      </p>
                    </>
                  );
                })()}
              </div>
            </div>

            <div className="flex justify-between gap-6 mb-8">
              {(quote.notes || quote.terms_conditions) && (
                <div className="border-2 border-gray-300 rounded-lg p-4 flex-1">
                  <h3 className="text-xs font-bold text-gray-900 mb-3 text-center">Conditions de vente</h3>
                  <div className="space-y-2 text-xs text-gray-700">
                    {quote.terms_conditions && (
                      <p className="whitespace-pre-wrap">{quote.terms_conditions}</p>
                    )}
                    {quote.notes && (
                      <p className="whitespace-pre-wrap mt-2"><span className="font-semibold">Notes:</span> {quote.notes}</p>
                    )}
                  </div>
                </div>
              )}
              {stampUrl && (
                <div className="flex-1 flex flex-col items-center justify-start">
                  <img src={stampUrl} alt="Cachet" className="max-h-24 object-contain mb-2" />
                  <p className="text-sm text-gray-700 italic text-center">Mention "Bon pour Accord"</p>
                </div>
              )}
            </div>

            {companySettings?.capital_amount && companySettings.capital_amount > 0 && (
              <div className="border-t border-gray-200 pt-6 mt-8">
                <div className="text-center text-xs text-gray-600">
                  <p className="text-gray-500">Capital : {companySettings.capital_amount.toLocaleString('fr-FR')} {currency}</p>
                </div>
              </div>
            )}
          </div>
        </div>

        <div className="flex justify-end gap-3 px-8 py-5 border-t border-gray-200 bg-white">
          <button
            onClick={downloadPDF}
            className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold shadow-sm"
          >
            <Download size={20} />
            Télécharger PDF
          </button>
          <button
            onClick={generateQuoteLink}
            className="flex items-center gap-2 px-6 py-3 bg-purple-600 text-white rounded-lg hover:bg-purple-700 transition-colors font-semibold shadow-sm"
          >
            <LinkIcon size={20} />
            Générer un lien
          </button>
        </div>
      </div>
    </div>
  );
}
