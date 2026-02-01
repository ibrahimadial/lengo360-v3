import { useState, useEffect } from 'react';
import { Plus, CheckCircle2, Circle, Clock, AlertCircle, MoreVertical } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function TodoManager() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [projects, setProjects] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [newTaskTitle, setNewTaskTitle] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [openMenuId, setOpenMenuId] = useState<string | null>(null);

  useEffect(() => {
    fetchData();
  }, []);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (openMenuId) {
        const target = event.target as HTMLElement;
        if (!target.closest('.relative')) {
          setOpenMenuId(null);
        }
      }
    };

    document.addEventListener('click', handleClickOutside);
    return () => document.removeEventListener('click', handleClickOutside);
  }, [openMenuId]);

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

      const [tasksRes, projectsRes] = await Promise.all([
        supabase
          .from('tasks')
          .select('*, projects(name)')
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('projects')
          .select('id, name')
          .eq('company_id', profile.company_id)
          .order('name')
      ]);

      if (tasksRes.data) setTasks(tasksRes.data);
      if (projectsRes.data) setProjects(projectsRes.data);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const addTask = async () => {
    if (!newTaskTitle.trim()) return;

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { error } = await supabase
        .from('tasks')
        .insert([{
          company_id: profile.company_id,
          title: newTaskTitle,
          status: 'todo',
          priority: 'medium',
          created_by: user.id
        }]);

      if (error) throw error;

      setNewTaskTitle('');
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'ajout de la tâche');
    }
  };

  const changeTaskStatus = async (task: any, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('tasks')
        .update({
          status: newStatus,
          completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', task.id);

      if (error) throw error;
      setOpenMenuId(null);
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la mise à jour du statut');
    }
  };

  const toggleTask = async (task: any) => {
    try {
      const newStatus = task.status === 'completed' ? 'todo' : 'completed';
      const { error } = await supabase
        .from('tasks')
        .update({
          status: newStatus,
          completed_at: newStatus === 'completed' ? new Date().toISOString() : null,
          updated_at: new Date().toISOString()
        })
        .eq('id', task.id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la mise à jour de la tâche');
    }
  };

  const deleteTask = async (task: any) => {
    if (!confirm(`Supprimer la tâche "${task.title}" ?`)) return;

    try {
      const { error } = await supabase
        .from('tasks')
        .delete()
        .eq('id', task.id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression de la tâche');
    }
  };

  const getPriorityIcon = (priority: string) => {
    switch (priority) {
      case 'urgent': return <AlertCircle className="text-red-500" size={16} />;
      case 'high': return <AlertCircle className="text-orange-500" size={16} />;
      case 'medium': return <Clock className="text-blue-500" size={16} />;
      case 'low': return <Clock className="text-gray-500" size={16} />;
      default: return null;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'todo': return 'À faire';
      case 'in_progress': return 'En cours';
      case 'completed': return 'Terminé';
      default: return status;
    }
  };

  const TaskCard = ({ task, bgColor }: { task: any; bgColor: string }) => (
    <div className={`flex items-start gap-3 p-3 ${bgColor} rounded-lg group relative`}>
      <button
        onClick={() => toggleTask(task)}
        className={`mt-0.5 ${
          task.status === 'completed'
            ? 'text-green-500 hover:text-green-700'
            : task.status === 'in_progress'
            ? 'text-blue-400 hover:text-blue-600'
            : 'text-gray-400 hover:text-blue-600'
        }`}
      >
        {task.status === 'completed' ? <CheckCircle2 size={20} /> : <Circle size={20} />}
      </button>
      <div className="flex-1 min-w-0">
        <p className={`text-sm text-gray-900 ${task.status === 'completed' ? 'line-through' : ''}`}>
          {task.title}
        </p>
        {task.projects && (
          <p className="text-xs text-gray-500 mt-1">{task.projects.name}</p>
        )}
        {task.due_date && (
          <p className="text-xs text-gray-500 mt-1">
            {new Date(task.due_date).toLocaleDateString('fr-FR')}
          </p>
        )}
        {task.status === 'completed' && task.completed_at && (
          <p className="text-xs text-gray-500 mt-1">
            Terminé le {new Date(task.completed_at).toLocaleDateString('fr-FR')}
          </p>
        )}
      </div>
      {getPriorityIcon(task.priority)}

      <div className="relative">
        <button
          onClick={() => setOpenMenuId(openMenuId === task.id ? null : task.id)}
          className="text-gray-400 hover:text-gray-600"
        >
          <MoreVertical size={16} />
        </button>

        {openMenuId === task.id && (
          <div className="absolute right-0 mt-2 w-48 bg-white rounded-lg shadow-lg border border-gray-200 z-10">
            <div className="py-1">
              <div className="px-3 py-2 text-xs font-semibold text-gray-500 uppercase">
                Changer le statut
              </div>
              <button
                onClick={() => changeTaskStatus(task, 'todo')}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Circle size={16} className="text-gray-400" />
                À faire
              </button>
              <button
                onClick={() => changeTaskStatus(task, 'in_progress')}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <Clock size={16} className="text-blue-500" />
                En cours
              </button>
              <button
                onClick={() => changeTaskStatus(task, 'completed')}
                className="w-full text-left px-3 py-2 text-sm hover:bg-gray-50 flex items-center gap-2"
              >
                <CheckCircle2 size={16} className="text-green-500" />
                Terminé
              </button>
              <div className="border-t border-gray-200 mt-1"></div>
              <button
                onClick={() => {
                  setOpenMenuId(null);
                  deleteTask(task);
                }}
                className="w-full text-left px-3 py-2 text-sm hover:bg-red-50 text-red-600"
              >
                Supprimer
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );

  const filteredTasks = tasks.filter(task => {
    const matchesStatus = filterStatus === 'all' || task.status === filterStatus;
    const matchesPriority = filterPriority === 'all' || task.priority === filterPriority;
    return matchesStatus && matchesPriority;
  });

  const todoTasks = filteredTasks.filter(t => t.status === 'todo');
  const inProgressTasks = filteredTasks.filter(t => t.status === 'in_progress');
  const completedTasks = filteredTasks.filter(t => t.status === 'completed');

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
        <h2 className="text-2xl font-bold text-gray-900">TO DO LIST</h2>
        <p className="text-gray-600 mt-1">Gérez vos tâches et objectifs</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-3">
          <input
            type="text"
            value={newTaskTitle}
            onChange={(e) => setNewTaskTitle(e.target.value)}
            onKeyPress={(e) => e.key === 'Enter' && addTask()}
            placeholder="Ajouter une nouvelle tâche..."
            className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
          <button
            onClick={addTask}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
          >
            <Plus size={20} />
            Ajouter
          </button>
        </div>

        <div className="flex gap-3 mt-4">
          <select
            value={filterStatus}
            onChange={(e) => setFilterStatus(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Tous les statuts</option>
            <option value="todo">À faire</option>
            <option value="in_progress">En cours</option>
            <option value="completed">Terminé</option>
          </select>
          <select
            value={filterPriority}
            onChange={(e) => setFilterPriority(e.target.value)}
            className="px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          >
            <option value="all">Toutes les priorités</option>
            <option value="urgent">Urgente</option>
            <option value="high">Haute</option>
            <option value="medium">Moyenne</option>
            <option value="low">Basse</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">À faire</h3>
            <span className="px-2 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
              {todoTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {todoTasks.map(task => (
              <TaskCard key={task.id} task={task} bgColor="bg-gray-50" />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">En cours</h3>
            <span className="px-2 py-1 bg-blue-100 text-blue-700 text-sm rounded-full">
              {inProgressTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {inProgressTasks.map(task => (
              <TaskCard key={task.id} task={task} bgColor="bg-blue-50" />
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="font-semibold text-gray-900">Terminé</h3>
            <span className="px-2 py-1 bg-green-100 text-green-700 text-sm rounded-full">
              {completedTasks.length}
            </span>
          </div>
          <div className="space-y-3">
            {completedTasks.map(task => (
              <TaskCard key={task.id} task={task} bgColor="bg-green-50" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
