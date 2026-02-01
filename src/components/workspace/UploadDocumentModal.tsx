import { useState, useEffect } from 'react';
import { Eye, File, FileText, Upload, Users, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface UploadDocumentModalProps {
  onClose: () => void;
  onUploadSuccess: () => void;
  companyId: string;
}

export default function UploadDocumentModal({ onClose, onUploadSuccess, companyId }: UploadDocumentModalProps) {
  const [file, setFile] = useState<File | null>(null);
  const [documentType, setDocumentType] = useState<'contract' | 'report' | 'presentation' | 'general'>('general');
  const [visibilityType, setVisibilityType] = useState<'public' | 'team' | 'specific_members'>('public');
  const [description, setDescription] = useState('');
  const [teams, setTeams] = useState<any[]>([]);
  const [selectedTeams, setSelectedTeams] = useState<string[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [selectedMembers, setSelectedMembers] = useState<string[]>([]);
  const [departments, setDepartments] = useState<any[]>([]);
  const [selectedDepartment, setSelectedDepartment] = useState<string>('');
  const [uploading, setUploading] = useState(false);
  const { user } = useAuth();

  useEffect(() => {
    fetchTeamsAndEmployees();
  }, [companyId]);

  const fetchTeamsAndEmployees = async () => {
    try {
      const { data: teamsData } = await supabase
        .from('workplace_teams')
        .select('id, name')
        .eq('company_id', companyId);

      const { data: employeesData } = await supabase
        .from('employees')
        .select('id, first_name, last_name, email')
        .eq('company_id', companyId)
        .eq('status', 'active')
        .order('first_name', { ascending: true });

      const { data: departmentsData } = await supabase
        .from('workplace_departments')
        .select('id, name')
        .eq('company_id', companyId)
        .eq('active', true)
        .order('name', { ascending: true });

      setTeams(teamsData || []);
      setEmployees(employeesData || []);
      setDepartments(departmentsData || []);
    } catch (error) {
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
    }
  };

  const toggleTeam = (teamId: string) => {
    setSelectedTeams(prev =>
      prev.includes(teamId)
        ? prev.filter(id => id !== teamId)
        : [...prev, teamId]
    );
  };

  const toggleMember = (userId: string) => {
    setSelectedMembers(prev =>
      prev.includes(userId)
        ? prev.filter(id => id !== userId)
        : [...prev, userId]
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!file || !user) return;

    if (visibilityType === 'team' && selectedTeams.length === 0) {
      alert('Veuillez sélectionner au moins une équipe');
      return;
    }

    if (visibilityType === 'specific_members' && selectedMembers.length === 0) {
      alert('Veuillez sélectionner au moins un membre');
      return;
    }

    try {
      setUploading(true);

      const fileExt = file.name.split('.').pop();
      const fileName = `${Date.now()}-${Math.random()}.${fileExt}`;
      const filePath = `documents/${companyId}/${fileName}`;

      const { error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, file);

      if (uploadError) throw uploadError;

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      const { data: documentData, error: insertError } = await supabase
        .from('workplace_documents')
        .insert([{
          company_id: companyId,
          uploaded_by: user.id,
          file_name: file.name,
          file_url: publicUrl,
          file_type: file.type,
          file_size: file.size,
          description: description || null,
          document_type: documentType,
          visibility_type: visibilityType,
          visible_to_teams: visibilityType === 'team' ? selectedTeams : [],
          department_id: selectedDepartment || null
        }])
        .select()
        .single();

      if (insertError) throw insertError;

      if (visibilityType === 'specific_members' && selectedMembers.length > 0) {
        const memberAssignments = selectedMembers.map(userId => ({
          document_id: documentData.id,
          user_id: userId,
          can_edit: false
        }));

        const { error: assignError } = await supabase
          .from('workplace_document_members')
          .insert(memberAssignments);

        if (assignError) throw assignError;
      }

      const { data: storageData } = await supabase
        .from('storage_usage')
        .select('*')
        .eq('company_id', companyId)
        .maybeSingle();

      if (storageData) {
        await supabase
          .from('storage_usage')
          .update({
            total_used_bytes: storageData.total_used_bytes + file.size,
            file_count: storageData.file_count + 1,
            last_updated: new Date().toISOString()
          })
          .eq('company_id', companyId);
      } else {
        await supabase
          .from('storage_usage')
          .insert([{
            company_id: companyId,
            total_used_bytes: file.size,
            file_count: 1
          }]);
      }

      onUploadSuccess();
      onClose();
    } catch (error: any) {
      alert('Erreur lors du téléchargement: ' + error.message);
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4">
          <div className="flex items-center">
            <h2 className="text-xl font-bold text-gray-900 flex-1 pr-4">Télécharger un document</h2>
            <button
              onClick={onClose}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Fichier *
            </label>
            <div className="border-2 border-dashed border-gray-300 rounded-lg p-6 text-center hover:border-blue-400 transition-colors">
              <input
                type="file"
                onChange={handleFileChange}
                className="hidden"
                id="file-upload"
                required
              />
              <label
                htmlFor="file-upload"
                className="cursor-pointer flex flex-col items-center gap-2"
              >
                <Upload size={32} className="text-gray-400" />
                <span className="text-sm text-gray-600">
                  {file ? file.name : 'Cliquez pour sélectionner un fichier'}
                </span>
                {file && (
                  <span className="text-xs text-gray-500">
                    {(file.size / 1024 / 1024).toFixed(2)} MB
                  </span>
                )}
              </label>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Type de document *
            </label>
            <div className="grid grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setDocumentType('general')}
                className={`p-3 rounded-lg border-2 text-left transition-colors ${
                  documentType === 'general'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileText size={20} className="mb-1" />
                <div className="font-medium">Général</div>
              </button>
              <button
                type="button"
                onClick={() => setDocumentType('contract')}
                className={`p-3 rounded-lg border-2 text-left transition-colors ${
                  documentType === 'contract'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileText size={20} className="mb-1" />
                <div className="font-medium">Contrat</div>
              </button>
              <button
                type="button"
                onClick={() => setDocumentType('report')}
                className={`p-3 rounded-lg border-2 text-left transition-colors ${
                  documentType === 'report'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileText size={20} className="mb-1" />
                <div className="font-medium">Rapport</div>
              </button>
              <button
                type="button"
                onClick={() => setDocumentType('presentation')}
                className={`p-3 rounded-lg border-2 text-left transition-colors ${
                  documentType === 'presentation'
                    ? 'border-blue-500 bg-blue-50 text-blue-700'
                    : 'border-gray-200 hover:border-gray-300'
                }`}
              >
                <FileText size={20} className="mb-1" />
                <div className="font-medium">Présentation</div>
              </button>
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Description (optionnel)
            </label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              rows={3}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
              placeholder="Ajoutez une description pour ce document..."
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Département (optionnel)
            </label>
            <select
              value={selectedDepartment}
              onChange={(e) => setSelectedDepartment(e.target.value)}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-blue-500"
            >
              <option value="">Aucun département spécifique</option>
              {departments.map(dept => (
                <option key={dept.id} value={dept.id}>
                  {dept.name}
                </option>
              ))}
            </select>
            <p className="mt-1 text-xs text-gray-500">
              Associez ce document à un département pour le rendre visible dans le contenu partagé du département
            </p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <Eye size={16} className="inline mr-1" />
              Visibilité *
            </label>
            <div className="space-y-3">
              <label className="flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="visibility"
                  checked={visibilityType === 'public'}
                  onChange={() => setVisibilityType('public')}
                  className="mt-1"
                />
                <div>
                  <div className="font-medium text-gray-900">Public</div>
                  <div className="text-sm text-gray-600">Tous les membres de l'entreprise peuvent voir ce document</div>
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="visibility"
                  checked={visibilityType === 'team'}
                  onChange={() => setVisibilityType('team')}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Équipes spécifiques</div>
                  <div className="text-sm text-gray-600 mb-2">Sélectionnez les équipes qui peuvent voir ce document</div>

                  {visibilityType === 'team' && (
                    <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                      {teams.map(team => (
                        <label key={team.id} className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded">
                          <input
                            type="checkbox"
                            checked={selectedTeams.includes(team.id)}
                            onChange={() => toggleTeam(team.id)}
                          />
                          <span className="text-sm">{team.name}</span>
                        </label>
                      ))}
                      {teams.length === 0 && (
                        <p className="text-sm text-gray-500 italic">Aucune équipe disponible</p>
                      )}
                    </div>
                  )}
                </div>
              </label>

              <label className="flex items-start gap-3 p-3 border-2 rounded-lg cursor-pointer hover:bg-gray-50 transition-colors">
                <input
                  type="radio"
                  name="visibility"
                  checked={visibilityType === 'specific_members'}
                  onChange={() => setVisibilityType('specific_members')}
                  className="mt-1"
                />
                <div className="flex-1">
                  <div className="font-medium text-gray-900">Membres spécifiques</div>
                  <div className="text-sm text-gray-600 mb-2">Assignez ce document à des membres précis</div>

                  {visibilityType === 'specific_members' && (
                    <div className="mt-3 space-y-2 max-h-40 overflow-y-auto">
                      {employees.map(employee => (
                        <label key={employee.id} className="flex items-center gap-2 p-2 hover:bg-gray-100 rounded">
                          <input
                            type="checkbox"
                            checked={selectedMembers.includes(employee.id)}
                            onChange={() => toggleMember(employee.id)}
                          />
                          <span className="text-sm">
                            {employee.first_name} {employee.last_name}
                          </span>
                        </label>
                      ))}
                      {employees.length === 0 && (
                        <p className="text-sm text-gray-500 italic">Aucun employé disponible</p>
                      )}
                    </div>
                  )}
                </div>
              </label>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-6 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={uploading || !file}
              className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              <Upload size={18} />
              {uploading ? 'Téléchargement...' : 'Télécharger'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
