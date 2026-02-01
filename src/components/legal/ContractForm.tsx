import { useState, useEffect } from 'react';
import { File, Upload, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface ContractFormProps {
  contract?: any;
  onSave: () => void;
  onCancel: () => void;
}

export default function ContractForm({ contract, onSave, onCancel }: ContractFormProps) {
  const { currency } = useCompanyCurrency();
  const [lawFirms, setLawFirms] = useState<any[]>([]);
  const [consultants, setConsultants] = useState<any[]>([]);
  const [uploadingFile, setUploadingFile] = useState(false);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formData, setFormData] = useState({
    reference: '',
    title: '',
    contract_type: 'commercial',
    description: '',
    amount: '',
    currency: 'GNF',
    start_date: '',
    end_date: '',
    signing_date: '',
    status: 'draft',
    renewal_type: 'none',
    notice_period_days: '',
    law_firm_id: '',
    consultant_id: '',
    document_url: '',
    notes: ''
  });

  useEffect(() => {
    fetchData();
    if (contract) {
      setFormData({
        ...contract,
        amount: contract.amount?.toString() || '',
        notice_period_days: contract.notice_period_days?.toString() || ''
      });
    }
  }, [contract]);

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

      const [firmsResult, consultantsResult] = await Promise.all([
        supabase.from('law_firms').select('id, name').eq('company_id', profile.company_id).order('name'),
        supabase.from('legal_consultants').select('id, first_name, last_name').eq('company_id', profile.company_id).order('last_name')
      ]);

      setLawFirms(firmsResult.data || []);
      setConsultants(consultantsResult.data || []);
    } catch (error) {
    }
  };

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
    }
  };

  const uploadFile = async (file: File, companyId: string) => {
    const fileExt = file.name.split('.').pop();
    const fileName = `${companyId}/legal-contracts/${Date.now()}-${Math.random().toString(36).substring(7)}.${fileExt}`;

    const { error: uploadError } = await supabase.storage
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

    setUploadingFile(true);

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) throw new Error('Non authentifié');

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) throw new Error('Entreprise non trouvée');

      let documentUrl = formData.document_url;

      if (selectedFile) {
        documentUrl = await uploadFile(selectedFile, profile.company_id);
      }

      const contractData = {
        ...formData,
        document_url: documentUrl,
        amount: formData.amount ? parseFloat(formData.amount) : null,
        notice_period_days: formData.notice_period_days ? parseInt(formData.notice_period_days) : null,
        law_firm_id: formData.law_firm_id || null,
        consultant_id: formData.consultant_id || null,
        company_id: profile.company_id,
        created_by: user.id
      };

      if (contract) {
        const { error } = await supabase
          .from('contracts')
          .update(contractData)
          .eq('id', contract.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('contracts')
          .insert([contractData]);
        if (error) throw error;
      }

      setSelectedFile(null);
      await onSave();
    } catch (error: any) {
      alert(error.message);
    } finally {
      setUploadingFile(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-6">
      <div className="flex justify-between items-center mb-6">
        <h3 className="text-xl font-bold text-gray-900">
          {contract ? 'Modifier le contrat' : 'Nouveau contrat'}
        </h3>
        <button onClick={onCancel} className="p-2 hover:bg-gray-100 rounded-lg">
          <X size={20} />
        </button>
      </div>

      <form onSubmit={handleSubmit} className="space-y-6">
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Référence <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              required
              value={formData.reference}
              onChange={(e) => setFormData({ ...formData, reference: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Type de contrat <span className="text-red-500">*</span>
            </label>
            <select
              required
              value={formData.contract_type}
              onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="commercial">Commercial</option>
              <option value="employment">Emploi</option>
              <option value="service">Service</option>
              <option value="partnership">Partenariat</option>
              <option value="nda">NDA</option>
              <option value="lease">Bail</option>
              <option value="other">Autre</option>
            </select>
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
          />
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Description</label>
          <textarea
            value={formData.description}
            onChange={(e) => setFormData({ ...formData, description: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Montant</label>
            <input
              type="number"
              value={formData.amount}
              onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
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
              <option value="active">En cours</option>
              <option value="completed">Terminé</option>
              <option value="terminated">Résilié</option>
              <option value="archived">Archivé</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Date de début</label>
            <input
              type="date"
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
              value={formData.signing_date}
              onChange={(e) => setFormData({ ...formData, signing_date: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Type de renouvellement</label>
            <select
              value={formData.renewal_type}
              onChange={(e) => setFormData({ ...formData, renewal_type: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="none">Aucun</option>
              <option value="automatic">Automatique</option>
              <option value="manual">Manuel</option>
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Cabinet juridique</label>
            <select
              value={formData.law_firm_id}
              onChange={(e) => setFormData({ ...formData, law_firm_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Aucun</option>
              {lawFirms.map(firm => (
                <option key={firm.id} value={firm.id}>{firm.name}</option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">Consultant</label>
            <select
              value={formData.consultant_id}
              onChange={(e) => setFormData({ ...formData, consultant_id: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Aucun</option>
              {consultants.map(c => (
                <option key={c.id} value={c.id}>{c.first_name} {c.last_name}</option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-2">Document</label>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs text-gray-600 mb-1">URL du document</label>
              <input
                type="url"
                value={formData.document_url}
                onChange={(e) => {
                  setFormData({ ...formData, document_url: e.target.value });
                  if (e.target.value) setSelectedFile(null);
                }}
                placeholder="https://..."
                disabled={!!selectedFile}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 disabled:bg-gray-100 disabled:cursor-not-allowed"
              />
            </div>
            <div>
              <label className="block text-xs text-gray-600 mb-1">Uploader un fichier</label>
              <div className="relative">
                <input
                  type="file"
                  id="contract-file-upload"
                  onChange={handleFileSelect}
                  disabled={!!formData.document_url}
                  className="hidden"
                  accept=".pdf,.doc,.docx,.xls,.xlsx,.jpg,.jpeg,.png"
                />
                <label
                  htmlFor="contract-file-upload"
                  className={`flex items-center justify-center gap-2 w-full px-3 py-2 border-2 border-dashed rounded-lg cursor-pointer transition-colors ${
                    formData.document_url
                      ? 'border-gray-300 bg-gray-100 cursor-not-allowed'
                      : selectedFile
                      ? 'border-green-500 bg-green-50 text-green-700'
                      : 'border-gray-300 hover:border-blue-500 hover:bg-blue-50'
                  }`}
                >
                  <Upload size={18} />
                  <span className="text-sm truncate">
                    {selectedFile ? selectedFile.name : 'Choisir un fichier'}
                  </span>
                </label>
              </div>
            </div>
          </div>
          <p className="text-xs text-gray-500 mt-1">Fournissez une URL ou uploadez un fichier</p>
        </div>

        <div>
          <label className="block text-sm font-medium text-gray-700 mb-1">Notes</label>
          <textarea
            value={formData.notes}
            onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
            rows={3}
            className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>

        <div className="flex gap-4">
          <button
            type="submit"
            disabled={uploadingFile}
            className="flex-1 px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-medium disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
          >
            {uploadingFile ? (
              <>
                <div className="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                Upload en cours...
              </>
            ) : (
              contract ? 'Mettre à jour' : 'Créer le contrat'
            )}
          </button>
          <button
            type="button"
            onClick={() => {
              setSelectedFile(null);
              onCancel();
            }}
            className="px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
          >
            Annuler
          </button>
        </div>
      </form>
    </div>
  );
}
