import { useState, useEffect } from 'react';
import { TrendingUp, Users, FileText, MessageCircle, Calendar, Activity } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import StorageStats from './StorageStats';

interface WorkplaceStatsProps {
  team: any;
}

export default function WorkplaceStats({ team }: WorkplaceStatsProps) {
  const [stats, setStats] = useState({
    totalPosts: 0,
    totalComments: 0,
    totalDocuments: 0,
    totalEvents: 0,
    activeUsers: 0,
    recentActivity: [] as any[]
  });
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    if (team) {
      fetchStats();
    }
  }, [team]);

  const fetchStats = async () => {
    if (!team || !user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        return;
      }

      setCompanyId(profileData.company_id);

      const [
        postsCount,
        commentsCount,
        documentsCount,
        eventsCount,
        employeesCount
      ] = await Promise.all([
        supabase
          .from('workplace_posts')
          .select('*', { count: 'exact', head: true })
          .eq('channel_id', team.id)
          .eq('archived', false),
        supabase
          .from('workplace_comments')
          .select('*', { count: 'exact', head: true }),
        supabase
          .from('workplace_documents')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id),
        supabase
          .from('workplace_events')
          .select('*', { count: 'exact', head: true }),
        supabase
          .from('employees')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
      ]);

      setStats({
        totalPosts: postsCount.count || 0,
        totalComments: commentsCount.count || 0,
        totalDocuments: documentsCount.count || 0,
        totalEvents: eventsCount.count || 0,
        activeUsers: employeesCount.count || 0,
        recentActivity: []
      });
    } catch (error: any) {
    } finally {
      setLoading(false);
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
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
                <MessageCircle size={24} className="text-blue-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{stats.totalPosts}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Publications</h3>
            <p className="text-xs text-gray-500 mt-1">Nombre total de posts partagés</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
                <TrendingUp size={24} className="text-green-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{stats.totalComments}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Commentaires</h3>
            <p className="text-xs text-gray-500 mt-1">Interactions sur les publications</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
                <FileText size={24} className="text-purple-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{stats.totalDocuments}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Documents</h3>
            <p className="text-xs text-gray-500 mt-1">Fichiers partagés</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
                <Calendar size={24} className="text-orange-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{stats.totalEvents}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Événements</h3>
            <p className="text-xs text-gray-500 mt-1">Événements organisés</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-pink-100 rounded-lg flex items-center justify-center">
                <Users size={24} className="text-pink-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">{stats.activeUsers}</span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Utilisateurs actifs</h3>
            <p className="text-xs text-gray-500 mt-1">Membres de l'équipe</p>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="w-12 h-12 bg-teal-100 rounded-lg flex items-center justify-center">
                <Activity size={24} className="text-teal-600" />
              </div>
              <span className="text-3xl font-bold text-gray-900">
                {Math.round((stats.totalPosts + stats.totalComments) / Math.max(stats.activeUsers, 1))}
              </span>
            </div>
            <h3 className="text-sm font-semibold text-gray-600">Taux de participation</h3>
            <p className="text-xs text-gray-500 mt-1">Interactions par utilisateur</p>
          </div>
        </div>

        <div className="mb-12">
          {companyId ? (
            <StorageStats companyId={companyId} minimal={true} />
          ) : (
            <div className="bg-gray-800 rounded-lg border border-gray-700 p-4">
              <div className="flex items-center justify-between mb-3">
                <div className="flex items-center gap-2">
                  <div className="animate-spin rounded-full h-5 w-5 border-b-2 border-blue-400"></div>
                  <h3 className="font-semibold text-white">Espace de stockage</h3>
                </div>
                <span className="text-sm text-gray-300">Chargement...</span>
              </div>
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Résumé de l'activité</h3>

          <div className="grid grid-cols-2 gap-6">
            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Engagement</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Publications</span>
                  <span className="font-semibold text-gray-900">{stats.totalPosts}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Commentaires</span>
                  <span className="font-semibold text-gray-900">{stats.totalComments}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Taux d'interaction</span>
                  <span className="font-semibold text-green-600">
                    {stats.totalPosts > 0 ? ((stats.totalComments / stats.totalPosts) * 100).toFixed(1) : 0}%
                  </span>
                </div>
              </div>
            </div>

            <div>
              <h4 className="text-sm font-medium text-gray-700 mb-3">Contenu partagé</h4>
              <div className="space-y-2">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Documents</span>
                  <span className="font-semibold text-gray-900">{stats.totalDocuments}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Événements</span>
                  <span className="font-semibold text-gray-900">{stats.totalEvents}</span>
                </div>
                <div className="flex items-center justify-between text-sm">
                  <span className="text-gray-600">Utilisateurs actifs</span>
                  <span className="font-semibold text-blue-600">{stats.activeUsers}</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
