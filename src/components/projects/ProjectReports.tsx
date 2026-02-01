import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, DollarSign, Clock, CheckCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function ProjectReports() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState({
    totalProjects: 0,
    activeProjects: 0,
    completedProjects: 0,
    totalBudget: 0,
    totalSpent: 0,
    totalTasks: 0,
    completedTasks: 0,
    projectsByStatus: [] as any[],
    projectsByPriority: [] as any[],
    recentProjects: [] as any[]
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStats();
  }, []);

  const fetchStats = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [projectsRes, tasksRes] = await Promise.all([
        supabase
          .from('projects')
          .select('*')
          .eq('company_id', profile.company_id),
        supabase
          .from('tasks')
          .select('*')
          .eq('company_id', profile.company_id)
      ]);

      const projects = projectsRes.data || [];
      const tasks = tasksRes.data || [];

      const totalBudget = projects.reduce((sum, p) => sum + (p.budget || 0), 0);
      const totalSpent = projects.reduce((sum, p) => sum + (p.spent || 0), 0);

      const statusCounts = projects.reduce((acc: any, p) => {
        acc[p.status] = (acc[p.status] || 0) + 1;
        return acc;
      }, {});

      const priorityCounts = projects.reduce((acc: any, p) => {
        acc[p.priority] = (acc[p.priority] || 0) + 1;
        return acc;
      }, {});

      setStats({
        totalProjects: projects.length,
        activeProjects: projects.filter(p => p.status === 'in_progress').length,
        completedProjects: projects.filter(p => p.status === 'completed').length,
        totalBudget,
        totalSpent,
        totalTasks: tasks.length,
        completedTasks: tasks.filter(t => t.status === 'completed').length,
        projectsByStatus: Object.entries(statusCounts).map(([status, count]) => ({ status, count })),
        projectsByPriority: Object.entries(priorityCounts).map(([priority, count]) => ({ priority, count })),
        recentProjects: projects.slice(0, 5)
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const getStatusLabel = (status: string) => {
    const labels: any = {
      planning: 'Planification',
      in_progress: 'En cours',
      on_hold: 'En pause',
      completed: 'Terminé',
      cancelled: 'Annulé'
    };
    return labels[status] || status;
  };

  const getPriorityLabel = (priority: string) => {
    const labels: any = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      urgent: 'Urgente'
    };
    return labels[priority] || priority;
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
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Rapports de Projet</h2>
        <p className="text-gray-600 mt-1">Vue d'ensemble de vos projets et performances</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <BarChart3 className="text-blue-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Projets</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalProjects}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-green-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Projets Actifs</p>
            <p className="text-3xl font-bold text-gray-900">{stats.activeProjects}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-purple-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Projets Terminés</p>
            <p className="text-3xl font-bold text-gray-900">{stats.completedProjects}</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Clock className="text-orange-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Tâches Complétées</p>
            <p className="text-3xl font-bold text-gray-900">
              {stats.completedTasks}/{stats.totalTasks}
            </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Budget vs Dépenses</h3>
            <DollarSign className="text-green-600" size={20} />
          </div>
          <div className="space-y-3">
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Budget Total</span>
                <span className="font-medium text-gray-900">
                  {stats.totalBudget.toLocaleString('fr-FR')} {currency}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div className="bg-blue-600 h-2 rounded-full" style={{ width: '100%' }} />
              </div>
            </div>
            <div>
              <div className="flex justify-between text-sm mb-1">
                <span className="text-gray-600">Dépensé</span>
                <span className="font-medium text-gray-900">
                  {stats.totalSpent.toLocaleString('fr-FR')} {currency}
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-600 h-2 rounded-full"
                  style={{
                    width: `${stats.totalBudget > 0 ? (stats.totalSpent / stats.totalBudget) * 100 : 0}%`
                  }}
                />
              </div>
            </div>
            <div className="pt-3 border-t border-gray-200">
              <div className="flex justify-between">
                <span className="text-sm text-gray-600">Restant</span>
                <span className="font-semibold text-green-600">
                  {(stats.totalBudget - stats.totalSpent).toLocaleString('fr-FR')} {currency}
                </span>
              </div>
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Projets par Statut</h3>
          <div className="space-y-3">
            {stats.projectsByStatus.map((item: any) => {
              const percentage = stats.totalProjects > 0 ? (item.count / stats.totalProjects) * 100 : 0;
              return (
                <div key={item.status}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700">{getStatusLabel(item.status)}</span>
                    <span className="font-medium text-gray-900">{item.count}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Projets par Priorité</h3>
          <div className="space-y-3">
            {stats.projectsByPriority.map((item: any) => {
              const percentage = stats.totalProjects > 0 ? (item.count / stats.totalProjects) * 100 : 0;
              return (
                <div key={item.priority}>
                  <div className="flex justify-between text-sm mb-1">
                    <span className="text-gray-700">{getPriorityLabel(item.priority)}</span>
                    <span className="font-medium text-gray-900">{item.count}</span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-orange-600 h-2 rounded-full transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Projets Récents</h3>
          <div className="space-y-3">
            {stats.recentProjects.map((project: any) => (
              <div key={project.id} className="flex items-center gap-3 p-3 bg-gray-50 rounded-lg">
                <div
                  className="w-2 h-2 rounded-full"
                  style={{ backgroundColor: project.color }}
                />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-gray-900 truncate">{project.name}</p>
                  <p className="text-xs text-gray-500">{project.progress}% complété</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
