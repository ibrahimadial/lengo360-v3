import { useState, useEffect } from 'react';
import { FileText, Download, Search, X, Trash2, ShoppingCart, Lock, Phone, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function DocumentTemplatesManager() {
  const { currency: companyCurrency } = useCompanyCurrency();
  const [templates, setTemplates] = useState<any[]>([]);
  const [filteredTemplates, setFilteredTemplates] = useState<any[]>([]);
  const [documentAccess, setDocumentAccess] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [viewingTemplate, setViewingTemplate] = useState<any>(null);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<any>(null);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [countryCode, setCountryCode] = useState('+224');
  const [processing, setProcessing] = useState(false);
  const [waitingForConfirmation, setWaitingForConfirmation] = useState(false);
  const [paymentSuccess, setPaymentSuccess] = useState(false);
  const [purchaseReference, setPurchaseReference] = useState<string | null>(null);
  const [currentPurchaseId, setCurrentPurchaseId] = useState<string | null>(null);
  const [manualCheckLoading, setManualCheckLoading] = useState(false);

  const categories = [
    { value: 'contract', label: 'Contrats' },
    { value: 'letter', label: 'Lettres administratives' },
    { value: 'invoice', label: 'Factures & Devis' },
    { value: 'report', label: 'Rapports' },
    { value: 'policy', label: 'Politiques & Procédures' },
    { value: 'hr', label: 'Ressources Humaines' },
    { value: 'legal', label: 'Documents légaux' },
    { value: 'other', label: 'Autres' }
  ];

  // Vérification automatique du statut du paiement toutes les 3 secondes
  useEffect(() => {
    if (!waitingForConfirmation || !currentPurchaseId) return;


    const intervalId = setInterval(async () => {
      try {
        const isCompleted = await checkPaymentStatus(currentPurchaseId);
        if (isCompleted) {
        }
      } catch (error) {
      }
    }, 3000); // Vérifier toutes les 3 secondes

    return () => {
      clearInterval(intervalId);
    };
  }, [waitingForConfirmation, currentPurchaseId]);

  useEffect(() => {
    fetchTemplates();

    // Écouter les changements en temps réel sur les templates
    const templatesChannel = supabase
      .channel('document_templates_user_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_templates'
        },
        (payload) => {

          if (payload.eventType === 'INSERT') {
            const newDoc = payload.new as any;
            // Ajouter seulement si c'est un document accessible (public, admin ou de l'entreprise)
            if (newDoc.is_public || newDoc.is_admin_document || newDoc.company_id === companyId) {
              setTemplates(prev => [newDoc, ...prev]);
            }
          } else if (payload.eventType === 'UPDATE') {
            setTemplates(prev =>
              prev.map(tmpl => tmpl.id === payload.new.id ? payload.new as any : tmpl)
            );
          } else if (payload.eventType === 'DELETE') {
            setTemplates(prev => prev.filter(tmpl => tmpl.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    // Écouter les changements en temps réel sur les achats de documents
    const purchasesChannel = supabase
      .channel('document_purchases_realtime')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'document_purchases'
        },
        (payload) => {
          const purchase = payload.new as any;

          // Si le paiement est confirmé et qu'on attend la confirmation
          if (purchase.payment_status === 'completed' && waitingForConfirmation) {

            setPaymentSuccess(true);
            setWaitingForConfirmation(false);

            // Ajouter le document aux accès
            if (purchase.document_id) {
              setDocumentAccess(prev => new Set(prev).add(purchase.document_id));
            }

            // Recharger les templates
            fetchTemplates();
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(templatesChannel);
      supabase.removeChannel(purchasesChannel);
    };
  }, [companyId, waitingForConfirmation]);

  useEffect(() => {
    filterTemplates();
  }, [templates, searchTerm, categoryFilter]);

  const fetchTemplates = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      setCompanyId(profile?.company_id || null);

      const { data, error } = await supabase
        .from('document_templates')
        .select('*')
        .or(`company_id.eq.${profile?.company_id || '00000000-0000-0000-0000-000000000000'},is_public.eq.true,is_admin_document.eq.true`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTemplates(data || []);

      if (profile?.company_id) {
        const { data: accessData } = await supabase
          .from('document_access')
          .select('document_id')
          .eq('company_id', profile.company_id);

        const accessSet = new Set(accessData?.map(a => a.document_id) || []);
        setDocumentAccess(accessSet);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterTemplates = () => {
    let filtered = templates;

    if (searchTerm) {
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(t => t.category === categoryFilter);
    }

    setFilteredTemplates(filtered);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce modèle ?')) return;

    try {
      const { error } = await supabase
        .from('document_templates')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchTemplates();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handlePurchaseDocument = (document: any) => {
    if (!companyId) {
      alert('Entreprise non trouvée');
      return;
    }
    setSelectedDocument(document);
    setShowPaymentModal(true);
  };

  const checkPaymentStatus = async (purchaseId: string) => {
    try {
      // Vérifier d'abord directement dans la base de données
      const { data: dbPurchase, error: dbError } = await supabase
        .from('document_purchases')
        .select('*, document_templates(*)')
        .eq('id', purchaseId)
        .maybeSingle();

      if (!dbError && dbPurchase) {

        if (dbPurchase.payment_status === 'completed') {
          setPaymentSuccess(true);
          setWaitingForConfirmation(false);

          if (dbPurchase.document_id) {
            setDocumentAccess(prev => new Set(prev).add(dbPurchase.document_id));
          }

          await fetchTemplates();
          return true;
        }
      }

      // Si pas encore complété en DB, vérifier avec l'API LengoPay
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) {
        return false;
      }

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/check-document-payment-status`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${session.access_token}`
          },
          body: JSON.stringify({ purchase_id: purchaseId })
        }
      );

      if (!response.ok) {
        const errorText = await response.text();
        return false;
      }

      const result = await response.json();

      if (result.status === 'completed') {
        setPaymentSuccess(true);
        setWaitingForConfirmation(false);

        if (result.purchase?.document_id) {
          setDocumentAccess(prev => new Set(prev).add(result.purchase.document_id));
        }

        await fetchTemplates();
        return true;
      }

      return false;
    } catch (error) {
      return false;
    }
  };

  const handleProcessPayment = async () => {
    if (!selectedDocument || !companyId) return;

    // Validation du numéro de téléphone
    if (!phoneNumber || phoneNumber.length < 8) {
      alert('Veuillez saisir un numéro de téléphone valide');
      return;
    }

    const fullPhoneNumber = `${countryCode}${phoneNumber}`;
    setProcessing(true);

    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (!session?.access_token) throw new Error('Non authentifié');

      const payload = {
        document_id: selectedDocument.id,
        company_id: companyId,
        amount: parseFloat(selectedDocument.price),
        currency: selectedDocument.currency,
        phone_number: fullPhoneNumber
      };

      const response = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/purchase-document`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session.access_token}`
        },
        body: JSON.stringify(payload)
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de l\'achat');
      }

      if (result.payment_url) {
        window.location.href = result.payment_url;
      } else {
        // Paiement direct - attendre la confirmation
        setPurchaseReference(result.reference);
        setCurrentPurchaseId(result.purchase_id);
        setShowPaymentModal(false);
        setWaitingForConfirmation(true);
        setProcessing(false);

        // La vérification automatique est maintenant gérée par useEffect (toutes les 3 secondes)
      }
    } catch (error: any) {
      alert(error.message);
      setProcessing(false);
    }
  };

  const closePaymentModal = () => {
    if (!processing) {
      setShowPaymentModal(false);
      setPhoneNumber('');
      setSelectedDocument(null);
    }
  };

  const hasAccess = (template: any) => {
    const isFree = !template.price || parseFloat(template.price) === 0;
    const isOwn = template.company_id === companyId;
    const hasPurchased = documentAccess.has(template.id);

    return isFree || isOwn || hasPurchased;
  };

  const downloadTemplate = async (template: any) => {
    try {
      if (template.file_url) {
        // Extraire le chemin du fichier de l'URL
        const urlParts = template.file_url.split('/storage/v1/object/public/');
        if (urlParts.length > 1) {
          const pathParts = urlParts[1].split('/');
          const bucket = pathParts[0];
          const filePath = pathParts.slice(1).join('/');

          // Obtenir une URL signée pour le téléchargement
          const { data, error } = await supabase.storage
            .from(bucket)
            .createSignedUrl(filePath, 60); // URL valide 60 secondes

          if (error) {
            // Essayer avec l'URL directe
            window.open(template.file_url, '_blank');
          } else if (data?.signedUrl) {
            window.open(data.signedUrl, '_blank');
          }
        } else {
          // URL directe
          window.open(template.file_url, '_blank');
        }
      } else {
        // Télécharger le contenu comme fichier texte
        const blob = new Blob([template.content], { type: 'text/plain' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `${template.title}.txt`;
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        URL.revokeObjectURL(url);
      }
    } catch (error) {
      alert('Erreur lors du téléchargement du document');
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-900">Documents Administratifs</h3>
        <p className="text-gray-600 mt-1">Modèles de documents prêts à l'emploi</p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un modèle..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map(cat => (
            <option key={cat.value} value={cat.value}>{cat.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTemplates.map(template => {
          const isPaid = template.price && parseFloat(template.price) > 0;
          const canAccess = hasAccess(template);
          const isOwnTemplate = template.company_id === companyId;

          return (
            <div key={template.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 ${isPaid && !canAccess ? 'bg-orange-100' : 'bg-blue-100'} rounded-lg`}>
                    <FileText size={20} className={isPaid && !canAccess ? 'text-orange-600' : 'text-blue-600'} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{template.title}</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {categories.find(c => c.value === template.category)?.label}
                    </p>
                  </div>
                </div>
              </div>

              {template.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{template.description}</p>
              )}

              {isPaid && (
                <div className="mb-4 pb-4 border-b border-gray-100">
                  <div className="flex items-center gap-2">
                    {canAccess ? (
                      <span className="text-sm text-green-600 font-medium">✓ Document acheté</span>
                    ) : (
                      <div className="flex items-center gap-2">
                        <span className="text-lg font-bold text-orange-600">
                          {parseFloat(template.price).toLocaleString('fr-FR')} {template.currency}
                        </span>
                        <Lock size={14} className="text-orange-600" />
                      </div>
                    )}
                  </div>
                </div>
              )}

              <div className="flex items-center gap-2">
                {canAccess ? (
                  <>
                    <button
                      onClick={() => setViewingTemplate(template)}
                      className="flex-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg text-sm font-medium"
                    >
                      Voir
                    </button>
                    <button
                      onClick={() => downloadTemplate(template)}
                      className="p-2 bg-green-50 hover:bg-green-100 text-green-600 rounded-lg"
                      title="Télécharger"
                    >
                      <Download size={18} />
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => handlePurchaseDocument(template)}
                    className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-sm font-medium flex items-center justify-center gap-2"
                  >
                    <ShoppingCart size={18} />
                    Acheter
                  </button>
                )}
                {isOwnTemplate && !template.is_public && (
                  <button
                    onClick={() => handleDelete(template.id)}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                )}
              </div>

              {template.is_public && template.is_admin_document && (
                <div className="mt-3 pt-3 border-t border-gray-100">
                  <span className="text-xs text-blue-600 font-medium">📄 Document administratif</span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredTemplates.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FileText size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucun modèle trouvé</p>
        </div>
      )}

      {viewingTemplate && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{viewingTemplate.title}</h3>
                <p className="text-sm text-gray-500 mt-1">
                  {categories.find(c => c.value === viewingTemplate.category)?.label}
                </p>
              </div>
              <button
                onClick={() => setViewingTemplate(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              {viewingTemplate.description && (
                <p className="text-gray-600 mb-4 pb-4 border-b border-gray-200">{viewingTemplate.description}</p>
              )}
              <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded-lg">
                {viewingTemplate.content}
              </pre>
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => downloadTemplate(viewingTemplate)}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
              >
                <Download size={20} />
                Télécharger
              </button>
              <button
                onClick={() => setViewingTemplate(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {showPaymentModal && selectedDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">Paiement LengoPay</h3>
                <p className="text-sm text-gray-500 mt-1">{selectedDocument.title}</p>
              </div>
              <button
                onClick={closePaymentModal}
                disabled={processing}
                className="p-2 hover:bg-gray-100 rounded-lg disabled:opacity-50"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-orange-50 border border-orange-200 rounded-lg p-4">
                <div className="flex items-center justify-between">
                  <span className="text-gray-700 font-medium">Montant à payer :</span>
                  <span className="text-2xl font-bold text-orange-600">
                    {parseFloat(selectedDocument.price).toLocaleString('fr-FR')} {selectedDocument.currency}
                  </span>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Numéro de téléphone <span className="text-red-500">*</span>
                </label>
                <div className="flex gap-2">
                  <select
                    value={countryCode}
                    onChange={(e) => setCountryCode(e.target.value)}
                    disabled={processing}
                    className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100"
                  >
                    <option value="+224">🇬🇳 +224</option>
                    <option value="+225">🇨🇮 +225</option>
                    <option value="+223">🇲🇱 +223</option>
                    <option value="+226">🇧🇫 +226</option>
                    <option value="+221">🇸🇳 +221</option>
                    <option value="+227">🇳🇪 +227</option>
                    <option value="+228">🇹🇬 +228</option>
                    <option value="+229">🇧🇯 +229</option>
                  </select>
                  <div className="flex-1 relative">
                    <Phone className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
                    <input
                      type="tel"
                      value={phoneNumber}
                      onChange={(e) => setPhoneNumber(e.target.value.replace(/\D/g, ''))}
                      placeholder="Exemple : 620123456"
                      disabled={processing}
                      className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-orange-500 disabled:bg-gray-100"
                      maxLength={9}
                    />
                  </div>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Entrez le numéro qui recevra la demande de paiement
                </p>
              </div>

              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <p className="text-sm text-blue-800">
                  💡 Vous recevrez une notification sur votre téléphone pour confirmer le paiement via LengoPay.
                </p>
              </div>
            </div>

            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={handleProcessPayment}
                disabled={processing || !phoneNumber || phoneNumber.length < 8}
                className="flex-1 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {processing ? (
                  <>
                    <Loader size={20} className="animate-spin" />
                    Traitement en cours...
                  </>
                ) : (
                  <>
                    <ShoppingCart size={20} />
                    Payer maintenant
                  </>
                )}
              </button>
              <button
                onClick={closePaymentModal}
                disabled={processing}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium disabled:opacity-50"
              >
                Annuler
              </button>
            </div>
          </div>
        </div>
      )}

      {waitingForConfirmation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-8">
            <div className="text-center">
              <div className="mb-6">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-orange-100 rounded-full mb-4">
                  <Loader size={40} className="text-orange-600 animate-spin" />
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  En attente de confirmation
                </h3>
                <p className="text-gray-600 mb-4">
                  Veuillez confirmer le paiement sur votre téléphone
                </p>
                {purchaseReference && (
                  <p className="text-sm text-gray-500 font-mono bg-gray-50 px-3 py-2 rounded-lg inline-block">
                    Référence : {purchaseReference}
                  </p>
                )}
              </div>

              <div className="space-y-3">
                <div className="flex items-start gap-3 text-left bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    1
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">Consultez votre téléphone</p>
                    <p className="text-xs text-blue-700 mt-1">Vous avez reçu une demande de paiement LengoPay</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-left bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    2
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">Confirmez le paiement</p>
                    <p className="text-xs text-blue-700 mt-1">Suivez les instructions sur votre téléphone</p>
                  </div>
                </div>

                <div className="flex items-start gap-3 text-left bg-blue-50 border border-blue-200 rounded-lg p-4">
                  <div className="flex-shrink-0 w-6 h-6 bg-blue-600 text-white rounded-full flex items-center justify-center text-sm font-bold">
                    3
                  </div>
                  <div>
                    <p className="text-sm font-medium text-blue-900">Patientez</p>
                    <p className="text-xs text-blue-700 mt-1">Le document sera déverrouillé automatiquement</p>
                  </div>
                </div>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <p className="text-xs text-gray-500 mb-4 text-center">
                  ⚡ Le statut sera mis à jour automatiquement dès confirmation du paiement
                </p>
                <button
                  onClick={() => {
                    setWaitingForConfirmation(false);
                    setCurrentPurchaseId(null);
                    setPurchaseReference(null);
                  }}
                  className="w-full px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {paymentSuccess && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-md w-full p-8">
            <div className="text-center">
              <div className="mb-6">
                <div className="inline-flex items-center justify-center w-20 h-20 bg-green-100 rounded-full mb-4">
                  <svg className="w-12 h-12 text-green-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
                  </svg>
                </div>
                <h3 className="text-2xl font-bold text-gray-900 mb-2">
                  Paiement confirmé !
                </h3>
                <p className="text-gray-600">
                  Votre paiement a été effectué avec succès. Le document est maintenant disponible.
                </p>
              </div>

              {selectedDocument && (
                <div className="bg-gradient-to-br from-orange-50 to-yellow-50 border border-orange-200 rounded-lg p-6 mb-6">
                  <div className="flex items-start gap-4">
                    <div className="flex-shrink-0 p-3 bg-white rounded-lg shadow-sm">
                      <FileText size={32} className="text-orange-600" />
                    </div>
                    <div className="flex-1 text-left">
                      <h4 className="font-bold text-gray-900 mb-1">{selectedDocument.title}</h4>
                      <p className="text-sm text-gray-600 mb-3">{selectedDocument.description}</p>
                      <button
                        onClick={() => {
                          downloadTemplate(selectedDocument);
                          setPaymentSuccess(false);
                          setSelectedDocument(null);
                          setPhoneNumber('');
                          setPurchaseReference(null);
                        }}
                        className="w-full px-4 py-3 bg-green-600 hover:bg-green-700 text-white rounded-lg font-medium flex items-center justify-center gap-2 transition-colors shadow-sm"
                      >
                        <Download size={20} />
                        Télécharger maintenant
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <button
                onClick={() => {
                  setPaymentSuccess(false);
                  setSelectedDocument(null);
                  setPhoneNumber('');
                  setPurchaseReference(null);
                }}
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
