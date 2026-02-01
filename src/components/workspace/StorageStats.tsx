import { useState, useEffect } from 'react';
import { HardDrive, X, FileText, Image as ImageIcon, File } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface StorageStatsProps {
  companyId: string;
  onClose?: () => void;
  minimal?: boolean;
}

interface FileTypeStats {
  images: number;
  documents: number;
  others: number;
}

export default function StorageStats({ companyId, onClose, minimal = false }: StorageStatsProps) {
  const [storageData, setStorageData] = useState<any>(null);
  const [fileTypeStats, setFileTypeStats] = useState<FileTypeStats>({
    images: 0,
    documents: 0,
    others: 0
  });
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (companyId) {
      fetchStorageData();
      fetchFileTypeStats();
    }
  }, [companyId]);

  const fetchStorageData = async () => {
    try {
      const { data, error } = await supabase
        .from('storage_usage')
        .select('*')
        .eq('company_id', companyId)
        .maybeSingle();

      if (error) {
      }

      setStorageData(data || {
        total_used_bytes: 0,
        total_limit_bytes: 10737418240,
        file_count: 0
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const fetchFileTypeStats = async () => {
    try {
      const { data: documents } = await supabase
        .from('workplace_documents')
        .select('file_type, file_size')
        .eq('company_id', companyId);

      if (documents) {
        const stats = documents.reduce((acc, doc) => {
          if (doc.file_type?.startsWith('image/')) {
            acc.images += doc.file_size;
          } else if (
            doc.file_type?.includes('pdf') ||
            doc.file_type?.includes('document') ||
            doc.file_type?.includes('text')
          ) {
            acc.documents += doc.file_size;
          } else {
            acc.others += doc.file_size;
          }
          return acc;
        }, { images: 0, documents: 0, others: 0 });

        setFileTypeStats(stats);
      }
    } catch (error) {
    }
  };

  const formatBytes = (bytes: number) => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round((bytes / Math.pow(k, i)) * 100) / 100 + ' ' + sizes[i];
  };

  const getUsagePercentage = () => {
    if (!storageData) return 0;
    return (storageData.total_used_bytes / storageData.total_limit_bytes) * 100;
  };

  const getUsageColor = () => {
    const percentage = getUsagePercentage();
    if (percentage >= 90) return 'bg-red-600';
    if (percentage >= 75) return 'bg-orange-600';
    return 'bg-blue-600';
  };

  const getFileTypePercentage = (typeBytes: number) => {
    if (!storageData || storageData.total_used_bytes === 0) return 0;
    return (typeBytes / storageData.total_used_bytes) * 100;
  };

  if (minimal) {
    if (loading) {
      return (
        <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-2">
              <HardDrive size={20} className="text-blue-400" />
              <h3 className="font-semibold text-white">Espace de stockage</h3>
            </div>
            <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-400"></div>
          </div>
          <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
            <div className="h-full bg-gray-600" style={{ width: '0%' }} />
          </div>
          <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
            <span>Chargement...</span>
            <span>-</span>
          </div>
        </div>
      );
    }

    return (
      <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <HardDrive size={20} className="text-blue-400" />
            <h3 className="font-semibold text-white">Espace de stockage</h3>
          </div>
          <span className="text-sm text-gray-300">
            {formatBytes(storageData?.total_used_bytes || 0)} / {formatBytes(storageData?.total_limit_bytes || 10737418240)}
          </span>
        </div>

        <div className="w-full bg-gray-700 rounded-full h-3 overflow-hidden">
          <div
            className={`h-full ${getUsageColor()} transition-all duration-300`}
            style={{ width: `${getUsagePercentage()}%` }}
          />
        </div>

        <div className="flex items-center justify-between mt-2 text-xs text-gray-400">
          <span>{storageData?.file_count || 0} fichier(s)</span>
          <span>{getUsagePercentage().toFixed(1)}% utilisé</span>
        </div>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center p-6">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full">
        <div className="border-b border-gray-200 px-6 py-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <HardDrive size={24} className="text-blue-600" />
              <h2 className="text-xl font-bold text-gray-900">Espace de stockage</h2>
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            )}
          </div>
        </div>

        <div className="p-6 space-y-6">
          <div>
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-medium text-gray-700">Utilisation totale</span>
              <span className="text-sm font-semibold text-gray-900">
                {formatBytes(storageData?.total_used_bytes || 0)} / {formatBytes(storageData?.total_limit_bytes || 10737418240)}
              </span>
            </div>

            <div className="w-full bg-gray-200 rounded-full h-4 overflow-hidden mb-2">
              <div
                className={`h-full ${getUsageColor()} transition-all duration-300`}
                style={{ width: `${getUsagePercentage()}%` }}
              />
            </div>

            <div className="flex items-center justify-between text-sm text-gray-600">
              <span>{storageData?.file_count || 0} fichier(s) total</span>
              <span className={`font-semibold ${getUsagePercentage() >= 90 ? 'text-red-600' : 'text-gray-900'}`}>
                {getUsagePercentage().toFixed(1)}% utilisé
              </span>
            </div>
          </div>

          {getUsagePercentage() >= 90 && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-4">
              <p className="text-sm text-red-800">
                <strong>Attention :</strong> Votre espace de stockage est presque plein.
                Veuillez supprimer des fichiers ou contacter l'administrateur.
              </p>
            </div>
          )}

          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Répartition par type de fichier</h3>

            <div className="space-y-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <ImageIcon size={20} className="text-blue-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">Images</span>
                    <span className="text-sm text-gray-600">{formatBytes(fileTypeStats.images)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-blue-600 transition-all duration-300"
                      style={{ width: `${getFileTypePercentage(fileTypeStats.images)}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 mt-1">
                    {getFileTypePercentage(fileTypeStats.images).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <FileText size={20} className="text-green-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">Documents</span>
                    <span className="text-sm text-gray-600">{formatBytes(fileTypeStats.documents)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-green-600 transition-all duration-300"
                      style={{ width: `${getFileTypePercentage(fileTypeStats.documents)}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 mt-1">
                    {getFileTypePercentage(fileTypeStats.documents).toFixed(1)}%
                  </span>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
                  <File size={20} className="text-gray-600" />
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-sm font-medium text-gray-700">Autres fichiers</span>
                    <span className="text-sm text-gray-600">{formatBytes(fileTypeStats.others)}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
                    <div
                      className="h-full bg-gray-600 transition-all duration-300"
                      style={{ width: `${getFileTypePercentage(fileTypeStats.others)}%` }}
                    />
                  </div>
                  <span className="text-xs text-gray-500 mt-1">
                    {getFileTypePercentage(fileTypeStats.others).toFixed(1)}%
                  </span>
                </div>
              </div>
            </div>
          </div>

          <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
            <p className="text-sm text-blue-800">
              <strong>Info :</strong> L'espace de stockage est partagé par toute l'entreprise.
              Chaque fichier téléchargé est automatiquement comptabilisé.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
