import { useState, useEffect } from 'react';
import { Upload, FileText, Download, Trash2, Search, Filter, Folder, File, Image as ImageIcon, Eye, Share2, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import UploadDocumentModal from './UploadDocumentModal';

interface DocumentsSectionProps {
  team: any;
  departmentFilter?: string | null;
}

export default function DocumentsSection({ team, departmentFilter }: DocumentsSectionProps) {
  const [documents, setDocuments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedFolder, setSelectedFolder] = useState('all');
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [previewDocument, setPreviewDocument] = useState<any>(null);
  const [showShareModal, setShowShareModal] = useState(false);
  const [selectedDocForShare, setSelectedDocForShare] = useState<any>(null);
  const [employees, setEmployees] = useState<any[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [shareType, setShareType] = useState<'member' | 'department'>('member');
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [selectedDepartments, setSelectedDepartments] = useState<string[]>([]);
  const [signedUrl, setSignedUrl] = useState<string>('');
  const { user } = useAuth();

  const folders = ['general', 'contract', 'report', 'presentation'];

  useEffect(() => {
    fetchDocuments();
    fetchEmployees();
    fetchDepartments();
  }, [team, departmentFilter]);

  const fetchDocuments = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        setCompanyId(profileData.company_id);

        let query = supabase
          .from('workplace_documents')
          .select(`
            *,
            uploader:profiles!workplace_documents_uploaded_by_fkey(first_name, last_name, avatar_url),
            workplace_document_members(user_id)
          `)
          .eq('company_id', profileData.company_id);

        // Filtrer par département si spécifié
        if (departmentFilter) {
          query = query.eq('department_id', departmentFilter);
        }

        const { data } = await query.order('created_at', { ascending: false });

        // Map data to add full_name from first_name and last_name
        const mappedData = (data || []).map(doc => ({
          ...doc,
          uploader: doc.uploader ? {
            ...doc.uploader,
            full_name: `${doc.uploader.first_name || ''} ${doc.uploader.last_name || ''}`.trim() || 'Utilisateur'
          } : null
        }));

        setDocuments(mappedData);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const fetchEmployees = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data } = await supabase
          .from('profiles')
          .select('id, first_name, last_name, avatar_url')
          .eq('company_id', profileData.company_id)
          .order('first_name');

        // Map data to add full_name from first_name and last_name
        const mappedData = (data || []).map(emp => ({
          ...emp,
          full_name: `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || 'Utilisateur'
        }));

        setEmployees(mappedData);
      }
    } catch (error) {
    }
  };

  const fetchDepartments = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data } = await supabase
          .from('workplace_departments')
          .select('id, name')
          .eq('company_id', profileData.company_id)
          .eq('active', true)
          .order('name');

        setDepartments(data || []);
      }
    } catch (error) {
    }
  };

  const handleDelete = async (docId: string, fileUrl: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce document ?')) return;

    try {
      await supabase
        .from('workplace_documents')
        .delete()
        .eq('id', docId);

      fetchDocuments();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleShare = (doc: any) => {
    setSelectedDocForShare(doc);
    setShowShareModal(true);
  };

  const handleShareSubmit = async () => {
    if (!selectedDocForShare) return;

    try {
      if (shareType === 'member' && selectedMembers.length > 0) {
        const membersData = selectedMembers.map(memberId => ({
          document_id: selectedDocForShare.id,
          user_id: memberId
        }));

        await supabase
          .from('workplace_document_members')
          .insert(membersData);
      }

      if (shareType === 'department' && selectedDepartments.length > 0) {
        await supabase
          .from('workplace_documents')
          .update({
            visibility_type: 'team',
            visible_to_teams: selectedDepartments
          })
          .eq('id', selectedDocForShare.id);
      }

      alert('Document partagé avec succès!');
      setShowShareModal(false);
      setSelectedMembers([]);
      setSelectedDepartments([]);
      fetchDocuments();
    } catch (error: any) {
      alert('Erreur lors du partage: ' + error.message);
    }
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return bytes + ' B';
    if (bytes < 1024 * 1024) return (bytes / 1024).toFixed(1) + ' KB';
    return (bytes / (1024 * 1024)).toFixed(1) + ' MB';
  };

  const getFileIcon = (fileType: string) => {
    if (fileType?.startsWith('image/')) return <ImageIcon size={20} className="text-blue-600" />;
    return <FileText size={20} className="text-gray-600" />;
  };

  const filteredDocuments = documents.filter(doc => {
    const matchesSearch = doc.file_name.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesFolder = selectedFolder === 'all' || doc.document_type === selectedFolder;
    return matchesSearch && matchesFolder;
  });

  const getDocumentTypeBadge = (type: string) => {
    const badges = {
      general: { label: 'Général', color: 'bg-gray-100 text-gray-700' },
      contract: { label: 'Contrat', color: 'bg-blue-100 text-blue-700' },
      report: { label: 'Rapport', color: 'bg-green-100 text-green-700' },
      presentation: { label: 'Présentation', color: 'bg-purple-100 text-purple-700' }
    };
    return badges[type as keyof typeof badges] || badges.general;
  };

  const getVisibilityLabel = (doc: any) => {
    if (doc.visibility_type === 'public') return 'Public';
    if (doc.visibility_type === 'team') return `${doc.visible_to_teams?.length || 0} équipe(s)`;
    if (doc.visibility_type === 'specific_members') return `${doc.workplace_document_members?.length || 0} membre(s)`;
    return 'Public';
  };

  const handlePreviewDocument = async (doc: any) => {
    try {
      const filePath = doc.file_url.split('/company-assets/')[1];

      if (!filePath) {
        setPreviewDocument(doc);
        return;
      }

      const { data, error } = await supabase
        .storage
        .from('company-assets')
        .createSignedUrl(filePath, 3600);

      if (error) {
        setPreviewDocument(doc);
        return;
      }

      setSignedUrl(data.signedUrl);
      setPreviewDocument(doc);
    } catch (error) {
      setPreviewDocument(doc);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-full">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 relative">
              <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un document..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <select
              value={selectedFolder}
              onChange={(e) => setSelectedFolder(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="all">Tous les dossiers</option>
              {folders.map(folder => (
                <option key={folder} value={folder}>
                  {folder.charAt(0).toUpperCase() + folder.slice(1)}
                </option>
              ))}
            </select>

            <button
              onClick={() => setShowUploadModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Upload size={20} />
              <span>Télécharger</span>
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDocuments.map((doc) => (
            <div key={doc.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-4 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  {getFileIcon(doc.file_type)}
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-medium text-gray-900 truncate">{doc.file_name}</h3>

                  <div className="flex flex-wrap gap-2 mt-2">
                    <span className={`px-2 py-1 rounded text-xs font-medium ${getDocumentTypeBadge(doc.document_type).color}`}>
                      {getDocumentTypeBadge(doc.document_type).label}
                    </span>
                    <span className="px-2 py-1 rounded text-xs font-medium bg-gray-100 text-gray-600">
                      {getVisibilityLabel(doc)}
                    </span>
                  </div>

                  {doc.description && (
                    <p className="text-sm text-gray-600 mt-2 line-clamp-2">
                      {doc.description}
                    </p>
                  )}

                  <p className="text-sm text-gray-500 mt-2">
                    {formatFileSize(doc.file_size)}
                  </p>
                  <p className="text-xs text-gray-400 mt-1">
                    Par {doc.uploader?.full_name} • {new Date(doc.created_at).toLocaleDateString('fr-FR')}
                  </p>
                </div>
              </div>

              <div className="flex gap-2 mt-4">
                <button
                  onClick={() => handlePreviewDocument(doc)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-gray-50 text-gray-700 rounded-lg hover:bg-gray-100 text-sm"
                >
                  <Eye size={16} />
                  Voir
                </button>

                <button
                  onClick={() => handleShare(doc)}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 text-sm"
                >
                  <Share2 size={16} />
                  Partager
                </button>

                <a
                  href={doc.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm"
                >
                  <Download size={16} />
                </a>

                {doc.uploaded_by === user?.id && (
                  <button
                    onClick={() => handleDelete(doc.id, doc.file_url)}
                    className="px-3 py-2 bg-red-50 text-red-600 rounded-lg hover:bg-red-100"
                  >
                    <Trash2 size={16} />
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>

        {filteredDocuments.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <FileText size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucun document trouvé</p>
            <p className="text-sm text-gray-500">Téléchargez votre premier fichier pour commencer</p>
          </div>
        )}
      </div>

      {showUploadModal && (
        <UploadDocumentModal
          companyId={companyId}
          onClose={() => setShowUploadModal(false)}
          onUploadSuccess={() => {
            fetchDocuments();
          }}
        />
      )}

      {previewDocument && (
        <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <div>
                <h2 className="text-xl font-bold text-gray-900">{previewDocument.file_name}</h2>
                <p className="text-sm text-gray-600 mt-1">
                  {formatFileSize(previewDocument.file_size)} • Par {previewDocument.uploader?.full_name}
                </p>
              </div>
              <button
                onClick={() => {
                  setPreviewDocument(null);
                  setSignedUrl('');
                }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <div className="flex-1 overflow-auto p-6">
              {previewDocument.file_type?.startsWith('image/') ? (
                <img
                  src={signedUrl || previewDocument.file_url}
                  alt={previewDocument.file_name}
                  className="max-w-full h-auto mx-auto rounded-lg"
                />
              ) : previewDocument.file_type === 'application/pdf' ? (
                <iframe
                  src={signedUrl || previewDocument.file_url}
                  className="w-full h-full min-h-[600px] rounded-lg"
                  title={previewDocument.file_name}
                />
              ) : (
                <div className="text-center py-12">
                  <FileText size={64} className="mx-auto text-gray-400 mb-4" />
                  <p className="text-gray-600 mb-4">Aperçu non disponible pour ce type de fichier</p>
                  <a
                    href={signedUrl || previewDocument.file_url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                  >
                    <Download size={20} />
                    Télécharger le fichier
                  </a>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200 bg-gray-50">
              <div className="flex gap-3 justify-end">
                <a
                  href={signedUrl || previewDocument.file_url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  <Download size={16} />
                  Télécharger
                </a>
                <button
                  onClick={() => {
                    setPreviewDocument(null);
                    setSignedUrl('');
                  }}
                  className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showShareModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Partager le document</h2>
              <button
                onClick={() => {
                  setShowShareModal(false);
                  setSelectedMembers([]);
                  setSelectedDepartments([]);
                }}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6">
              <div className="mb-6">
                <p className="text-sm text-gray-600 mb-4">
                  Document: <span className="font-medium text-gray-900">{selectedDocForShare?.file_name}</span>
                </p>

                <div className="flex gap-4 mb-6">
                  <button
                    onClick={() => setShareType('member')}
                    className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
                      shareType === 'member'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    Partager avec des membres
                  </button>
                  <button
                    onClick={() => setShareType('department')}
                    className={`flex-1 py-3 px-4 rounded-lg border-2 transition-all ${
                      shareType === 'department'
                        ? 'border-blue-500 bg-blue-50 text-blue-700'
                        : 'border-gray-200 text-gray-600 hover:border-gray-300'
                    }`}
                  >
                    Partager avec un département
                  </button>
                </div>

                {shareType === 'member' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sélectionner les membres
                    </label>
                    <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                      {employees.map(emp => (
                        <label
                          key={emp.id}
                          className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(emp.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedMembers([...selectedMembers, emp.id]);
                              } else {
                                setSelectedMembers(selectedMembers.filter(id => id !== emp.id));
                              }
                            }}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <div className="flex items-center gap-3 flex-1">
                            {emp.avatar_url ? (
                              <img src={emp.avatar_url} alt="" className="w-8 h-8 rounded-full" />
                            ) : (
                              <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center text-gray-600 text-sm">
                                {emp.full_name?.charAt(0) || '?'}
                              </div>
                            )}
                            <span className="text-sm text-gray-900">{emp.full_name}</span>
                          </div>
                        </label>
                      ))}
                    </div>
                    {selectedMembers.length > 0 && (
                      <p className="text-sm text-gray-600 mt-2">
                        {selectedMembers.length} membre(s) sélectionné(s)
                      </p>
                    )}
                  </div>
                )}

                {shareType === 'department' && (
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Sélectionner les départements
                    </label>
                    <div className="max-h-64 overflow-y-auto border border-gray-200 rounded-lg">
                      {departments.map(dept => (
                        <label
                          key={dept.id}
                          className="flex items-center gap-3 p-3 hover:bg-gray-50 cursor-pointer border-b border-gray-100 last:border-b-0"
                        >
                          <input
                            type="checkbox"
                            checked={selectedDepartments.includes(dept.id)}
                            onChange={(e) => {
                              if (e.target.checked) {
                                setSelectedDepartments([...selectedDepartments, dept.id]);
                              } else {
                                setSelectedDepartments(selectedDepartments.filter(id => id !== dept.id));
                              }
                            }}
                            className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                          />
                          <span className="text-sm text-gray-900">{dept.name}</span>
                        </label>
                      ))}
                    </div>
                    {selectedDepartments.length > 0 && (
                      <p className="text-sm text-gray-600 mt-2">
                        {selectedDepartments.length} département(s) sélectionné(s)
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div className="flex gap-3 justify-end">
                <button
                  onClick={() => {
                    setShowShareModal(false);
                    setSelectedMembers([]);
                    setSelectedDepartments([]);
                  }}
                  className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleShareSubmit}
                  disabled={
                    (shareType === 'member' && selectedMembers.length === 0) ||
                    (shareType === 'department' && selectedDepartments.length === 0)
                  }
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  Partager
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
