import { useState, useEffect } from 'react';
import { Download, File, FileText, Plus, Search, Trash2, Upload } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function DocumentsManager() {
  const [documents, setDocuments] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: '',
    contact_id: '',
    file_url: '',
    file_type: 'pdf',
    tags: ''
  });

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

      const [docsResult, contactsResult] = await Promise.all([
        supabase
          .from('crm_documents')
          .select('*, contact:crm_contacts(first_name, last_name)')
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('crm_contacts')
          .select('id, first_name, last_name')
          .eq('company_id', profile.company_id)
      ]);

      setDocuments(docsResult.data || []);
      setContacts(contactsResult.data || []);
    } catch (error) {
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      if (!formData.name) {
        setFormData({ ...formData, name: file.name });
      }
      const extension = file.name.split('.').pop()?.toLowerCase();
      if (extension === 'pdf') {
        setFormData({ ...formData, file_type: 'pdf', name: formData.name || file.name });
      } else if (['doc', 'docx'].includes(extension || '')) {
        setFormData({ ...formData, file_type: 'doc', name: formData.name || file.name });
      } else if (['xls', 'xlsx'].includes(extension || '')) {
        setFormData({ ...formData, file_type: 'xls', name: formData.name || file.name });
      } else if (['ppt', 'pptx'].includes(extension || '')) {
        setFormData({ ...formData, file_type: 'ppt', name: formData.name || file.name });
      } else if (['jpg', 'jpeg', 'png', 'gif'].includes(extension || '')) {
        setFormData({ ...formData, file_type: 'img', name: formData.name || file.name });
      }
    }
  };

  const uploadFile = async (file: File, companyId: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${companyId}/crm-documents/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError, data } = await supabase.storage
      .from('company-assets')
      .upload(fileName, file);

    if (uploadError) throw uploadError;

    const { data: { publicUrl } } = supabase.storage
      .from('company-assets')
      .getPublicUrl(fileName);

    return publicUrl;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedFile && !formData.file_url) {
      alert('Veuillez fournir une URL ou uploader un fichier');
      return;
    }

    setUploadingFile(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      let fileUrl = formData.file_url;

      if (selectedFile) {
        fileUrl = await uploadFile(selectedFile, profile.company_id);
      }

      const tags = formData.tags.split(',').map(t => t.trim()).filter(t => t);

      const { error } = await supabase.from('crm_documents').insert([{
        name: formData.name,
        description: formData.description,
        contact_id: formData.contact_id || null,
        file_url: fileUrl,
        file_type: formData.file_type,
        tags,
        company_id: profile.company_id,
        created_by: employee?.id || null
      }]);

      if (error) {
        throw error;
      }

      alert('Document ajouté avec succès!');
      setShowForm(false);
      setFormData({ name: '', description: '', contact_id: '', file_url: '', file_type: 'pdf', tags: '' });
      setSelectedFile(null);
      await fetchData();
    } catch (error: any) {
      alert('Erreur lors de l\'ajout du document: ' + (error.message || 'Erreur inconnue'));
    } finally {
      setUploadingFile(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Supprimer ce document ?')) return;
    try {
      await supabase.from('crm_documents').delete().eq('id', id);
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const filteredDocuments = documents.filter(doc =>
    doc.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    doc.description?.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getFileIcon = (type: string) => {
    return <FileText size={40} className="text-blue-600" />;
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion des Documents</h2>
          <p className="text-gray-600 mt-1">{filteredDocuments.length} documents</p>
        </div>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
        >
          <Plus size={20} />
          Nouveau Document
        </button>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un document..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
          />
        </div>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4">Nouveau Document</h3>
          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Nom *</label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Type</label>
                <select
                  value={formData.file_type}
                  onChange={(e) => setFormData({ ...formData, file_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
                >
                  <option value="pdf">PDF</option>
                  <option value="doc">Word</option>
                  <option value="xls">Excel</option>
                  <option value="ppt">PowerPoint</option>
                  <option value="img">Image</option>
                  <option value="other">Autre</option>
                </select>
              </div>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">Fichier *</label>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-gray-600 mb-1">URL du fichier</label>
                  <input
                    type="url"
                    value={formData.file_url}
                    onChange={(e) => {
                      setFormData({ ...formData, file_url: e.target.value });
                      if (e.target.value) setSelectedFile(null);
                    }}
                    placeholder="https://..."
                    disabled={!!selectedFile}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 disabled:bg-gray-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block text-xs text-gray-600 mb-1">Uploader un fichier</label>
                  <div className="relative">
                    <input
                      type="file"
                      id="file-upload"
                      onChange={handleFileSelect}
                      disabled={!!formData.file_url}
                      className="hidden"
                      accept=".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.jpg,.jpeg,.png,.gif"
                    />
                    <label
                      htmlFor="file-upload"
                      className={`flex items-center justify-center gap-2 w-full px-3 py-2 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                        formData.file_url
                          ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                          : selectedFile
                          ? 'border-green-500 bg-green-50 text-green-700'
                          : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                      }`}
                    >
                      <Upload size={18} />
                      <span className="text-sm">
                        {selectedFile ? selectedFile.name : 'Choisir un fichier'}
                      </span>
                    </label>
                  </div>
                </div>
              </div>
              <p className="text-xs text-gray-500 mt-1">Fournissez une URL ou uploadez un fichier</p>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Contact associé</label>
              <select
                value={formData.contact_id}
                onChange={(e) => setFormData({ ...formData, contact_id: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              >
                <option value="">Aucun</option>
                {contacts.map(c => (
                  <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={3}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">Tags (séparés par des virgules)</label>
              <input
                type="text"
                value={formData.tags}
                onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                placeholder="contrat, facture, proposition"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
              />
            </div>
            <div className="flex gap-4">
              <button
                type="submit"
                disabled={uploadingFile}
                className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2"
              >
                {uploadingFile ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                    Upload en cours...
                  </>
                ) : (
                  'Ajouter le document'
                )}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setSelectedFile(null);
                }}
                className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredDocuments.map((doc) => (
          <div key={doc.id} className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow">
            <div className="flex items-start gap-4 mb-4">
              {getFileIcon(doc.file_type)}
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{doc.name}</h3>
                <p className="text-sm text-gray-600">{doc.file_type.toUpperCase()}</p>
                {doc.contact && (
                  <p className="text-sm text-gray-600 mt-1">
                    {doc.contact.first_name} {doc.contact.last_name}
                  </p>
                )}
              </div>
            </div>

            {doc.description && (
              <p className="text-sm text-gray-600 mb-3 line-clamp-2">{doc.description}</p>
            )}

            {doc.tags && doc.tags.length > 0 && (
              <div className="flex flex-wrap gap-1 mb-4">
                {doc.tags.map((tag: string, idx: number) => (
                  <span key={idx} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                    {tag}
                  </span>
                ))}
              </div>
            )}

            <div className="flex gap-2 pt-4 border-t border-gray-200">
              <a
                href={doc.file_url}
                target="_blank"
                rel="noopener noreferrer"
                className="flex-1 px-3 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center justify-center gap-2 text-sm font-medium"
              >
                <Download size={16} />
                Ouvrir
              </a>
              <button
                onClick={() => handleDelete(doc.id)}
                className="px-3 py-2 bg-red-50 hover:bg-red-100 text-red-600 rounded-lg"
              >
                <Trash2 size={16} />
              </button>
            </div>
          </div>
        ))}
      </div>

      {filteredDocuments.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <FileText size={48} className="mx-auto text-gray-400 mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucun document trouvé</h3>
          <p className="text-gray-600">Ajoutez vos premiers documents</p>
        </div>
      )}
    </div>
  );
}
