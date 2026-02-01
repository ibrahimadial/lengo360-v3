import { useState, useEffect } from 'react';
import { FileText, Download, Plus, Search, X, Trash2, Upload, DollarSign, Edit2, ToggleLeft, ToggleRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function AdministrativeDocumentsManager() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [filteredDocuments, setFilteredDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showForm, setShowForm] = useState(false);
  const [viewingDocument, setViewingDocument] = useState<any>(null);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [editingDocument, setEditingDocument] = useState<any>(null);
  const [formData, setFormData] = useState({
    category: 'contract',
    title: '',
    description: '',
    content: '',
    price: '0',
    currency: 'GNF',
    file_url: ''
  });

  const categories = [
    { value: 'contract', label: 'Contrats' },
    { value: 'letter', label: 'Lettres administratives' },
    { value: 'invoice', label: 'Factures & Devis' },
    { value: 'report', label: 'Rapports' },
    { value: 'policy', label: 'Politiques & Procédures' },
    { value: 'hr', label: 'Ressources Humaines' },
    { value: 'legal', label: 'Documents légaux' },
    { value: 'tax', label: 'Documents fiscaux' },
    { value: 'certification', label: 'Certifications' },
    { value: 'registration', label: 'Enregistrements' },
    { value: 'other', label: 'Autres' }
  ];

  useEffect(() => {
    fetchDocuments();

    // Écouter les changements en temps réel
    const channel = supabase
      .channel('document_templates_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'document_templates',
          filter: 'is_admin_document=eq.true'
        },
        (payload) => {

          if (payload.eventType === 'INSERT') {
            setDocuments(prev => [payload.new as any, ...prev]);
          } else if (payload.eventType === 'UPDATE') {
            setDocuments(prev =>
              prev.map(doc => doc.id === payload.new.id ? payload.new as any : doc)
            );
          } else if (payload.eventType === 'DELETE') {
            setDocuments(prev => prev.filter(doc => doc.id !== payload.old.id));
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    filterDocuments();
  }, [documents, searchTerm, categoryFilter]);

  const fetchDocuments = async () => {
    try {
      // Récupérer les documents
      const { data: docs, error: docsError } = await supabase
        .from('document_templates')
        .select('*')
        .eq('is_admin_document', true)
        .order('created_at', { ascending: false });

      if (docsError) throw docsError;

      // Récupérer le nombre d'achats complétés pour chaque document
      const documentsWithPurchases = await Promise.all(
        (docs || []).map(async (doc) => {
          const { count } = await supabase
            .from('document_purchases')
            .select('*', { count: 'exact', head: true })
            .eq('document_id', doc.id)
            .eq('payment_status', 'completed');

          return {
            ...doc,
            purchase_count: count || 0
          };
        })
      );

      setDocuments(documentsWithPurchases);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterDocuments = () => {
    let filtered = documents;

    if (searchTerm) {
      filtered = filtered.filter(d =>
        d.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        d.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(d => d.category === categoryFilter);
    }

    setFilteredDocuments(filtered);
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setUploadingFile(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;
      const filePath = fileName;

      const { error: uploadError } = await supabase.storage
        .from('admin-documents')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('admin-documents')
        .getPublicUrl(filePath);

      setFormData({
        ...formData,
        file_url: publicUrl,
        content: file.name
      });
    } catch (error: any) {
      alert('Erreur lors du téléchargement du fichier');
    } finally {
      setUploadingFile(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data, error } = await supabase
        .from('document_templates')
        .insert([{
          ...formData,
          price: parseFloat(formData.price),
          is_admin_document: true,
          is_public: true,
          created_by: user.id
        }])
        .select()
        .single();

      if (error) throw error;

      // Ajouter immédiatement le nouveau document au state
      if (data) {
        setDocuments(prev => [data, ...prev]);
      }

      setShowForm(false);
      resetForm();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {

      const { error } = await supabase
        .from('document_templates')
        .delete()
        .eq('id', id);

      if (error) {
        throw error;
      }


      // Mettre à jour immédiatement le state local
      setDocuments(prev => prev.filter(doc => doc.id !== id));

      alert('Document supprimé avec succès !');
    } catch (error: any) {
      alert('Erreur lors de la suppression: ' + error.message);
    }
  };

  const handleEdit = (doc: any) => {
    setEditingDocument(doc);
    setFormData({
      category: doc.category,
      title: doc.title,
      description: doc.description || '',
      content: doc.content || '',
      price: doc.price.toString(),
      currency: doc.currency,
      file_url: doc.file_url || ''
    });
    setShowForm(true);
  };

  const handleUpdate = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { error } = await supabase
        .from('document_templates')
        .update({
          category: formData.category,
          title: formData.title,
          description: formData.description,
          content: formData.content,
          price: parseFloat(formData.price),
          currency: formData.currency,
          file_url: formData.file_url,
          updated_at: new Date().toISOString()
        })
        .eq('id', editingDocument.id);

      if (error) throw error;

      // Mettre à jour le state local
      setDocuments(prev =>
        prev.map(doc =>
          doc.id === editingDocument.id
            ? { ...doc, ...formData, price: parseFloat(formData.price), updated_at: new Date().toISOString() }
            : doc
        )
      );

      setShowForm(false);
      setEditingDocument(null);
      resetForm();
      alert('Document mis à jour avec succès !');
    } catch (error: any) {
      alert('Erreur lors de la mise à jour: ' + error.message);
    }
  };

  const handleToggleActive = async (doc: any) => {
    try {
      const newStatus = !doc.is_public;
      const { error } = await supabase
        .from('document_templates')
        .update({ is_public: newStatus })
        .eq('id', doc.id);

      if (error) throw error;

      // Mettre à jour le state local
      setDocuments(prev =>
        prev.map(d => (d.id === doc.id ? { ...d, is_public: newStatus } : d))
      );

      alert(`Document ${newStatus ? 'activé' : 'désactivé'} avec succès !`);
    } catch (error: any) {
      alert('Erreur lors de la modification du statut: ' + error.message);
    }
  };

  const resetForm = () => {
    setFormData({
      category: 'contract',
      title: '',
      description: '',
      content: '',
      price: '0',
      currency: 'GNF',
      file_url: ''
    });
    setEditingDocument(null);
  };

  const stats = {
    total: documents.length,
    paid: documents.filter(d => parseFloat(d.price) > 0).length,
    free: documents.filter(d => parseFloat(d.price) === 0).length,
    totalRevenue: documents.reduce((sum, d) => {
      const purchases = d.purchase_count || 0;
      return sum + (parseFloat(d.price) * purchases);
    }, 0)
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">Documents Administratifs</h3>
          <p className="text-gray-600 mt-1">Gérer les documents payants pour les entreprises</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouveau Document
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <FileText size={24} className="mb-2" />
          <p className="text-3xl font-bold">{stats.total}</p>
          <p className="text-white/90">Total Documents</p>
        </div>
        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <DollarSign size={24} className="mb-2" />
          <p className="text-3xl font-bold">{stats.paid}</p>
          <p className="text-white/90">Documents Payants</p>
        </div>
        <div className="bg-gradient-to-br from-gray-500 to-gray-600 rounded-xl p-6 text-white">
          <Download size={24} className="mb-2" />
          <p className="text-3xl font-bold">{stats.free}</p>
          <p className="text-white/90">Documents Gratuits</p>
        </div>
        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <DollarSign size={24} className="mb-2" />
          <p className="text-2xl font-bold">{stats.totalRevenue.toLocaleString('fr-FR')} GNF</p>
          <p className="text-white/90">Revenus Estimés</p>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un document..."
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

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-bold text-gray-900">
              {editingDocument ? 'Modifier le Document' : 'Nouveau Document'}
            </h3>
            <button onClick={() => { setShowForm(false); resetForm(); }} className="p-2 hover:bg-gray-100 rounded-lg">
              <X size={20} />
            </button>
          </div>
          <form onSubmit={editingDocument ? handleUpdate : handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Catégorie <span className="text-red-500">*</span>
                </label>
                <select
                  required
                  value={formData.category}
                  onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map(cat => (
                    <option key={cat.value} value={cat.value}>{cat.label}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Prix (GNF) <span className="text-red-500">*</span>
                </label>
                <input
                  type="number"
                  required
                  min="0"
                  step="1"
                  value={formData.price}
                  onChange={(e) => setFormData({ ...formData, price: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="0 pour gratuit"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Titre <span className="text-red-500">*</span>
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                placeholder="Nom du document"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                rows={2}
                placeholder="Brève description du document"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fichier Document <span className="text-red-500">*</span>
              </label>
              <div className="flex gap-3">
                <label className="flex-1 flex items-center justify-center px-4 py-3 border-2 border-dashed border-gray-300 rounded-lg cursor-pointer hover:border-blue-500 hover:bg-blue-50 transition-colors">
                  <Upload size={20} className="mr-2" />
                  <span className="text-sm text-gray-600">
                    {uploadingFile ? 'Téléchargement...' : formData.file_url ? 'Fichier téléchargé' : 'Choisir un fichier'}
                  </span>
                  <input
                    type="file"
                    onChange={handleFileUpload}
                    className="hidden"
                    accept=".pdf,.doc,.docx,.txt"
                    disabled={uploadingFile}
                  />
                </label>
              </div>
              {formData.file_url && (
                <p className="text-xs text-green-600 mt-2">✓ Fichier téléchargé avec succès</p>
              )}
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="submit"
                disabled={uploadingFile || !formData.file_url}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {editingDocument ? 'Mettre à jour' : 'Enregistrer'}
              </button>
              <button
                type="button"
                onClick={() => { setShowForm(false); resetForm(); }}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocuments.map(doc => {
          const isPaid = parseFloat(doc.price) > 0;
          const purchases = doc.purchase_count || 0;

          return (
            <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-start gap-3">
                  <div className={`p-2 ${isPaid ? 'bg-green-100' : 'bg-blue-100'} rounded-lg`}>
                    <FileText size={20} className={isPaid ? 'text-green-600' : 'text-blue-600'} />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900">{doc.title}</h4>
                    <p className="text-xs text-gray-500 mt-1">
                      {categories.find(c => c.value === doc.category)?.label}
                    </p>
                  </div>
                </div>
              </div>

              {doc.description && (
                <p className="text-sm text-gray-600 mb-4 line-clamp-2">{doc.description}</p>
              )}

              <div className="flex items-center justify-between mb-4">
                {isPaid ? (
                  <div className="flex items-center gap-1 text-green-600 font-semibold">
                    <DollarSign size={16} />
                    <span>{parseFloat(doc.price).toLocaleString('fr-FR')} {doc.currency}</span>
                  </div>
                ) : (
                  <span className="text-sm font-medium text-blue-600">Gratuit</span>
                )}
                <span className="text-xs text-gray-500">{purchases} achats</span>
              </div>

              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setViewingDocument(doc)}
                    className="flex-1 px-3 py-2 bg-blue-50 hover:bg-blue-100 text-blue-600 rounded-lg text-sm font-medium"
                  >
                    Voir
                  </button>
                  <button
                    onClick={() => handleEdit(doc)}
                    className="p-2 bg-amber-50 hover:bg-amber-100 text-amber-600 rounded-lg"
                    title="Modifier"
                  >
                    <Edit2 size={18} />
                  </button>
                  <button
                    onClick={() => handleDelete(doc.id)}
                    className="p-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
                    title="Supprimer"
                  >
                    <Trash2 size={18} />
                  </button>
                </div>
                <button
                  onClick={() => handleToggleActive(doc)}
                  className={`w-full px-3 py-2 ${
                    doc.is_public
                      ? 'bg-green-50 hover:bg-green-100 text-green-600'
                      : 'bg-gray-50 hover:bg-gray-100 text-gray-600'
                  } rounded-lg text-sm font-medium flex items-center justify-center gap-2`}
                >
                  {doc.is_public ? (
                    <>
                      <ToggleRight size={18} />
                      Actif
                    </>
                  ) : (
                    <>
                      <ToggleLeft size={18} />
                      Inactif
                    </>
                  )}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FileText size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucun document trouvé</p>
        </div>
      )}

      {viewingDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex justify-between items-center p-6 border-b border-gray-200">
              <div>
                <h3 className="text-xl font-bold text-gray-900">{viewingDocument.title}</h3>
                <div className="flex items-center gap-3 mt-2">
                  <p className="text-sm text-gray-500">
                    {categories.find(c => c.value === viewingDocument.category)?.label}
                  </p>
                  {parseFloat(viewingDocument.price) > 0 && (
                    <span className="px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full font-medium">
                      {parseFloat(viewingDocument.price).toLocaleString('fr-FR')} {viewingDocument.currency}
                    </span>
                  )}
                </div>
              </div>
              <button
                onClick={() => setViewingDocument(null)}
                className="p-2 hover:bg-gray-100 rounded-lg"
              >
                <X size={24} />
              </button>
            </div>
            <div className="p-6 overflow-y-auto flex-1">
              {viewingDocument.description && (
                <p className="text-gray-600 mb-4 pb-4 border-b border-gray-200">{viewingDocument.description}</p>
              )}
              {viewingDocument.file_url ? (
                <div className="text-center py-8">
                  <FileText size={64} className="mx-auto text-blue-500 mb-4" />
                  <p className="text-gray-600 mb-4">Fichier attaché</p>
                  <button
                    onClick={async () => {
                      try {
                        // Déterminer le bucket et le chemin du fichier
                        let bucket = 'admin-documents';
                        let filePath = '';

                        if (viewingDocument.file_url.includes('/company-assets/')) {
                          // Ancien format: fichiers dans company-assets/admin-documents/
                          bucket = 'company-assets';
                          const match = viewingDocument.file_url.match(/\/company-assets\/(.+)$/);
                          filePath = match ? match[1] : '';
                        } else if (viewingDocument.file_url.includes('/admin-documents/')) {
                          // Nouveau format: fichiers dans admin-documents/
                          bucket = 'admin-documents';
                          const match = viewingDocument.file_url.match(/\/admin-documents\/(.+)$/);
                          filePath = match ? match[1] : '';
                        }

                        if (!filePath) {
                          throw new Error('Impossible de déterminer le chemin du fichier');
                        }

                        // Télécharger depuis le bon bucket
                        const { data, error } = await supabase.storage
                          .from(bucket)
                          .download(filePath);

                        if (error) throw error;

                        // Créer un lien de téléchargement
                        const url = window.URL.createObjectURL(data);
                        const a = document.createElement('a');
                        a.href = url;
                        a.download = viewingDocument.title || filePath.split('/').pop() || 'document';
                        document.body.appendChild(a);
                        a.click();
                        document.body.removeChild(a);
                        window.URL.revokeObjectURL(url);
                      } catch (error: any) {
                        alert('Erreur lors du téléchargement du fichier: ' + error.message);
                      }
                    }}
                    className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg"
                  >
                    <Download size={20} />
                    Télécharger le fichier
                  </button>
                </div>
              ) : (
                <pre className="whitespace-pre-wrap text-sm text-gray-700 font-mono bg-gray-50 p-4 rounded-lg">
                  {viewingDocument.content}
                </pre>
              )}
            </div>
            <div className="p-6 border-t border-gray-200 flex gap-3">
              <button
                onClick={() => setViewingDocument(null)}
                className="px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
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
