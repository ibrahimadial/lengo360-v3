import { useState, useEffect } from 'react';
import { FileText, Upload, Download, Trash2, Search, Plus, X, AlertCircle, Filter, Archive, Eye } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface EmployeeDocument {
  id: string;
  employee_id: string;
  employee_name?: string;
  document_type: string;
  document_name: string;
  document_url: string;
  document_category: string;
  expiry_date: string | null;
  version: string;
  is_active: boolean;
  notes: string | null;
  uploaded_at: string;
  updated_at: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  position: string;
}

interface EmployeeDocumentsManagerProps {
  isEmployeeView?: boolean;
}

export default function EmployeeDocumentsManager({ isEmployeeView = false }: EmployeeDocumentsManagerProps) {
  const [documents, setDocuments] = useState<EmployeeDocument[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [employeeFilter, setEmployeeFilter] = useState('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedDocument, setSelectedDocument] = useState<EmployeeDocument | null>(null);
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    document_type: '',
    document_category: 'contract',
    expiry_date: '',
    version: '1.0',
    notes: '',
    file: null as File | null
  });

  const documentCategories = [
    { value: 'contract', label: 'Contrat de travail', icon: '📄' },
    { value: 'cv', label: 'CV', icon: '📋' },
    { value: 'identity', label: 'Pièce d\'identité', icon: '🪪' },
    { value: 'diploma', label: 'Diplôme', icon: '🎓' },
    { value: 'certificate', label: 'Certificat', icon: '📜' },
    { value: 'medical', label: 'Document médical', icon: '🏥' },
    { value: 'other', label: 'Autre', icon: '📁' }
  ];

  useEffect(() => {
    if (user) {
      fetchEmployees();
      fetchDocuments();
    }
  }, [user]);

  const fetchEmployees = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_number, position')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
    }
  };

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
        .from('employee_documents')
        .select(`
          *,
          employees!inner(
            id,
            first_name,
            last_name,
            employee_number,
            company_id
          )
        `)
        .eq('employees.company_id', profile.company_id)
        .order('uploaded_at', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map(doc => ({
        ...doc,
        employee_name: `${doc.employees.first_name} ${doc.employees.last_name}`
      })) || [];

      setDocuments(formattedData);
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

  const handleUpload = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.file || !formData.employee_id) return;

    try {
      setUploading(true);

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) throw new Error('Company not found');

      const fileExt = formData.file.name.split('.').pop();
      const fileName = `${profile.company_id}/${formData.employee_id}/${Date.now()}.${fileExt}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(fileName, formData.file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(fileName);

      const { error: insertError } = await supabase
        .from('employee_documents')
        .insert({
          employee_id: formData.employee_id,
          document_type: formData.document_type,
          document_name: formData.file.name,
          document_url: publicUrl,
          document_category: formData.document_category,
          expiry_date: formData.expiry_date || null,
          version: formData.version,
          notes: formData.notes || null,
          uploaded_by: user?.id
        });

      if (insertError) throw insertError;

      setShowUploadModal(false);
      setFormData({
        employee_id: '',
        document_type: '',
        document_category: 'contract',
        expiry_date: '',
        version: '1.0',
        notes: '',
        file: null
      });
      fetchDocuments();
    } catch (error) {
      alert('Erreur lors du téléchargement du document');
    } finally {
      setUploading(false);
    }
  };

  const handleArchive = async (documentId: string) => {
    if (!confirm('Voulez-vous archiver ce document ?')) return;

    try {
      const { error } = await supabase
        .from('employee_documents')
        .update({ is_active: false })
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
        .from('employee_documents')
        .delete()
        .eq('id', documentId);

      if (error) throw error;
      fetchDocuments();
    } catch (error) {
    }
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch =
      doc.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.document_type.toLowerCase().includes(searchTerm.toLowerCase()) ||
      doc.document_name.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesCategory = categoryFilter === 'all' || doc.document_category === categoryFilter;
    const matchesEmployee = employeeFilter === 'all' || doc.employee_id === employeeFilter;

    return matchesSearch && matchesCategory && matchesEmployee;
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
          <h3 className="text-lg font-semibold text-gray-900">Dossiers du Personnel & Contrats</h3>
          <p className="text-sm text-gray-600">
            {isEmployeeView ? 'Consulter vos documents personnels' : 'Gestion des documents des employés'}
          </p>
        </div>
        {!isEmployeeView && (
          <button
            onClick={() => setShowUploadModal(true)}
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

        <select
          value={employeeFilter}
          onChange={(e) => setEmployeeFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Tous les employés</option>
          {employees.map(emp => (
            <option key={emp.id} value={emp.id}>
              {emp.first_name} {emp.last_name} - {emp.employee_number}
            </option>
          ))}
        </select>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employé
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Catégorie
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Document
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Version
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Date d'expiration
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredDocuments.map((doc) => {
                const categoryInfo = getCategoryInfo(doc.document_category);
                const expiringSoon = isExpiringSoon(doc.expiry_date);
                const expired = isExpired(doc.expiry_date);

                return (
                  <tr key={doc.id} className={!doc.is_active ? 'bg-gray-50 opacity-60' : ''}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">{doc.employee_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-900">
                        {categoryInfo.icon} {categoryInfo.label}
                      </span>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm text-gray-900">{doc.document_type || doc.document_name}</div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <span className="text-sm text-gray-600">{doc.version}</span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {doc.expiry_date ? (
                        <div className="flex items-center gap-2">
                          {expired && <AlertCircle size={16} className="text-red-500" />}
                          {expiringSoon && !expired && <AlertCircle size={16} className="text-yellow-500" />}
                          <span className={`text-sm ${expired ? 'text-red-600 font-semibold' : expiringSoon ? 'text-yellow-600' : 'text-gray-600'}`}>
                            {new Date(doc.expiry_date).toLocaleDateString('fr-FR')}
                          </span>
                        </div>
                      ) : (
                        <span className="text-sm text-gray-400">-</span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {doc.is_active ? (
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">
                          Actif
                        </span>
                      ) : (
                        <span className="px-2 py-1 text-xs font-semibold rounded-full bg-gray-100 text-gray-800">
                          Archivé
                        </span>
                      )}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedDocument(doc);
                            setShowDetailsModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900"
                          title="Détails"
                        >
                          <Eye size={18} />
                        </button>
                        <a
                          href={doc.document_url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-green-600 hover:text-green-900"
                          title="Télécharger"
                        >
                          <Download size={18} />
                        </a>
                        {!isEmployeeView && doc.is_active && (
                          <button
                            onClick={() => handleArchive(doc.id)}
                            className="text-yellow-600 hover:text-yellow-900"
                            title="Archiver"
                          >
                            <Archive size={18} />
                          </button>
                        )}
                        {!isEmployeeView && (
                          <button
                            onClick={() => handleDelete(doc.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Supprimer"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredDocuments.length === 0 && (
            <div className="text-center py-12">
              <FileText className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucun document</h3>
              <p className="mt-1 text-sm text-gray-500">Commencez par ajouter un document.</p>
            </div>
          )}
        </div>
      </div>

      {showUploadModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h3 className="text-lg font-semibold text-white">Ajouter un document</h3>
              <button
                onClick={() => setShowUploadModal(false)}
                className="text-white hover:text-gray-200"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleUpload} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employé *
                </label>
                <select
                  required
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.employee_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Catégorie de document *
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
                  Type/Titre du document
                </label>
                <input
                  type="text"
                  value={formData.document_type}
                  onChange={(e) => setFormData({ ...formData, document_type: e.target.value })}
                  placeholder="Ex: Contrat CDI, CV 2024, CNI, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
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
                    Date d'expiration
                  </label>
                  <input
                    type="date"
                    value={formData.expiry_date}
                    onChange={(e) => setFormData({ ...formData, expiry_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Notes ou remarques sur ce document"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Fichier *
                </label>
                <input
                  type="file"
                  required
                  onChange={handleFileSelect}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                {formData.file && (
                  <p className="mt-2 text-sm text-gray-600">
                    Fichier sélectionné: {formData.file.name}
                  </p>
                )}
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setShowUploadModal(false)}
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
                  <span>{uploading ? 'Téléchargement...' : 'Télécharger'}</span>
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
                <label className="text-sm font-medium text-gray-500">Employé</label>
                <p className="text-gray-900">{selectedDocument.employee_name}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Catégorie</label>
                <p className="text-gray-900">
                  {getCategoryInfo(selectedDocument.document_category).icon}{' '}
                  {getCategoryInfo(selectedDocument.document_category).label}
                </p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Type/Titre</label>
                <p className="text-gray-900">{selectedDocument.document_type || '-'}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Nom du fichier</label>
                <p className="text-gray-900">{selectedDocument.document_name}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Version</label>
                  <p className="text-gray-900">{selectedDocument.version}</p>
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

              {selectedDocument.notes && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Notes</label>
                  <p className="text-gray-900">{selectedDocument.notes}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500">Téléchargé le</label>
                <p className="text-gray-900">
                  {new Date(selectedDocument.uploaded_at).toLocaleDateString('fr-FR')}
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
