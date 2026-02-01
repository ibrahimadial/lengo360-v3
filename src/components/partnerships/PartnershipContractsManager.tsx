import { useState, useEffect } from 'react';
import { Plus, FileText, Search, Calendar, DollarSign, X, Printer } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import PartnershipContractPDF from './PartnershipContractPDF';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function PartnershipContractsManager() {
  const { currency } = useCompanyCurrency();
  const [contracts, setContracts] = useState<any[]>([]);
  const [partners, setPartners] = useState<any[]>([]);
  const [filteredContracts, setFilteredContracts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [editingContract, setEditingContract] = useState<any>(null);
  const [viewingContract, setViewingContract] = useState<any>(null);
  const [selectedContractTemplate, setSelectedContractTemplate] = useState<string>('');
  const [formData, setFormData] = useState({
    partner_id: '',
    reference: '',
    title: '',
    contract_type: '',
    start_date: '',
    end_date: '',
    value: '',
    currency: currency,
    terms: '',
    status: 'draft',
    signed_date: '',
    document_url: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    filterContracts();
  }, [contracts, searchTerm, statusFilter]);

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

      const [contractsResult, partnersResult] = await Promise.all([
        supabase
          .from('partnership_contracts')
          .select(`
            *,
            partner:partners(company_name)
          `)
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('partners')
          .select('id, company_name, status')
          .eq('company_id', profile.company_id)
          .order('company_name')
      ]);

      if (contractsResult.error) throw contractsResult.error;
      setContracts(contractsResult.data || []);
      setPartners(partnersResult.data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterContracts = () => {
    let filtered = contracts;

    if (searchTerm) {
      filtered = filtered.filter(c =>
        c.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        c.reference.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (c.partner && c.partner.company_name.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(c => c.status === statusFilter);
    }

    setFilteredContracts(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) throw new Error('Entreprise non trouvée');

      let reference = formData.reference;
      if (!editingContract && !reference) {
        reference = await generateReference();
      }

      const contractData = {
        ...formData,
        reference,
        value: formData.value ? parseFloat(formData.value) : null,
        end_date: formData.end_date || null,
        signed_date: formData.signed_date || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      if (editingContract) {
        const { error } = await supabase
          .from('partnership_contracts')
          .update(contractData)
          .eq('id', editingContract.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('partnership_contracts')
          .insert([contractData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingContract(null);
      resetForm();
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (contract: any) => {
    setEditingContract(contract);
    setFormData({
      partner_id: contract.partner_id,
      reference: contract.reference,
      title: contract.title,
      contract_type: contract.contract_type,
      start_date: contract.start_date,
      end_date: contract.end_date || '',
      value: contract.value || '',
      currency: contract.currency,
      terms: contract.terms || '',
      status: contract.status,
      signed_date: contract.signed_date || '',
      document_url: contract.document_url || '',
      notes: contract.notes || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce contrat ?')) return;

    try {
      const { error } = await supabase
        .from('partnership_contracts')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      partner_id: '',
      reference: '',
      title: '',
      contract_type: '',
      start_date: '',
      end_date: '',
      value: '',
      currency: currency,
      terms: '',
      status: 'draft',
      signed_date: '',
      document_url: '',
      notes: ''
    });
    setSelectedContractTemplate('');
  };

  const generateReference = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return '';

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return '';

      const { count } = await supabase
        .from('partnership_contracts')
        .select('*', { count: 'exact', head: true })
        .eq('company_id', profile.company_id);

      const year = new Date().getFullYear();
      const num = (count || 0) + 1;
      return `CONT-PART-${year}-${String(num).padStart(3, '0')}`;
    } catch (error) {
      return '';
    }
  };

  const contractTemplates = [
    {
      id: 'strategic',
      name: 'Contrat de Partenariat Stratégique',
      type: 'strategic',
      terms: `CONTRAT DE PARTENARIAT STRATÉGIQUE

ENTRE LES SOUSSIGNÉS :

D'une part,
[Nom de votre entreprise], société [forme juridique], au capital de [montant], immatriculée au RCCM sous le numéro [numéro], dont le siège social est situé à [adresse], représentée par [nom du représentant], en sa qualité de [fonction].

Ci-après dénommée « LA PARTIE A »

D'autre part,
[Nom du partenaire], société [forme juridique], au capital de [montant], immatriculée au RCCM sous le numéro [numéro], dont le siège social est situé à [adresse], représentée par [nom du représentant], en sa qualité de [fonction].

Ci-après dénommée « LA PARTIE B »

Collectivement dénommées « LES PARTIES »

ARTICLE 1 - OBJET DU CONTRAT
Le présent contrat a pour objet de définir les termes et conditions du partenariat stratégique entre LES PARTIES en vue de [décrire l'objet du partenariat].

ARTICLE 2 - DURÉE
Le présent contrat est conclu pour une durée de [durée] à compter de sa signature. Il pourra être renouvelé par accord écrit des PARTIES.

ARTICLE 3 - OBLIGATIONS DES PARTIES
3.1 - Obligations de LA PARTIE A :
[Décrire les obligations]

3.2 - Obligations de LA PARTIE B :
[Décrire les obligations]

ARTICLE 4 - CONDITIONS FINANCIÈRES
[Détailler les conditions financières]

ARTICLE 5 - CONFIDENTIALITÉ
LES PARTIES s'engagent à garder confidentielles toutes les informations échangées dans le cadre du présent contrat.

ARTICLE 6 - RÉSILIATION
Le présent contrat pourra être résilié par l'une ou l'autre des PARTIES moyennant un préavis de [durée].

ARTICLE 7 - LOI APPLICABLE ET RÈGLEMENT DES LITIGES
Le présent contrat est régi par le droit guinéen. Tout litige sera soumis aux tribunaux compétents de [ville].

Fait à [ville], le [date]
En deux exemplaires originaux

Pour LA PARTIE A                    Pour LA PARTIE B
[Signature]                         [Signature]`
    },
    {
      id: 'commercial',
      name: 'Contrat de Partenariat Commercial',
      type: 'commercial',
      terms: `CONTRAT DE PARTENARIAT COMMERCIAL

ENTRE LES SOUSSIGNÉS :

[Coordonnées complètes des parties]

ARTICLE 1 - OBJET
Le présent contrat a pour objet d'établir un partenariat commercial entre LES PARTIES pour la distribution/commercialisation de [produits/services].

ARTICLE 2 - TERRITOIRE
Le territoire couvert par le présent contrat est : [définir le territoire].

ARTICLE 3 - CONDITIONS COMMERCIALES
3.1 - Prix et tarifs : [détailler]
3.2 - Conditions de paiement : [détailler]
3.3 - Objectifs de vente : [détailler]

ARTICLE 4 - OBLIGATIONS DES PARTIES
[Détailler les obligations]

ARTICLE 5 - EXCLUSIVITÉ
[Définir les conditions d'exclusivité le cas échéant]

ARTICLE 6 - DURÉE ET RÉSILIATION
Durée : [définir]
Conditions de résiliation : [définir]

ARTICLE 7 - DISPOSITIONS GÉNÉRALES
[Ajouter les dispositions générales]

Fait à [ville], le [date]

Signatures`
    },
    {
      id: 'distribution',
      name: 'Accord de Distribution',
      type: 'distribution',
      terms: `ACCORD DE DISTRIBUTION

ENTRE LES SOUSSIGNÉS :

[Coordonnées des parties]

ARTICLE 1 - OBJET
Le fournisseur confie au distributeur la distribution de ses produits selon les termes définis ci-après.

ARTICLE 2 - PRODUITS CONCERNÉS
[Liste des produits]

ARTICLE 3 - TERRITOIRE
[Définir le territoire]

ARTICLE 4 - CONDITIONS TARIFAIRES
4.1 - Prix d'achat : [définir]
4.2 - Remises et ristournes : [définir]
4.3 - Conditions de paiement : [définir]

ARTICLE 5 - OBLIGATIONS DU DISTRIBUTEUR
[Détailler]

ARTICLE 6 - OBLIGATIONS DU FOURNISSEUR
[Détailler]

ARTICLE 7 - OBJECTIFS ET QUOTAS
[Définir les objectifs]

ARTICLE 8 - DURÉE
[Définir la durée]

ARTICLE 9 - RÉSILIATION
[Conditions de résiliation]

Fait à [ville], le [date]

Signatures`
    },
    {
      id: 'technical',
      name: 'Contrat de Partenariat Technique',
      type: 'technical',
      terms: `CONTRAT DE PARTENARIAT TECHNIQUE

ENTRE LES SOUSSIGNÉS :

[Coordonnées des parties]

ARTICLE 1 - OBJET
Le présent contrat a pour objet la collaboration technique entre LES PARTIES pour [définir l'objet].

ARTICLE 2 - PRESTATIONS TECHNIQUES
2.1 - Services fournis : [détailler]
2.2 - Niveau de service (SLA) : [définir]
2.3 - Support technique : [définir]

ARTICLE 3 - PROPRIÉTÉ INTELLECTUELLE
[Définir les droits de propriété intellectuelle]

ARTICLE 4 - TRANSFERT DE COMPÉTENCES
[Détailler les formations et transferts de compétences]

ARTICLE 5 - CONDITIONS FINANCIÈRES
[Détailler]

ARTICLE 6 - CONFIDENTIALITÉ
[Clauses de confidentialité]

ARTICLE 7 - DURÉE ET RÉSILIATION
[Définir]

Fait à [ville], le [date]

Signatures`
    },
    {
      id: 'financial',
      name: 'Accord de Partenariat Financier',
      type: 'financial',
      terms: `ACCORD DE PARTENARIAT FINANCIER

ENTRE LES SOUSSIGNÉS :

[Coordonnées des parties]

ARTICLE 1 - OBJET
Le présent accord définit les modalités du partenariat financier entre LES PARTIES.

ARTICLE 2 - MONTANT ET MODALITÉS
2.1 - Montant de l'investissement/financement : [montant]
2.2 - Modalités de versement : [détailler]
2.3 - Taux et conditions : [définir]

ARTICLE 3 - UTILISATION DES FONDS
[Définir l'utilisation]

ARTICLE 4 - GARANTIES
[Définir les garanties]

ARTICLE 5 - RÉPARTITION DES BÉNÉFICES
[Définir la répartition]

ARTICLE 6 - GOUVERNANCE
[Définir les règles de gouvernance]

ARTICLE 7 - DURÉE
[Définir]

ARTICLE 8 - CONDITIONS DE SORTIE
[Définir les conditions]

Fait à [ville], le [date]

Signatures`
    }
  ];

  const handleTemplateSelect = (templateId: string) => {
    setSelectedContractTemplate(templateId);
    const template = contractTemplates.find(t => t.id === templateId);
    if (template) {
      setFormData({
        ...formData,
        contract_type: template.type,
        title: template.name,
        terms: template.terms
      });
    }
  };

  const getStatusColor = (status: string) => {
    const colors: any = {
      draft: 'bg-gray-100 text-gray-700',
      under_review: 'bg-blue-100 text-blue-700',
      signed: 'bg-purple-100 text-purple-700',
      active: 'bg-green-100 text-green-700',
      expired: 'bg-orange-100 text-orange-700',
      terminated: 'bg-red-100 text-red-700'
    };
    return colors[status] || colors.draft;
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      draft: 'Brouillon',
      under_review: 'En révision',
      signed: 'Signé',
      active: 'Actif',
      expired: 'Expiré',
      terminated: 'Résilié'
    };
    return labels[status] || status;
  };

  const stats = {
    total: contracts.length,
    active: contracts.filter(c => c.status === 'active').length,
    signed: contracts.filter(c => c.status === 'signed').length,
    totalValue: contracts.filter(c => c.status === 'active' && c.value).reduce((sum, c) => sum + parseFloat(c.value || 0), 0)
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Contrats de Partenariat</h2>
          <p className="text-gray-600 mt-1">{filteredContracts.length} contrats</p>
        </div>
        <button
          onClick={() => {
            setEditingContract(null);
            resetForm();
            setShowForm(!showForm);
          }}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouveau Contrat
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-3xl font-bold">{stats.total}</span>
          </div>
          <p className="text-white/90">Total Contrats</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-3xl font-bold">{stats.active}</span>
          </div>
          <p className="text-white/90">Contrats Actifs</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <FileText size={24} />
            <span className="text-3xl font-bold">{stats.signed}</span>
          </div>
          <p className="text-white/90">Signés</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-2">
            <DollarSign size={24} />
            <span className="text-2xl font-bold">{(stats.totalValue / 1000000).toFixed(1)}M</span>
          </div>
          <p className="text-white/90">Valeur Active</p>
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">
              {editingContract ? 'Modifier le contrat' : 'Nouveau contrat'}
            </h3>
            <button onClick={() => { setShowForm(false); setEditingContract(null); }} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>

          {!editingContract && (
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Modèles de contrat pré-rédigés
              </label>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {contractTemplates.map(template => (
                  <button
                    key={template.id}
                    type="button"
                    onClick={() => handleTemplateSelect(template.id)}
                    className={`p-4 border-2 rounded-lg text-left transition-all ${
                      selectedContractTemplate === template.id
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-blue-300 bg-white'
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <FileText size={20} className={selectedContractTemplate === template.id ? 'text-blue-600' : 'text-gray-400'} />
                      <div>
                        <p className="font-medium text-gray-900 text-sm">{template.name}</p>
                        <p className="text-xs text-gray-500 mt-1">Type: {template.type}</p>
                      </div>
                    </div>
                  </button>
                ))}
              </div>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Partenaire <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.partner_id}
                  onChange={(e) => setFormData({ ...formData, partner_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Sélectionner un partenaire</option>
                  {partners.map(p => (
                    <option key={p.id} value={p.id}>
                      {p.company_name} {p.status === 'active' ? '✓' : `(${p.status})`}
                    </option>
                  ))}
                </select>
                {partners.length === 0 && (
                  <p className="text-xs text-orange-600 mt-1">
                    Aucun partenaire trouvé. Veuillez d'abord créer un partenaire.
                  </p>
                )}
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Référence <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.reference || 'Sera générée automatiquement'}
                  readOnly
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg bg-gray-50 text-gray-600 cursor-not-allowed"
                  placeholder="CONT-PART-2024-001"
                />
                <p className="text-xs text-gray-500 mt-1">Générée automatiquement lors de la sauvegarde</p>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type de contrat <span className="text-red-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={formData.contract_type}
                  onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Distribution, Joint-venture, etc."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Statut</label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="draft">Brouillon</option>
                  <option value="under_review">En révision</option>
                  <option value="signed">Signé</option>
                  <option value="active">Actif</option>
                  <option value="expired">Expiré</option>
                  <option value="terminated">Résilié</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date de début <span className="text-red-500">*</span>
                </label>
                <input
                  type="date"
                  required
                  value={formData.start_date}
                  onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de fin</label>
                <input
                  type="date"
                  value={formData.end_date}
                  onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Date de signature</label>
                <input
                  type="date"
                  value={formData.signed_date}
                  onChange={(e) => setFormData({ ...formData, signed_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Valeur</label>
                <input
                  type="number"
                  value={formData.value}
                  onChange={(e) => setFormData({ ...formData, value: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Devise</label>
                <select
                  value={formData.currency}
                  onChange={(e) => setFormData({ ...formData, currency: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value={currency}>{currency}</option>
                  <option value="USD">USD</option>
                  <option value="EUR">EUR</option>
                </select>
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">URL du document</label>
                <input
                  type="url"
                  value={formData.document_url}
                  onChange={(e) => setFormData({ ...formData, document_url: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="https://"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Termes et conditions</label>
                <textarea
                  value={formData.terms}
                  onChange={(e) => setFormData({ ...formData, terms: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="md:col-span-2">
                <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium"
              >
                {editingContract ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditingContract(null); }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
            <input
              type="text"
              placeholder="Rechercher un contrat..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les statuts</option>
            <option value="draft">Brouillon</option>
            <option value="under_review">En révision</option>
            <option value="signed">Signé</option>
            <option value="active">Actif</option>
            <option value="expired">Expiré</option>
            <option value="terminated">Résilié</option>
          </select>
        </div>
      </div>

      <div className="space-y-4">
        {filteredContracts.map((contract) => (
          <div key={contract.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start justify-between mb-4">
              <div className="flex-1">
                <div className="flex items-center gap-3 mb-2">
                  <h3 className="text-lg font-bold text-gray-900">{contract.title}</h3>
                  <span className={`px-3 py-1 text-sm rounded-full font-medium ${getStatusColor(contract.status)}`}>
                    {getStatusLabel(contract.status)}
                  </span>
                </div>
                <div className="flex items-center gap-4 text-sm text-gray-600">
                  <span className="font-medium">{contract.reference}</span>
                  {contract.partner && (
                    <>
                      <span>•</span>
                      <span>{contract.partner.company_name}</span>
                    </>
                  )}
                  <span>•</span>
                  <span>{contract.contract_type}</span>
                </div>
              </div>
              <div className="flex gap-2">
                <button
                  onClick={() => setViewingContract(contract)}
                  className="px-3 py-1 text-green-600 hover:bg-green-50 rounded-lg flex items-center gap-1"
                >
                  <Printer size={16} />
                  Imprimer
                </button>
                <button
                  onClick={() => handleEdit(contract)}
                  className="px-3 py-1 text-blue-600 hover:bg-blue-50 rounded-lg"
                >
                  Modifier
                </button>
                <button
                  onClick={() => handleDelete(contract.id)}
                  className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
                >
                  Supprimer
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
              <div className="flex items-center gap-2 text-sm">
                <Calendar size={16} className="text-gray-400" />
                <span className="text-gray-600">Début:</span>
                <span className="font-medium">{new Date(contract.start_date).toLocaleDateString('fr-FR')}</span>
              </div>
              {contract.end_date && (
                <div className="flex items-center gap-2 text-sm">
                  <Calendar size={16} className="text-gray-400" />
                  <span className="text-gray-600">Fin:</span>
                  <span className="font-medium">{new Date(contract.end_date).toLocaleDateString('fr-FR')}</span>
                </div>
              )}
              {contract.value && (
                <div className="flex items-center gap-2 text-sm">
                  <DollarSign size={16} className="text-gray-400" />
                  <span className="font-medium text-green-600">
                    {parseFloat(contract.value).toLocaleString('fr-FR')} {contract.currency}
                  </span>
                </div>
              )}
            </div>

            {contract.terms && (
              <p className="text-gray-700 text-sm mb-4">{contract.terms}</p>
            )}

            {contract.document_url && (
              <div className="border-t border-gray-200 pt-4">
                <a
                  href={contract.document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-blue-600 hover:text-blue-700 text-sm flex items-center gap-2"
                >
                  <FileText size={16} />
                  Voir le document
                </a>
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredContracts.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun contrat trouvé</h3>
          <p className="text-gray-600">Commencez par créer votre premier contrat de partenariat</p>
        </div>
      )}

      {viewingContract && (
        <PartnershipContractPDF
          contract={viewingContract}
          onClose={() => setViewingContract(null)}
        />
      )}
    </div>
  );
}
