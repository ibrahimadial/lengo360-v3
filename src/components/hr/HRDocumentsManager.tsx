import { useState, useEffect } from 'react';
import { FileText, Upload, Download, Trash2, Search, Plus, X, Archive, Eye, Edit, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface HRDocument {
  id: string;
  document_category: string;
  title: string;
  description: string | null;
  document_url: string;
  file_size: number | null;
  file_type: string | null;
  version: string;
  effective_date: string;
  expiry_date: string | null;
  is_active: boolean;
  uploaded_by: string | null;
  created_at: string;
  updated_at: string;
}

interface HRDocumentsManagerProps {
  isEmployeeView?: boolean;
}

export default function HRDocumentsManager({ isEmployeeView = false }: HRDocumentsManagerProps) {
  const [documents, setDocuments] = useState<HRDocument[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showActiveOnly, setShowActiveOnly] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<HRDocument | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    document_category: 'regulation',
    title: '',
    description: '',
    version: '1.0',
    effective_date: new Date().toISOString().split('T')[0],
    expiry_date: '',
    file: null as File | null
  });

  const documentCategories = [
    { value: 'regulation', label: 'Règlement intérieur', icon: '📋' },
    { value: 'procedure', label: 'Procédure', icon: '📝' },
    { value: 'template', label: 'Modèle de document', icon: '📄' },
    { value: 'policy', label: 'Politique RH', icon: '📜' },
    { value: 'legal', label: 'Document légal', icon: '⚖️' },
    { value: 'other', label: 'Autre', icon: '📁' }
  ];

  useEffect(() => {
    if (user) {
      fetchDocuments();
    }
  }, [user]);

  const fetchDocuments = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('hr_administrative_documents')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setDocuments(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.files && e.target.files[0]) {
      setFormData({ ...formData, file: e.target.files[0] });
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      setUploading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) throw new Error('Company not found');

      let documentUrl = selectedDocument?.document_url || '';

      if (formData.file) {
        const fileExt = formData.file.name.split('.').pop();
        const fileName = `${profile.company_id}/hr-docs/${Date.now()}.${fileExt}`;

        const { error: uploadError } = await supabase.storage
          .from('company-assets')
          .upload(fileName, formData.file);

        if (uploadError) throw uploadError;

        const { data: { publicUrl } } = supabase.storage
          .from('company-assets')
          .getPublicUrl(fileName);

        documentUrl = publicUrl;
      }

      const documentData = {
        company_id: profile.company_id,
        document_category: formData.document_category,
        title: formData.title,
        description: formData.description || null,
        document_url: documentUrl,
        file_size: formData.file?.size || selectedDocument?.file_size || null,
        file_type: formData.file?.type || selectedDocument?.file_type || null,
        version: formData.version,
        effective_date: formData.effective_date,
        expiry_date: formData.expiry_date || null,
        uploaded_by: user?.id
      };

      if (isEditing && selectedDocument) {
        const { error } = await supabase
          .from('hr_administrative_documents')
          .update(documentData)
          .eq('id', selectedDocument.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('hr_administrative_documents')
          .insert(documentData);

        if (error) throw error;
      }

      setShowModal(false);
      resetForm();
      fetchDocuments();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement du document');
    } finally {
      setUploading(false);
    }
  };

  const handleEdit = (doc: HRDocument) => {
    setSelectedDocument(doc);
    setFormData({
      document_category: doc.document_category,
      title: doc.title,
      description: doc.description || '',
      version: doc.version,
      effective_date: doc.effective_date,
      expiry_date: doc.expiry_date || '',
      file: null
    });
    setIsEditing(true);
    setShowModal(true);
  };

  const handleArchive = async (documentId: string, isActive: boolean) => {
    try {
      const { error } = await supabase
        .from('hr_administrative_documents')
        .update({ is_active: !isActive })
        .eq('id', documentId);

      if (error) throw error;
      fetchDocuments();
    } catch (error) {
    }
  };

  const handleDelete = async (documentId: string) => {
    if (!confirm('Voulez-vous supprimer définitivement ce document ?')) return;

    try {
      const { error } = await supabase
        .from('hr_administrative_documents')
        .delete()
        .eq('id', documentId);

      if (error) throw error;
      fetchDocuments();
    } catch (error) {
    }
  };

  const resetForm = () => {
    setFormData({
      document_category: 'regulation',
      title: '',
      description: '',
      version: '1.0',
      effective_date: new Date().toISOString().split('T')[0],
      expiry_date: '',
      file: null
    });
    setIsEditing(false);
    setSelectedDocument(null);
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch =
      doc.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.description?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || doc.document_category === categoryFilter;
    const matchesActive = !showActiveOnly || doc.is_active;

    return matchesSearch && matchesCategory && matchesActive;
  });

  const getCategoryInfo = (category: string) => {
    return documentCategories.find(c => c.value === category) || { label: category, icon: '📁' };
  };

  const isExpiringSoon = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    const today = new Date();
    const expiry = new Date(expiryDate);
    const daysUntilExpiry = Math.floor((expiry.getTime() - today.getTime()) / (1000 * 60 * 60 * 24));
    return daysUntilExpiry <= 30 && daysUntilExpiry >= 0;
  };

  const isExpired = (expiryDate: string | null) => {
    if (!expiryDate) return false;
    return new Date(expiryDate) < new Date();
  };

  const formatFileSize = (bytes: number | null) => {
    if (!bytes) return '-';
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Documents Administratifs RH</h3>
          <p className="text-sm text-gray-600">
            {isEmployeeView ? 'Consulter les documents administratifs' : 'Règlements, procédures, modèles et politiques'}
          </p>
        </div>
        {!isEmployeeView && (
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            <span>Ajouter un document</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Toutes les catégories</option>
          {documentCategories.map(cat => (
            <option key={cat.value} value={cat.value}>{cat.icon} {cat.label}</option>
          ))}
        </select>

        <label className="flex items-center gap-2 px-4 py-2 border border-gray-300 rounded-lg cursor-pointer hover:bg-gray-50">
          <input
            type="checkbox"
            checked={showActiveOnly}
            onChange={(e) => setShowActiveOnly(e.target.checked)}
            className="rounded border-gray-300 text-blue-600 focus:ring-blue-500"
          />
          <span className="text-sm text-gray-700">Documents actifs seulement</span>
        </label>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredDocuments.map((doc) => {
          const categoryInfo = getCategoryInfo(doc.document_category);
          const expiringSoon = isExpiringSoon(doc.expiry_date);
          const expired = isExpired(doc.expiry_date);

          return (
            <div
              key={doc.id}
              className={`bg-white border rounded-lg p-4 hover:shadow-md transition-shadow ${
                !doc.is_active ? 'opacity-60 bg-gray-50' : ''
              } ${expired ? 'border-red-300' : expiringSoon ? 'border-yellow-300' : 'border-gray-200'}`}
            >
              <div className="flex items-start justify-between mb-3">
                <div className="flex items-center gap-2">
                  <span className="text-2xl">{categoryInfo.icon}</span>
                  <div>
                    <h4 className="font-semibold text-gray-900 line-clamp-1">{doc.title}</h4>
                    <p className="text-xs text-gray-500">{categoryInfo.label}</p>
                  </div>
                </div>
                {!doc.is_active && (
                  <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                    Archivé
                  </span>
                )}
              </div>

              {doc.description && (
                <p className="text-sm text-gray-600 mb-3 line-clamp-2">{doc.description}</p>
              )}

              <div className="space-y-2 mb-3">
                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Version</span>
                  <span className="font-medium">{doc.version}</span>
                </div>

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Date d'effet</span>
                  <span className="font-medium">
                    {new Date(doc.effective_date).toLocaleDateString('fr-FR')}
                  </span>
                </div>

                {doc.expiry_date && (
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-gray-500">Expiration</span>
                    <div className="flex items-center gap-1">
                      {expired && <AlertCircle size={14} className="text-red-500" />}
                      {expiringSoon && !expired && <AlertCircle size={14} className="text-yellow-500" />}
                      <span className={`font-medium ${expired ? 'text-red-600' : expiringSoon ? 'text-yellow-600' : 'text-gray-700'}`}>
                        {new Date(doc.expiry_date).toLocaleDateString('fr-FR')}
                      </span>
                    </div>
                  </div>
                )}

                <div className="flex items-center justify-between text-xs text-gray-500">
                  <span>Taille</span>
                  <span className="font-medium">{formatFileSize(doc.file_size)}</span>
                </div>
              </div>

              <div className="flex items-center gap-2 pt-3 border-t border-gray-200">
                <button
                  onClick={() => {
                    setSelectedDocument(doc);
                    setShowDetailsModal(true);
                  }}
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-blue-600 bg-blue-50 rounded hover:bg-blue-100"
                  title="Détails"
                >
                  <Eye size={16} />
                  <span>Détails</span>
                </button>

                <a
                  href={doc.document_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 text-sm text-green-600 bg-green-50 rounded hover:bg-green-100"
                  title="Télécharger"
                >
                  <Download size={16} />
                  <span>Télécharger</span>
                </a>

                {!isEmployeeView && (
                  <div className="flex gap-1">
                    <button
                      onClick={() => handleEdit(doc)}
                      className="p-2 text-gray-600 hover:bg-gray-100 rounded"
                      title="Modifier"
                    >
                      <Edit size={16} />
                    </button>

                    <button
                      onClick={() => handleArchive(doc.id, doc.is_active)}
                      className="p-2 text-yellow-600 hover:bg-yellow-50 rounded"
                      title={doc.is_active ? 'Archiver' : 'Activer'}
                    >
                      <Archive size={16} />
                    </button>

                    <button
                      onClick={() => handleDelete(doc.id)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                      title="Supprimer"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12 bg-white rounded-lg border border-gray-200">
          <FileText className="mx-auto h-12 w-12 text-gray-400" />
          <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun document</h3>
          <p className="mt-1 text-sm text-gray-500">Commencez par ajouter un document administratif RH.</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-lg font-semibold text-white">
                {isEditing ? 'Modifier le document' : 'Ajouter un document'}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-white hover:text-gray-200"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Catégorie *
                </label>
                <select
                  required
                  value={formData.document_category}
                  onChange={(e) => setFormData({ ...formData, document_category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {documentCategories.map(cat => (
                    <option key={cat.value} value={cat.value}>
                      {cat.icon} {cat.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre *
                </label>
                <input
                  type="text"
                  required
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="Ex: Règlement intérieur 2024"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Description du document"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Version
                  </label>
                  <input
                    type="text"
                    value={formData.version}
                    onChange={(e) => setFormData({ ...formData, version: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date d'effet *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.effective_date}
                    onChange={(e) => setFormData({ ...formData, effective_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Date d'expiration
                </label>
                <input
                  type="date"
                  value={formData.expiry_date}
                  onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fichier {!isEditing && '*'}
                </label>
                <input
                  type="file"
                  required={!isEditing}
                  onChange={handleFileSelect}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {formData.file && (
                  <p className="mt-2 text-sm text-gray-600">
                    Fichier sélectionné: {formData.file.name} ({formatFileSize(formData.file.size)})
                  </p>
                )}
                {isEditing && !formData.file && (
                  <p className="mt-2 text-sm text-gray-500">
                    Laissez vide pour conserver le fichier actuel
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={uploading}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 flex items-center gap-2"
                >
                  <Upload size={20} />
                  <span>{uploading ? 'Enregistrement...' : isEditing ? 'Mettre à jour' : 'Ajouter'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailsModal && selectedDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Détails du document</h3>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Catégorie</label>
                <p className="text-gray-900">
                  {getCategoryInfo(selectedDocument.document_category).icon}{' '}
                  {getCategoryInfo(selectedDocument.document_category).label}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Titre</label>
                <p className="text-gray-900">{selectedDocument.title}</p>
              </div>

              {selectedDocument.description && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Description</label>
                  <p className="text-gray-900">{selectedDocument.description}</p>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Version</label>
                  <p className="text-gray-900">{selectedDocument.version}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Taille du fichier</label>
                  <p className="text-gray-900">{formatFileSize(selectedDocument.file_size)}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Date d'effet</label>
                  <p className="text-gray-900">
                    {new Date(selectedDocument.effective_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Date d'expiration</label>
                  <p className="text-gray-900">
                    {selectedDocument.expiry_date
                      ? new Date(selectedDocument.expiry_date).toLocaleDateString('fr-FR')
                      : '-'
                    }
                  </p>
                </div>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Statut</label>
                <p className="text-gray-900">
                  {selectedDocument.is_active ? 'Actif' : 'Archivé'}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Créé le</label>
                <p className="text-gray-900">
                  {new Date(selectedDocument.created_at).toLocaleDateString('fr-FR')}
                </p>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Fermer
              </button>
              <a
                href={selectedDocument.document_url}
                target="_blank"
                rel="noopener noreferrer"
                className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
              >
                <Download size={20} />
                <span>Télécharger</span>
              </a>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
