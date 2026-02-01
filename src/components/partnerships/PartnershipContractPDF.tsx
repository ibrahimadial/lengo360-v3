import { useState, useEffect } from 'react';
import { X, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import jsPDF from 'jspdf';

interface PartnershipContractPDFProps {
  contract: any;
  onClose: () => void;
}

export default function PartnershipContractPDF({ contract, onClose }: PartnershipContractPDFProps) {
  const [companyInfo, setCompanyInfo] = useState<any>(null);
  const [partnerInfo, setPartnerInfo] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [companyResult, partnerResult] = await Promise.all([
        supabase
          .from('companies')
          .select('*')
          .eq('id', profile.company_id)
          .maybeSingle(),
        supabase
          .from('partners')
          .select('*')
          .eq('id', contract.partner_id)
          .maybeSingle()
      ]);

      if (companyResult.data) setCompanyInfo(companyResult.data);
      if (partnerResult.data) setPartnerInfo(partnerResult.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const generatePDF = () => {
    const doc = new jsPDF();
    const pageWidth = doc.internal.pageSize.getWidth();
    const pageHeight = doc.internal.pageSize.getHeight();
    const margin = 20;
    let yPos = margin;

    doc.setFontSize(20);
    doc.setFont('helvetica', 'bold');
    doc.text('CONTRAT DE PARTENARIAT', pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;

    doc.setFontSize(10);
    doc.setFont('helvetica', 'normal');
    doc.text(`Référence: ${contract.reference}`, pageWidth / 2, yPos, { align: 'center' });
    yPos += 15;

    doc.setFontSize(12);
    doc.setFont('helvetica', 'bold');
    doc.text('ENTRE LES SOUSSIGNÉS:', margin, yPos);
    yPos += 10;

    doc.setFontSize(11);
    doc.setFont('helvetica', 'bold');
    doc.text('PARTIE 1 - LA SOCIÉTÉ:', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    if (companyInfo) {
      doc.text(`Société: ${companyInfo.name || 'N/A'}`, margin + 5, yPos);
      yPos += 6;
      if (companyInfo.legal_form) {
        doc.text(`Forme juridique: ${companyInfo.legal_form}`, margin + 5, yPos);
        yPos += 6;
      }
      if (companyInfo.address) {
        doc.text(`Adresse: ${companyInfo.address}`, margin + 5, yPos);
        yPos += 6;
      }
      if (companyInfo.phone) {
        doc.text(`Téléphone: ${companyInfo.phone}`, margin + 5, yPos);
        yPos += 6;
      }
      if (companyInfo.email) {
        doc.text(`Email: ${companyInfo.email}`, margin + 5, yPos);
        yPos += 6;
      }
    }
    yPos += 5;

    doc.setFont('helvetica', 'bold');
    doc.text('PARTIE 2 - LE PARTENAIRE:', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    if (partnerInfo) {
      doc.text(`Société: ${partnerInfo.company_name}`, margin + 5, yPos);
      yPos += 6;
      if (partnerInfo.contact_person) {
        doc.text(`Contact: ${partnerInfo.contact_person}`, margin + 5, yPos);
        yPos += 6;
      }
      if (partnerInfo.address) {
        doc.text(`Adresse: ${partnerInfo.address}`, margin + 5, yPos);
        yPos += 6;
      }
      if (partnerInfo.city && partnerInfo.country) {
        doc.text(`Ville/Pays: ${partnerInfo.city}, ${partnerInfo.country}`, margin + 5, yPos);
        yPos += 6;
      }
      if (partnerInfo.phone) {
        doc.text(`Téléphone: ${partnerInfo.phone}`, margin + 5, yPos);
        yPos += 6;
      }
      if (partnerInfo.email) {
        doc.text(`Email: ${partnerInfo.email}`, margin + 5, yPos);
        yPos += 6;
      }
    }
    yPos += 10;

    if (yPos > pageHeight - 40) {
      doc.addPage();
      yPos = margin;
    }

    doc.setFont('helvetica', 'bold');
    doc.text('IL A ÉTÉ CONVENU CE QUI SUIT:', margin, yPos);
    yPos += 10;

    doc.setFontSize(11);
    doc.text('ARTICLE 1 - OBJET DU CONTRAT', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    const titleLines = doc.splitTextToSize(contract.title, pageWidth - 2 * margin);
    doc.text(titleLines, margin + 5, yPos);
    yPos += titleLines.length * 5 + 5;

    doc.text(`Type de partenariat: ${contract.contract_type}`, margin + 5, yPos);
    yPos += 7;

    if (contract.terms) {
      if (yPos > pageHeight - 40) {
        doc.addPage();
        yPos = margin;
      }

      doc.setFont('helvetica', 'bold');
      doc.setFontSize(11);
      doc.text('ARTICLE 2 - TERMES ET CONDITIONS', margin, yPos);
      yPos += 7;

      doc.setFont('helvetica', 'normal');
      doc.setFontSize(10);
      const termsLines = doc.splitTextToSize(contract.terms, pageWidth - 2 * margin);
      termsLines.forEach((line: string) => {
        if (yPos > pageHeight - 20) {
          doc.addPage();
          yPos = margin;
        }
        doc.text(line, margin + 5, yPos);
        yPos += 5;
      });
      yPos += 5;
    }

    if (yPos > pageHeight - 60) {
      doc.addPage();
      yPos = margin;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('ARTICLE 3 - DURÉE ET CONDITIONS FINANCIÈRES', margin, yPos);
    yPos += 7;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text(`Date de début: ${new Date(contract.start_date).toLocaleDateString('fr-FR')}`, margin + 5, yPos);
    yPos += 6;

    if (contract.end_date) {
      doc.text(`Date de fin: ${new Date(contract.end_date).toLocaleDateString('fr-FR')}`, margin + 5, yPos);
      yPos += 6;
    }

    if (contract.value) {
      doc.text(
        `Valeur du contrat: ${parseFloat(contract.value).toLocaleString('fr-FR')} ${contract.currency}`,
        margin + 5,
        yPos
      );
      yPos += 6;
    }
    yPos += 10;

    if (yPos > pageHeight - 60) {
      doc.addPage();
      yPos = margin;
    }

    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('ARTICLE 4 - SIGNATURES', margin, yPos);
    yPos += 15;

    const signatureY = yPos;
    const col1X = margin + 10;
    const col2X = pageWidth / 2 + 10;

    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.text('Pour la Société:', col1X, signatureY);
    doc.text('Pour le Partenaire:', col2X, signatureY);

    yPos = signatureY + 7;
    if (companyInfo?.name) {
      doc.text(companyInfo.name, col1X, yPos);
    }
    if (partnerInfo?.company_name) {
      doc.text(partnerInfo.company_name, col2X, yPos);
    }

    yPos += 25;
    doc.setDrawColor(0);
    doc.line(col1X, yPos, col1X + 60, yPos);
    doc.line(col2X, yPos, col2X + 60, yPos);

    yPos += 5;
    doc.setFontSize(9);
    doc.text('Signature', col1X + 20, yPos);
    doc.text('Signature', col2X + 20, yPos);

    yPos += 10;
    if (contract.signed_date) {
      doc.text(
        `Fait le ${new Date(contract.signed_date).toLocaleDateString('fr-FR')}`,
        pageWidth / 2,
        yPos,
        { align: 'center' }
      );
    } else {
      doc.text(
        `Fait le ${new Date().toLocaleDateString('fr-FR')}`,
        pageWidth / 2,
        yPos,
        { align: 'center' }
      );
    }

    doc.setFontSize(8);
    doc.setTextColor(128);
    const footer = `Document généré automatiquement - ${contract.reference}`;
    doc.text(footer, pageWidth / 2, pageHeight - 10, { align: 'center' });

    doc.save(`Contrat_${contract.reference}_${new Date().toISOString().split('T')[0]}.pdf`);
  };

  if (loading) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50">
        <div className="bg-white rounded-xl p-8">
          <div className="text-gray-500">Chargement...</div>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl w-full max-w-4xl max-h-[90vh] overflow-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
          <h2 className="text-xl font-bold text-gray-900">Aperçu du Contrat</h2>
          <div className="flex gap-2">
            <button
              onClick={generatePDF}
              className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
            >
              <Printer size={20} />
              Imprimer / Télécharger PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 hover:bg-gray-100 rounded-lg"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <div className="p-8">
          <div className="bg-white border border-gray-300 p-8 min-h-[800px]">
            <div className="text-center mb-8">
              <h1 className="text-2xl font-bold mb-2">CONTRAT DE PARTENARIAT</h1>
              <p className="text-sm text-gray-600">Référence: {contract.reference}</p>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-bold mb-3">ENTRE LES SOUSSIGNÉS:</h2>

              <div className="mb-4">
                <h3 className="font-bold mb-2">PARTIE 1 - LA SOCIÉTÉ:</h3>
                {companyInfo && (
                  <div className="ml-4 space-y-1 text-sm">
                    <p>Société: {companyInfo.name || 'N/A'}</p>
                    {companyInfo.legal_form && <p>Forme juridique: {companyInfo.legal_form}</p>}
                    {companyInfo.address && <p>Adresse: {companyInfo.address}</p>}
                    {companyInfo.phone && <p>Téléphone: {companyInfo.phone}</p>}
                    {companyInfo.email && <p>Email: {companyInfo.email}</p>}
                  </div>
                )}
              </div>

              <div className="mb-4">
                <h3 className="font-bold mb-2">PARTIE 2 - LE PARTENAIRE:</h3>
                {partnerInfo && (
                  <div className="ml-4 space-y-1 text-sm">
                    <p>Société: {partnerInfo.company_name}</p>
                    {partnerInfo.contact_person && <p>Contact: {partnerInfo.contact_person}</p>}
                    {partnerInfo.address && <p>Adresse: {partnerInfo.address}</p>}
                    {partnerInfo.city && partnerInfo.country && (
                      <p>Ville/Pays: {partnerInfo.city}, {partnerInfo.country}</p>
                    )}
                    {partnerInfo.phone && <p>Téléphone: {partnerInfo.phone}</p>}
                    {partnerInfo.email && <p>Email: {partnerInfo.email}</p>}
                  </div>
                )}
              </div>
            </div>

            <div className="mb-6">
              <h2 className="text-lg font-bold mb-3">IL A ÉTÉ CONVENU CE QUI SUIT:</h2>

              <div className="mb-4">
                <h3 className="font-bold mb-2">ARTICLE 1 - OBJET DU CONTRAT</h3>
                <p className="ml-4 text-sm mb-2">{contract.title}</p>
                <p className="ml-4 text-sm">Type de partenariat: {contract.contract_type}</p>
              </div>

              {contract.terms && (
                <div className="mb-4">
                  <h3 className="font-bold mb-2">ARTICLE 2 - TERMES ET CONDITIONS</h3>
                  <p className="ml-4 text-sm whitespace-pre-line">{contract.terms}</p>
                </div>
              )}

              <div className="mb-4">
                <h3 className="font-bold mb-2">ARTICLE 3 - DURÉE ET CONDITIONS FINANCIÈRES</h3>
                <div className="ml-4 text-sm space-y-1">
                  <p>Date de début: {new Date(contract.start_date).toLocaleDateString('fr-FR')}</p>
                  {contract.end_date && (
                    <p>Date de fin: {new Date(contract.end_date).toLocaleDateString('fr-FR')}</p>
                  )}
                  {contract.value && (
                    <p>
                      Valeur du contrat: {parseFloat(contract.value).toLocaleString('fr-FR')} {contract.currency}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-12">
                <h3 className="font-bold mb-8">ARTICLE 4 - SIGNATURES</h3>
                <div className="grid grid-cols-2 gap-8">
                  <div>
                    <p className="text-sm font-medium mb-2">Pour la Société:</p>
                    <p className="text-sm mb-8">{companyInfo?.name || 'N/A'}</p>
                    <div className="border-t border-gray-400 pt-2">
                      <p className="text-sm text-center">Signature</p>
                    </div>
                  </div>
                  <div>
                    <p className="text-sm font-medium mb-2">Pour le Partenaire:</p>
                    <p className="text-sm mb-8">{partnerInfo?.company_name || 'N/A'}</p>
                    <div className="border-t border-gray-400 pt-2">
                      <p className="text-sm text-center">Signature</p>
                    </div>
                  </div>
                </div>
                <p className="text-center text-sm mt-8">
                  Fait le{' '}
                  {contract.signed_date
                    ? new Date(contract.signed_date).toLocaleDateString('fr-FR')
                    : new Date().toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="text-center text-xs text-gray-500 mt-8 pt-8 border-t">
              Document généré automatiquement - {contract.reference}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
