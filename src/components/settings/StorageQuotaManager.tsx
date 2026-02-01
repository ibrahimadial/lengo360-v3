import React, { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { HardDrive, AlertCircle, CheckCircle, TrendingUp, File } from 'lucide-react';

interface StorageStats {
  total_files: number;
  total_size_bytes: number;
  storage_limit_bytes: number;
  usage_percentage: number;
  available_bytes: number;
}

export default function StorageQuotaManager() {
  const [stats, setStats] = useState<StorageStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string | null>(null);

  useEffect(() => {
    fetchStorageStats();

    // Subscribe to realtime updates
    const subscription = supabase
      .channel('storage_usage_changes')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'company_storage_usage',
          filter: `company_id=eq.${companyId}`
        },
        () => {
          fetchStorageStats();
        }
      )
      .subscribe();

    return () => {
      subscription.unsubscribe();
    };
  }, [companyId]);

  const fetchStorageStats = async () => {
    try {
      // Get current user's company
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      setCompanyId(profile.company_id);

      // Get storage stats
      const { data, error } = await supabase
        .rpc('get_company_storage_stats', { p_company_id: profile.company_id });

      if (error) throw error;

      if (data && data.length > 0) {
        setStats(data[0]);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const formatBytes = (bytes: number): string => {
    if (bytes === 0) return '0 B';
    const k = 1024;
    const sizes = ['B', 'KB', 'MB', 'GB', 'TB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
  };

  const getUsageColor = (percentage: number): string => {
    if (percentage >= 90) return 'bg-red-500';
    if (percentage >= 75) return 'bg-orange-500';
    if (percentage >= 50) return 'bg-yellow-500';
    return 'bg-green-500';
  };

  const getUsageTextColor = (percentage: number): string => {
    if (percentage >= 90) return 'text-red-600';
    if (percentage >= 75) return 'text-orange-600';
    if (percentage >= 50) return 'text-yellow-600';
    return 'text-green-600';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (!stats) {
    return (
      <div className="bg-gray-50 rounded-lg p-6 text-center">
        <HardDrive className="h-12 w-12 text-gray-400 mx-auto mb-2" />
        <p className="text-gray-600">Aucune donnée de stockage disponible</p>
      </div>
    );
  }

  const usagePercentage = Math.round(stats.usage_percentage);
  const isNearLimit = usagePercentage >= 75;
  const isAtLimit = usagePercentage >= 90;

  return (
    <div className="space-y-6">
      {/* Alert Messages */}
      {isAtLimit && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-red-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-red-900">Quota de stockage presque atteint</h4>
            <p className="text-sm text-red-700 mt-1">
              Vous avez utilisé {usagePercentage}% de votre espace de stockage. Veuillez supprimer
              des fichiers ou mettre à niveau votre plan.
            </p>
          </div>
        </div>
      )}

      {isNearLimit && !isAtLimit && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-4 flex items-start gap-3">
          <AlertCircle className="h-5 w-5 text-orange-600 flex-shrink-0 mt-0.5" />
          <div>
            <h4 className="font-semibold text-orange-900">Espace de stockage limité</h4>
            <p className="text-sm text-orange-700 mt-1">
              Vous avez utilisé {usagePercentage}% de votre espace. Pensez à libérer de l'espace
              ou à mettre à niveau votre plan.
            </p>
          </div>
        </div>
      )}

      {/* Storage Overview */}
      <div className="bg-white rounded-lg shadow p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h3 className="text-lg font-semibold text-gray-900 flex items-center gap-2">
              <HardDrive className="h-5 w-5 text-blue-600" />
              Espace de Stockage
            </h3>
            <p className="text-sm text-gray-600 mt-1">
              Géré par pCloud - Stockage cloud sécurisé
            </p>
          </div>
          <div className={`text-3xl font-bold ${getUsageTextColor(usagePercentage)}`}>
            {usagePercentage}%
          </div>
        </div>

        {/* Progress Bar */}
        <div className="mb-6">
          <div className="flex items-center justify-between text-sm text-gray-600 mb-2">
            <span>{formatBytes(stats.total_size_bytes)} utilisés</span>
            <span>{formatBytes(stats.storage_limit_bytes)} au total</span>
          </div>
          <div className="h-4 bg-gray-200 rounded-full overflow-hidden">
            <div
              className={`h-full ${getUsageColor(usagePercentage)} transition-all duration-500`}
              style={{ width: `${Math.min(usagePercentage, 100)}%` }}
            ></div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-blue-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-blue-600 mb-2">
              <File className="h-5 w-5" />
              <span className="text-sm font-medium">Fichiers Total</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{stats.total_files}</p>
          </div>

          <div className="bg-green-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-green-600 mb-2">
              <CheckCircle className="h-5 w-5" />
              <span className="text-sm font-medium">Espace Disponible</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatBytes(stats.available_bytes)}</p>
          </div>

          <div className="bg-purple-50 rounded-lg p-4">
            <div className="flex items-center gap-2 text-purple-600 mb-2">
              <TrendingUp className="h-5 w-5" />
              <span className="text-sm font-medium">Utilisation</span>
            </div>
            <p className="text-2xl font-bold text-gray-900">{formatBytes(stats.total_size_bytes)}</p>
          </div>
        </div>
      </div>

      {/* Storage Tips */}
      <div className="bg-blue-50 rounded-lg p-6">
        <h4 className="font-semibold text-blue-900 mb-3">Conseils pour optimiser votre stockage</h4>
        <ul className="text-sm text-blue-800 space-y-2">
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Supprimez régulièrement les fichiers inutiles ou obsolètes</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Compressez les images et documents volumineux avant l'upload</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Archivez les anciens projets pour libérer de l'espace</span>
          </li>
          <li className="flex items-start gap-2">
            <CheckCircle className="h-4 w-4 flex-shrink-0 mt-0.5" />
            <span>Mettez à niveau votre plan si vous avez besoin de plus d'espace</span>
          </li>
        </ul>
      </div>
    </div>
  );
}
