import { useState, useEffect } from 'react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import {
  CheckCircle2,
  Clock,
  Calendar,
  TrendingUp,
  Users,
  FileText,
  Briefcase,
  MessageSquare,
  AlertCircle,
  Award,
  Target,
  BarChart3,
  ClipboardList,
  Send
} from 'lucide-react';

interface DashboardStats {
  myTasks: {
    total: number;
    completed: number;
    pending: number;
    overdue: number;
  };
  myProjects: {
    active: number;
    completed: number;
  };
  leaveRequests: {
    pending: number;
    approved: number;
    remaining: number;
  };
  timeTracking: {
    todayHours: number;
    weekHours: number;
    monthHours: number;
  };
  recentActivities: any[];
}

export default function EmployeeDashboard() {
  const { user } = useAuth();
  const [stats, setStats] = useState<DashboardStats | null>(null);
  const [loading, setLoading] = useState(true);
  const [profile, setProfile] = useState<any>(null);
  const [employee, setEmployee] = useState<any>(null);
  const [permissions, setPermissions] = useState<string[]>([]);

  useEffect(() => {
    fetchDashboardData();
  }, [user]);

  const fetchDashboardData = async () => {
    if (!user) return;

    try {
      setLoading(true);

      const { data: profileData } = await supabase
        .from('profiles')
        .select('*, roles(name, permissions(module_name, can_read, can_write))')
        .eq('id', user.id)
        .single();

      setProfile(profileData);

      const { data: employeeData } = await supabase
        .from('employees')
        .select('*')
        .eq('user_id', user.id)
        .single();

      setEmployee(employeeData);

      const permissionsList: string[] = [];
      if (profileData?.roles?.permissions) {
        profileData.roles.permissions.forEach((p: any) => {
          if (p.can_read) {
            permissionsList.push(p.module_name);
          }
        });
      }
      setPermissions(permissionsList);

      const now = new Date();
      const startOfDay = new Date(now.setHours(0, 0, 0, 0));
      const startOfWeek = new Date(now.setDate(now.getDate() - now.getDay()));
      const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);

      const [
        myTasksData,
        myProjectsData,
        leaveRequestsData,
        timeTrackingData,
        activitiesData
      ] = await Promise.all([
        supabase
          .from('tasks')
          .select('*', { count: 'exact' })
          .eq('assigned_to', employeeData?.id || user.id)
          .eq('company_id', profileData?.company_id),

        supabase
          .from('projects')
          .select('*', { count: 'exact' })
          .contains('team_members', [employeeData?.id || user.id])
          .eq('company_id', profileData?.company_id),

        supabase
          .from('leave_requests')
          .select('*', { count: 'exact' })
          .eq('employee_id', employeeData?.id)
          .eq('company_id', profileData?.company_id),

        supabase
          .from('time_entries')
          .select('hours_worked')
          .eq('employee_id', employeeData?.id)
          .eq('company_id', profileData?.company_id),

        supabase
          .from('tasks')
          .select('*, projects(name)')
          .eq('assigned_to', employeeData?.id || user.id)
          .eq('company_id', profileData?.company_id)
          .order('updated_at', { ascending: false })
          .limit(5)
      ]);

      const completedTasks = myTasksData.data?.filter(t => t.status === 'completed').length || 0;
      const overdueTasks = myTasksData.data?.filter(t => {
        if (t.status === 'completed') return false;
        return t.due_date && new Date(t.due_date) < new Date();
      }).length || 0;

      const todayHours = timeTrackingData.data
        ?.filter(t => new Date(t.date) >= startOfDay)
        .reduce((sum, t) => sum + (t.hours_worked || 0), 0) || 0;

      const weekHours = timeTrackingData.data
        ?.filter(t => new Date(t.date) >= startOfWeek)
        .reduce((sum, t) => sum + (t.hours_worked || 0), 0) || 0;

      const monthHours = timeTrackingData.data
        ?.filter(t => new Date(t.date) >= startOfMonth)
        .reduce((sum, t) => sum + (t.hours_worked || 0), 0) || 0;

      setStats({
        myTasks: {
          total: myTasksData.count || 0,
          completed: completedTasks,
          pending: (myTasksData.count || 0) - completedTasks,
          overdue: overdueTasks
        },
        myProjects: {
          active: myProjectsData.data?.filter(p => p.status === 'active').length || 0,
          completed: myProjectsData.data?.filter(p => p.status === 'completed').length || 0
        },
        leaveRequests: {
          pending: leaveRequestsData.data?.filter(l => l.status === 'pending').length || 0,
          approved: leaveRequestsData.data?.filter(l => l.status === 'approved').length || 0,
          remaining: employeeData?.leave_balance || 0
        },
        timeTracking: {
          todayHours,
          weekHours,
          monthHours
        },
        recentActivities: activitiesData.data || []
      });
    } catch (error) {
      console.error('Error fetching dashboard data:', error);
    } finally {
      setLoading(false);
    }
  };

  const quickActions = [
    {
      name: 'Notes & Actions',
      icon: ClipboardList,
      path: '/dashboard',
      color: 'blue',
      available: permissions.includes('projects')
    },
    {
      name: 'Workspace',
      icon: MessageSquare,
      path: '/workspace',
      color: 'purple',
      available: true
    },
    {
      name: 'Mes Congés',
      icon: Calendar,
      path: '/dashboard',
      color: 'green',
      available: permissions.includes('hr')
    },
    {
      name: 'Mes Temps',
      icon: Clock,
      path: '/dashboard',
      color: 'orange',
      available: permissions.includes('hr')
    },
    {
      name: 'Documents',
      icon: FileText,
      path: '/dashboard',
      color: 'red',
      available: permissions.includes('resources')
    },
    {
      name: 'Mon Profil',
      icon: Users,
      path: '/profile',
      color: 'indigo',
      available: true
    }
  ].filter(action => action.available);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-gray-900">
            Bonjour, {profile?.first_name && profile?.last_name
              ? `${profile.first_name} ${profile.last_name}`
              : profile?.first_name || employee?.first_name || 'Employé'} !
          </h1>
          <p className="text-gray-600 mt-2">
            {employee?.position || 'Employé'} • {new Date().toLocaleDateString('fr-FR', {
              weekday: 'long',
              year: 'numeric',
              month: 'long',
              day: 'numeric'
            })}
          </p>
        </div>

        {stats?.myTasks.overdue > 0 && (
          <div className="mb-6 bg-red-50 border border-red-200 rounded-lg p-4 flex items-start gap-3">
            <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
            <div>
              <h3 className="font-semibold text-red-900">Attention: Tâches en retard</h3>
              <p className="text-red-700 text-sm mt-1">
                Vous avez {stats.myTasks.overdue} tâche{stats.myTasks.overdue > 1 ? 's' : ''} en retard.
                Veuillez les traiter rapidement.
              </p>
            </div>
          </div>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-blue-100 rounded-lg">
                <ClipboardList className="text-blue-600" size={24} />
              </div>
              {stats && stats.myTasks.overdue > 0 && (
                <span className="px-2 py-1 bg-red-100 text-red-700 text-xs font-medium rounded-full">
                  {stats.myTasks.overdue} en retard
                </span>
              )}
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats?.myTasks.total || 0}</h3>
            <p className="text-gray-600 text-sm mt-1">Notes & Actions</p>
            <div className="mt-4 flex gap-4 text-xs">
              <span className="text-green-600 font-medium">
                ✓ {stats?.myTasks.completed || 0} complétées
              </span>
              <span className="text-orange-600 font-medium">
                ⏱ {stats?.myTasks.pending || 0} en cours
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-purple-100 rounded-lg">
                <Briefcase className="text-purple-600" size={24} />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats?.myProjects.active || 0}</h3>
            <p className="text-gray-600 text-sm mt-1">Projets Actifs</p>
            <div className="mt-4 text-xs">
              <span className="text-gray-500">
                {stats?.myProjects.completed || 0} projet{(stats?.myProjects.completed || 0) > 1 ? 's' : ''} terminé{(stats?.myProjects.completed || 0) > 1 ? 's' : ''}
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-green-100 rounded-lg">
                <Calendar className="text-green-600" size={24} />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">{stats?.leaveRequests.remaining || 0}</h3>
            <p className="text-gray-600 text-sm mt-1">Jours de Congés</p>
            <div className="mt-4 flex gap-4 text-xs">
              <span className="text-orange-600 font-medium">
                ⏳ {stats?.leaveRequests.pending || 0} en attente
              </span>
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-4">
              <div className="p-3 bg-orange-100 rounded-lg">
                <Clock className="text-orange-600" size={24} />
              </div>
            </div>
            <h3 className="text-2xl font-bold text-gray-900">
              {stats?.timeTracking.todayHours.toFixed(1) || '0.0'}h
            </h3>
            <p className="text-gray-600 text-sm mt-1">Aujourd'hui</p>
            <div className="mt-4 text-xs text-gray-500">
              Semaine: {stats?.timeTracking.weekHours.toFixed(1) || '0.0'}h •
              Mois: {stats?.timeTracking.monthHours.toFixed(1) || '0.0'}h
            </div>
          </div>
        </div>

        <div className="mb-8">
          <h2 className="text-xl font-bold text-gray-900 mb-4">Accès Rapides</h2>
          <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-4">
            {quickActions.map((action) => (
              <button
                key={action.name}
                onClick={() => window.location.href = action.path}
                className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow group"
              >
                <div className={`p-3 bg-${action.color}-100 rounded-lg mb-3 mx-auto w-fit group-hover:scale-110 transition-transform`}>
                  <action.icon className={`text-${action.color}-600`} size={24} />
                </div>
                <p className="text-sm font-medium text-gray-900 text-center">{action.name}</p>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <div className="flex items-center justify-between mb-6">
              <h2 className="text-lg font-bold text-gray-900">Notes & Actions récentes</h2>
              {permissions.includes('projects') && (
                <button
                  onClick={() => navigate('/app/projects')}
                  className="text-blue-600 hover:text-blue-700 text-sm font-medium"
                >
                  Voir tout →
                </button>
              )}
            </div>

            {stats?.recentActivities && stats.recentActivities.length > 0 ? (
              <div className="space-y-3">
                {stats.recentActivities.map((task) => (
                  <div key={task.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                    <div className={`p-2 rounded ${
                      task.status === 'completed' ? 'bg-green-100' :
                      task.priority === 'high' ? 'bg-red-100' : 'bg-blue-100'
                    }`}>
                      {task.status === 'completed' ? (
                        <CheckCircle2 className="text-green-600" size={16} />
                      ) : (
                        <Target className={
                          task.priority === 'high' ? 'text-red-600' : 'text-blue-600'
                        } size={16} />
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="font-medium text-gray-900 text-sm">{task.title}</p>
                      <div className="flex items-center gap-2 mt-1">
                        {task.projects && (
                          <span className="text-xs text-gray-500">
                            {task.projects.name}
                          </span>
                        )}
                        {task.due_date && (
                          <span className={`text-xs ${
                            new Date(task.due_date) < new Date() && task.status !== 'completed'
                              ? 'text-red-600 font-medium'
                              : 'text-gray-500'
                          }`}>
                            • Échéance: {new Date(task.due_date).toLocaleDateString('fr-FR')}
                          </span>
                        )}
                      </div>
                    </div>
                    <span className={`px-2 py-1 text-xs font-medium rounded-full ${
                      task.status === 'completed' ? 'bg-green-100 text-green-700' :
                      task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {task.status === 'completed' ? 'Terminée' :
                       task.status === 'in_progress' ? 'En cours' : 'À faire'}
                    </span>
                  </div>
                ))}
              </div>
            ) : (
              <div className="text-center py-12 text-gray-500">
                <Target size={48} className="mx-auto mb-4 text-gray-300" />
                <p>Aucune tâche récente</p>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
            <h2 className="text-lg font-bold text-gray-900 mb-6">Indicateurs de Performance</h2>

            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Taux de Complétion</span>
                  <span className="text-sm font-bold text-gray-900">
                    {stats?.myTasks.total ?
                      Math.round((stats.myTasks.completed / stats.myTasks.total) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${stats?.myTasks.total ?
                        (stats.myTasks.completed / stats.myTasks.total) * 100 : 0}%`
                    }}
                  ></div>
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-sm font-medium text-gray-700">Heures Cette Semaine</span>
                  <span className="text-sm font-bold text-gray-900">
                    {stats?.timeTracking.weekHours.toFixed(1) || '0.0'}h / 40h
                  </span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 h-2 rounded-full transition-all"
                    style={{
                      width: `${Math.min(((stats?.timeTracking.weekHours || 0) / 40) * 100, 100)}%`
                    }}
                  ></div>
                </div>
              </div>

              <div className="pt-4 border-t border-gray-200">
                <div className="grid grid-cols-2 gap-4">
                  <div className="text-center p-4 bg-blue-50 rounded-lg">
                    <div className="text-2xl font-bold text-blue-600">
                      {stats?.myProjects.active || 0}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Projets Actifs</div>
                  </div>
                  <div className="text-center p-4 bg-green-50 rounded-lg">
                    <div className="text-2xl font-bold text-green-600">
                      {stats?.myTasks.completed || 0}
                    </div>
                    <div className="text-xs text-gray-600 mt-1">Tâches Complétées</div>
                  </div>
                </div>
              </div>

              {employee?.skills && employee.skills.length > 0 && (
                <div className="pt-4 border-t border-gray-200">
                  <h3 className="text-sm font-medium text-gray-700 mb-3 flex items-center gap-2">
                    <Award size={16} />
                    Mes Compétences
                  </h3>
                  <div className="flex flex-wrap gap-2">
                    {employee.skills.slice(0, 6).map((skill: string, index: number) => (
                      <span
                        key={index}
                        className="px-3 py-1 bg-purple-100 text-purple-700 text-xs font-medium rounded-full"
                      >
                        {skill}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>

        {permissions.includes('dashboard') && (
          <div className="mt-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
            <div className="flex items-start gap-3">
              <BarChart3 className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
              <div className="flex-1">
                <h3 className="font-semibold text-blue-900">Accès au Tableau de Bord Complet</h3>
                <p className="text-blue-700 text-sm mt-1">
                  Vous avez accès au tableau de bord complet de l'entreprise avec toutes les statistiques.
                </p>
                <button
                  onClick={() => navigate('/app/dashboard')}
                  className="mt-3 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors text-sm font-medium flex items-center gap-2"
                >
                  <Send size={16} />
                  Accéder au Dashboard Entreprise
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
