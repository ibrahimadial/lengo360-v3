import { useState, useEffect } from 'react';
import { CheckCircle, Circle, Clock, AlertCircle, Calendar, Tag, Paperclip, User, FolderOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Task {
  id: string;
  title: string;
  description: string;
  due_date: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'in_progress' | 'completed' | 'cancelled';
  assigned_to: string;
  assignee_name: string;
  tags: string[];
  checklist: any[];
  attachments: any[];
  completed_at: string | null;
  created_at: string;
  project_id: string | null;
  project_name?: string;
  created_by: string;
  creator_name?: string;
}

export default function AssignedTasksManager() {
  const { user } = useAuth();
  const [tasks, setTasks] = useState<Task[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState<'all' | 'todo' | 'in_progress' | 'completed'>('all');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'urgent'>('all');
  const [companyId, setCompanyId] = useState<string>('');

  useEffect(() => {
    if (user) {
      fetchCompanyId();
    }
  }, [user]);

  useEffect(() => {
    if (companyId) {
      fetchTasks();
    }
  }, [companyId, statusFilter, priorityFilter]);

  const fetchCompanyId = async () => {
    if (!user) return;

    const { data: profile } = await supabase
      .from('profiles')
      .select('company_id')
      .eq('id', user.id)
      .single();

    if (profile?.company_id) {
      setCompanyId(profile.company_id);
    }
  };

  const fetchTasks = async () => {
    if (!user || !companyId) return;

    try {
      setLoading(true);

      let query = supabase
        .from('tasks')
        .select(`
          *,
          projects(name)
        `)
        .eq('assigned_to', user.id)
        .eq('company_id', companyId)
        .order('due_date', { ascending: true });

      if (statusFilter !== 'all') {
        query = query.eq('status', statusFilter);
      }

      if (priorityFilter !== 'all') {
        query = query.eq('priority', priorityFilter);
      }

      const { data, error } = await query;

      if (error) throw error;

      const tasksWithProjectName = data?.map(task => ({
        ...task,
        project_name: task.projects?.name
      })) || [];

      setTasks(tasksWithProjectName);
    } catch (error) {
      console.error('Erreur chargement tâches:', error);
    } finally {
      setLoading(false);
    }
  };

  const toggleTaskStatus = async (task: Task) => {
    try {
      let newStatus: 'todo' | 'in_progress' | 'completed' | 'cancelled' = 'todo';

      if (task.status === 'todo') {
        newStatus = 'in_progress';
      } else if (task.status === 'in_progress') {
        newStatus = 'completed';
      } else if (task.status === 'completed') {
        newStatus = 'todo';
      }

      const updates: any = { status: newStatus };

      if (newStatus === 'completed') {
        updates.completed_at = new Date().toISOString();
      } else if (task.status === 'completed') {
        updates.completed_at = null;
      }

      const { error } = await supabase
        .from('tasks')
        .update(updates)
        .eq('id', task.id);

      if (error) throw error;
      fetchTasks();
    } catch (error) {
      console.error('Erreur mise à jour statut:', error);
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'urgent': return 'text-red-600 bg-red-50 border-red-200';
      case 'high': return 'text-orange-600 bg-orange-50 border-orange-200';
      case 'medium': return 'text-yellow-600 bg-yellow-50 border-yellow-200';
      case 'low': return 'text-green-600 bg-green-50 border-green-200';
      default: return 'text-gray-600 bg-gray-50 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'completed': return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'in_progress': return <Clock className="w-5 h-5 text-blue-600" />;
      case 'cancelled': return <Circle className="w-5 h-5 text-red-400" />;
      default: return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'completed': return 'Terminée';
      case 'in_progress': return 'En cours';
      case 'cancelled': return 'Annulée';
      default: return 'À faire';
    }
  };

  const isOverdue = (dueDate: string, status: string) => {
    if (status === 'completed' || status === 'cancelled') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    return due < today;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-end">
        <div className="text-sm text-gray-600">
          <span className="font-medium">{tasks.length}</span> tâche{tasks.length > 1 ? 's' : ''}
        </div>
      </div>

      <div className="flex gap-4 flex-wrap">
        <div className="flex gap-2">
          <span className="text-sm font-medium text-gray-700 self-center">Statut:</span>
          {(['all', 'todo', 'in_progress', 'completed'] as const).map((status) => (
            <button
              key={status}
              onClick={() => setStatusFilter(status)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                statusFilter === status
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {status === 'all' && 'Toutes'}
              {status === 'todo' && 'À faire'}
              {status === 'in_progress' && 'En cours'}
              {status === 'completed' && 'Terminées'}
            </button>
          ))}
        </div>

        <div className="flex gap-2">
          <span className="text-sm font-medium text-gray-700 self-center">Priorité:</span>
          {(['all', 'urgent', 'high', 'medium', 'low'] as const).map((priority) => (
            <button
              key={priority}
              onClick={() => setPriorityFilter(priority)}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                priorityFilter === priority
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              {priority === 'all' && 'Toutes'}
              {priority === 'urgent' && 'Urgente'}
              {priority === 'high' && 'Haute'}
              {priority === 'medium' && 'Moyenne'}
              {priority === 'low' && 'Basse'}
            </button>
          ))}
        </div>
      </div>

      {tasks.length === 0 ? (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <User className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <h3 className="text-lg font-medium text-gray-900 mb-2">Aucune tâche assignée</h3>
          <p className="text-gray-600">Vous n'avez aucune tâche assignée pour le moment</p>
        </div>
      ) : (
        <div className="space-y-3">
          {tasks.map((task) => (
            <div
              key={task.id}
              className={`bg-white border rounded-lg p-4 hover:shadow-md transition-shadow ${
                isOverdue(task.due_date, task.status) ? 'border-red-300 bg-red-50' : 'border-gray-200'
              }`}
            >
              <div className="flex items-start gap-3">
                <button
                  onClick={() => toggleTaskStatus(task)}
                  className="mt-1 hover:scale-110 transition-transform"
                >
                  {getStatusIcon(task.status)}
                </button>

                <div className="flex-1">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex-1">
                      <h4 className={`font-medium text-gray-900 ${task.status === 'completed' ? 'line-through text-gray-500' : ''}`}>
                        {task.title}
                      </h4>
                      {task.description && (
                        <p className="text-sm text-gray-600 mt-1">{task.description}</p>
                      )}

                      {task.project_name && (
                        <div className="flex items-center gap-1 text-sm text-blue-600 mt-2">
                          <FolderOpen className="w-4 h-4" />
                          <span>{task.project_name}</span>
                        </div>
                      )}
                    </div>

                    <div className={`text-xs px-2 py-1 rounded-full font-medium border ${getPriorityColor(task.priority)}`}>
                      {task.priority === 'low' && 'Basse'}
                      {task.priority === 'medium' && 'Moyenne'}
                      {task.priority === 'high' && 'Haute'}
                      {task.priority === 'urgent' && 'Urgente'}
                    </div>
                  </div>

                  <div className="flex items-center gap-3 mt-3 flex-wrap">
                    <span className={`text-xs px-2 py-1 rounded-full font-medium ${
                      task.status === 'completed' ? 'bg-green-100 text-green-700' :
                      task.status === 'in_progress' ? 'bg-blue-100 text-blue-700' :
                      task.status === 'cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-gray-100 text-gray-700'
                    }`}>
                      {getStatusLabel(task.status)}
                    </span>

                    {task.due_date && (
                      <div className={`flex items-center gap-1 text-xs ${
                        isOverdue(task.due_date, task.status) ? 'text-red-600 font-medium' : 'text-gray-600'
                      }`}>
                        {isOverdue(task.due_date, task.status) && <AlertCircle className="w-4 h-4" />}
                        <Calendar className="w-4 h-4" />
                        <span>
                          {new Date(task.due_date).toLocaleDateString('fr-FR', {
                            day: 'numeric',
                            month: 'short',
                            year: 'numeric'
                          })}
                        </span>
                      </div>
                    )}

                    {task.tags && task.tags.length > 0 && (
                      <div className="flex items-center gap-1">
                        <Tag className="w-3 h-3 text-gray-400" />
                        <span className="text-xs text-gray-600">
                          {task.tags.join(', ')}
                        </span>
                      </div>
                    )}

                    {task.attachments && task.attachments.length > 0 && (
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <Paperclip className="w-3 h-3" />
                        <span>{task.attachments.length}</span>
                      </div>
                    )}

                    {task.checklist && task.checklist.length > 0 && (
                      <div className="flex items-center gap-1 text-xs text-gray-600">
                        <CheckCircle className="w-3 h-3" />
                        <span>
                          {task.checklist.filter((item: any) => item.completed).length}/{task.checklist.length}
                        </span>
                      </div>
                    )}

                    {task.completed_at && (
                      <span className="text-xs text-green-600">
                        Terminée le {new Date(task.completed_at).toLocaleDateString('fr-FR')}
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
