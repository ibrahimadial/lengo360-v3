import { useState, useEffect } from 'react';
import { Plus, CheckCircle, Circle, Clock, AlertCircle, X, User, Target, Tag, Calendar, Filter, Search, Edit2, Trash2 } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function TasksManager() {
  const [tasks, setTasks] = useState<any[]>([]);
  const [contacts, setContacts] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [editingTask, setEditingTask] = useState<any>(null);
  const [viewMode, setViewMode] = useState<'kanban' | 'list'>('kanban');
  const [filterPriority, setFilterPriority] = useState<string>('all');
  const [filterAssigned, setFilterAssigned] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    contact_id: '',
    opportunity_id: '',
    assigned_to: '',
    priority: 'medium',
    due_date: '',
    tags: [] as string[]
  });

  useEffect(() => {
    fetchData();
  }, []);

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

      const [tasksResult, contactsResult, opportunitiesResult, usersResult] = await Promise.all([
        supabase
          .from('crm_tasks')
          .select(`
            *,
            contact:crm_contacts(first_name, last_name, organization),
            opportunity:crm_opportunities(name, value),
            assigned_user:profiles!crm_tasks_assigned_to_fkey(full_name),
            creator:profiles!crm_tasks_created_by_fkey(full_name)
          `)
          .eq('company_id', profile.company_id)
          .order('due_date', { ascending: true }),
        supabase
          .from('crm_contacts')
          .select('id, first_name, last_name, organization')
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform'),
        supabase
          .from('crm_opportunities')
          .select('id, name, value, status')
          .eq('company_id', profile.company_id)
          .order('name'),
        supabase
          .from('profiles')
          .select('id, full_name, company_id')
          .eq('company_id', profile.company_id)
          .order('full_name')
      ]);

      setTasks(tasksResult.data || []);
      setContacts(contactsResult.data || []);
      setOpportunities(opportunitiesResult.data || []);
      setEmployees(usersResult.data || []);

      console.log('Opportunités:', opportunitiesResult.data);
      console.log('Employés:', usersResult.data);
    } catch (error) {
      console.error('Erreur chargement données:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const taskData = {
        ...formData,
        company_id: profile.company_id,
        created_by: user.id,
        contact_id: formData.contact_id || null,
        opportunity_id: formData.opportunity_id || null,
        assigned_to: formData.assigned_to || null,
        status: editingTask ? editingTask.status : 'todo'
      };

      if (editingTask) {
        await supabase
          .from('crm_tasks')
          .update(taskData)
          .eq('id', editingTask.id);
      } else {
        await supabase.from('crm_tasks').insert([taskData]);
      }

      setShowForm(false);
      setEditingTask(null);
      setFormData({
        title: '',
        description: '',
        contact_id: '',
        opportunity_id: '',
        assigned_to: '',
        priority: 'medium',
        due_date: '',
        tags: []
      });
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const handleEdit = (task: any) => {
    setEditingTask(task);
    setFormData({
      title: task.title,
      description: task.description || '',
      contact_id: task.contact_id || '',
      opportunity_id: task.opportunity_id || '',
      assigned_to: task.assigned_to || '',
      priority: task.priority,
      due_date: task.due_date ? task.due_date.split('T')[0] : '',
      tags: task.tags || []
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Voulez-vous vraiment supprimer cette tâche ?')) return;

    try {
      await supabase.from('crm_tasks').delete().eq('id', id);
      await fetchData();
    } catch (error: any) {
      alert(error.message);
    }
  };

  const updateTaskStatus = async (id: string, status: string) => {
    try {
      const update: any = { status };
      if (status === 'completed') {
        update.completed_at = new Date().toISOString();
      }

      await supabase.from('crm_tasks').update(update).eq('id', id);
      await fetchData();
    } catch (error) {
    }
  };

  const getPriorityColor = (priority: string) => {
    const colors: any = {
      low: 'text-gray-500',
      medium: 'text-blue-500',
      high: 'text-orange-500',
      urgent: 'text-red-500'
    };
    return colors[priority] || colors.medium;
  };

  const getPriorityBg = (priority: string) => {
    const colors: any = {
      low: 'bg-gray-100 text-gray-700',
      medium: 'bg-blue-100 text-blue-700',
      high: 'bg-orange-100 text-orange-700',
      urgent: 'bg-red-100 text-red-700'
    };
    return colors[priority] || colors.medium;
  };

  const getPriorityLabel = (priority: string) => {
    const labels: any = {
      low: 'Basse',
      medium: 'Moyenne',
      high: 'Haute',
      urgent: 'Urgente'
    };
    return labels[priority] || 'Moyenne';
  };

  const filteredTasks = tasks.filter(task => {
    if (filterPriority !== 'all' && task.priority !== filterPriority) return false;
    if (filterAssigned !== 'all' && task.assigned_to !== filterAssigned) return false;
    if (searchQuery && !task.title.toLowerCase().includes(searchQuery.toLowerCase())) return false;
    return true;
  });

  const stats = {
    todo: filteredTasks.filter(t => t.status === 'todo').length,
    in_progress: filteredTasks.filter(t => t.status === 'in_progress').length,
    completed: filteredTasks.filter(t => t.status === 'completed').length,
    cancelled: filteredTasks.filter(t => t.status === 'cancelled').length
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:justify-between md:items-center gap-4">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Tâches CRM</h2>
          <p className="text-gray-600 mt-1">{filteredTasks.length} tâches au total</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex bg-gray-100 rounded-lg p-1">
            <button
              onClick={() => setViewMode('kanban')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'kanban'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Kanban
            </button>
            <button
              onClick={() => setViewMode('list')}
              className={`px-4 py-2 rounded-md text-sm font-medium transition-colors ${
                viewMode === 'list'
                  ? 'bg-white text-gray-900 shadow-sm'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Liste
            </button>
          </div>
          <button
            onClick={() => {
              setEditingTask(null);
              setFormData({
                title: '',
                description: '',
                contact_id: '',
                opportunity_id: '',
                assigned_to: '',
                priority: 'medium',
                due_date: '',
                tags: []
              });
              setShowForm(!showForm);
            }}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium transition-colors"
          >
            <Plus size={20} />
            Nouvelle Tâche
          </button>
        </div>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-gradient-to-br from-yellow-50 to-yellow-100 border border-yellow-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-yellow-700 font-medium">À faire</p>
              <p className="text-2xl font-bold text-yellow-900 mt-1">{stats.todo}</p>
            </div>
            <Circle className="text-yellow-600" size={32} />
          </div>
        </div>
        <div className="bg-gradient-to-br from-blue-50 to-blue-100 border border-blue-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-blue-700 font-medium">En cours</p>
              <p className="text-2xl font-bold text-blue-900 mt-1">{stats.in_progress}</p>
            </div>
            <Clock className="text-blue-600" size={32} />
          </div>
        </div>
        <div className="bg-gradient-to-br from-green-50 to-green-100 border border-green-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-green-700 font-medium">Terminées</p>
              <p className="text-2xl font-bold text-green-900 mt-1">{stats.completed}</p>
            </div>
            <CheckCircle className="text-green-600" size={32} />
          </div>
        </div>
        <div className="bg-gradient-to-br from-gray-50 to-gray-100 border border-gray-200 rounded-xl p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-700 font-medium">Annulées</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.cancelled}</p>
            </div>
            <X className="text-gray-600" size={32} />
          </div>
        </div>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher une tâche..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <select
              value={filterPriority}
              onChange={(e) => setFilterPriority(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Toutes priorités</option>
              <option value="low">Basse</option>
              <option value="medium">Moyenne</option>
              <option value="high">Haute</option>
              <option value="urgent">Urgente</option>
            </select>
            <select
              value={filterAssigned}
              onChange={(e) => setFilterAssigned(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600"
            >
              <option value="all">Tous les assignés</option>
              {employees.length === 0 && (
                <option disabled>Aucun utilisateur disponible</option>
              )}
              {employees.map(emp => (
                <option key={emp.id} value={emp.id}>
                  {emp.full_name}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>

      {/* Task Form */}
      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 shadow-lg p-6">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-gray-900">
              {editingTask ? 'Modifier la tâche' : 'Nouvelle tâche CRM'}
            </h3>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingTask(null);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={24} />
            </button>
          </div>
          <form onSubmit={handleSubmit} className="space-y-5">
            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Titre de la tâche *
              </label>
              <input
                type="text"
                required
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                placeholder="Ex: Préparer la présentation commerciale"
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <User size={16} />
                  Contact lié
                </label>
                <select
                  value={formData.contact_id}
                  onChange={(e) => setFormData({ ...formData, contact_id: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="">Aucun contact</option>
                  {contacts.map(c => (
                    <option key={c.id} value={c.id}>
                      {c.first_name} {c.last_name}
                      {c.organization && ` - ${c.organization}`}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">{contacts.length} contact(s) disponible(s)</p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Target size={16} />
                  Opportunité liée (optionnel)
                </label>
                <select
                  value={formData.opportunity_id}
                  onChange={(e) => {
                    console.log('Opportunité sélectionnée:', e.target.value);
                    setFormData({ ...formData, opportunity_id: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="">Aucune opportunité</option>
                  {opportunities.map(opp => (
                    <option key={opp.id} value={opp.id}>
                      {opp.name} {opp.value ? `- ${opp.value}€` : ''}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {opportunities.length > 0
                    ? `${opportunities.length} opportunité(s) disponible(s)`
                    : 'Aucune opportunité - Créez-en une dans la section "Opportunités" du CRM'}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <User size={16} />
                  Assigner à
                </label>
                <select
                  value={formData.assigned_to}
                  onChange={(e) => {
                    console.log('Utilisateur assigné:', e.target.value);
                    setFormData({ ...formData, assigned_to: e.target.value });
                  }}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="">Non assignée</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.full_name}
                    </option>
                  ))}
                </select>
                <p className="text-xs text-gray-500 mt-1">
                  {employees.length > 0
                    ? `${employees.length} utilisateur(s) disponible(s)`
                    : 'Aucun utilisateur dans votre entreprise'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <AlertCircle size={16} />
                  Priorité
                </label>
                <select
                  value={formData.priority}
                  onChange={(e) => setFormData({ ...formData, priority: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                >
                  <option value="low">Basse</option>
                  <option value="medium">Moyenne</option>
                  <option value="high">Haute</option>
                  <option value="urgent">Urgente</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2 flex items-center gap-2">
                  <Calendar size={16} />
                  Date limite
                </label>
                <input
                  type="date"
                  value={formData.due_date}
                  onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                  className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
                />
              </div>
            </div>

            <div>
              <label className="block text-sm font-semibold text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                rows={4}
                placeholder="Décrivez la tâche en détail..."
                className="w-full px-4 py-2.5 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-600 focus:border-transparent"
              />
            </div>

            <div className="flex gap-3 pt-4 border-t">
              <button
                type="submit"
                className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition-colors"
              >
                {editingTask ? 'Enregistrer les modifications' : 'Créer la tâche'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingTask(null);
                }}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Kanban View */}
      {viewMode === 'kanban' && (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
          {['todo', 'in_progress', 'completed', 'cancelled'].map((status) => {
            const statusTasks = filteredTasks.filter(t => t.status === status);
            const statusConfig: any = {
              todo: { title: 'À faire', color: 'yellow', icon: Circle },
              in_progress: { title: 'En cours', color: 'blue', icon: Clock },
              completed: { title: 'Terminées', color: 'green', icon: CheckCircle },
              cancelled: { title: 'Annulées', color: 'gray', icon: X }
            };
            const config = statusConfig[status];
            const Icon = config.icon;

            return (
              <div key={status} className="bg-gray-50 rounded-xl p-4 border-2 border-gray-200">
                <div className="flex items-center justify-between mb-4">
                  <div className="flex items-center gap-2">
                    <Icon size={20} className={`text-${config.color}-600`} />
                    <h3 className="font-bold text-gray-900">{config.title}</h3>
                  </div>
                  <span className={`px-2 py-1 bg-${config.color}-100 text-${config.color}-700 text-xs font-bold rounded-full`}>
                    {statusTasks.length}
                  </span>
                </div>

                <div className="space-y-3">
                  {statusTasks.map((task) => (
                    <TaskCard
                      key={task.id}
                      task={task}
                      onStatusChange={updateTaskStatus}
                      onEdit={handleEdit}
                      onDelete={handleDelete}
                      getPriorityBg={getPriorityBg}
                      getPriorityLabel={getPriorityLabel}
                    />
                  ))}
                  {statusTasks.length === 0 && (
                    <div className="text-center py-8 text-gray-400 text-sm">
                      Aucune tâche
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === 'list' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Tâche
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Priorité
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Statut
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Assigné à
                  </th>
                  <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Date limite
                  </th>
                  <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredTasks.map((task) => (
                  <tr key={task.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-4 py-4">
                      <div className="flex items-start gap-3">
                        <button
                          onClick={() => updateTaskStatus(task.id, task.status === 'completed' ? 'todo' : 'completed')}
                          className="mt-1"
                        >
                          {task.status === 'completed' ? (
                            <CheckCircle size={20} className="text-green-500" />
                          ) : (
                            <Circle size={20} className="text-gray-400 hover:text-blue-600" />
                          )}
                        </button>
                        <div>
                          <p className={`font-semibold ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'}`}>
                            {task.title}
                          </p>
                          {task.description && (
                            <p className="text-sm text-gray-600 mt-1 line-clamp-2">{task.description}</p>
                          )}
                          {(task.contact || task.opportunity) && (
                            <div className="flex flex-wrap gap-2 mt-2">
                              {task.contact && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-700 text-xs rounded-full">
                                  <User size={12} />
                                  {task.contact.first_name} {task.contact.last_name}
                                </span>
                              )}
                              {task.opportunity && (
                                <span className="inline-flex items-center gap-1 px-2 py-1 bg-green-100 text-green-700 text-xs rounded-full">
                                  <Target size={12} />
                                  {task.opportunity.name}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>
                    <td className="px-4 py-4">
                      <span className={`inline-block px-3 py-1 rounded-full text-xs font-semibold ${getPriorityBg(task.priority)}`}>
                        {getPriorityLabel(task.priority)}
                      </span>
                    </td>
                    <td className="px-4 py-4">
                      <select
                        value={task.status}
                        onChange={(e) => updateTaskStatus(task.id, e.target.value)}
                        className="px-3 py-1 border border-gray-300 rounded-lg text-sm focus:ring-2 focus:ring-blue-600"
                      >
                        <option value="todo">À faire</option>
                        <option value="in_progress">En cours</option>
                        <option value="completed">Terminée</option>
                        <option value="cancelled">Annulée</option>
                      </select>
                    </td>
                    <td className="px-4 py-4">
                      {task.assigned_user?.full_name ? (
                        <span className="text-sm text-gray-700">{task.assigned_user.full_name}</span>
                      ) : (
                        <span className="text-sm text-gray-400">Non assignée</span>
                      )}
                    </td>
                    <td className="px-4 py-4">
                      {task.due_date ? (
                        <span className={`text-sm ${
                          new Date(task.due_date) < new Date() && task.status !== 'completed'
                            ? 'text-red-600 font-semibold'
                            : 'text-gray-700'
                        }`}>
                          {new Date(task.due_date).toLocaleDateString('fr-FR')}
                        </span>
                      ) : (
                        <span className="text-sm text-gray-400">Aucune</span>
                      )}
                    </td>
                    <td className="px-4 py-4 text-right">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => handleEdit(task)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit2 size={16} />
                        </button>
                        <button
                          onClick={() => handleDelete(task.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={16} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            {filteredTasks.length === 0 && (
              <div className="text-center py-12 text-gray-400">
                Aucune tâche trouvée
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// Task Card Component for Kanban View
function TaskCard({ task, onStatusChange, onEdit, onDelete, getPriorityBg, getPriorityLabel }: any) {
  const isOverdue = task.due_date && new Date(task.due_date) < new Date() && task.status !== 'completed';

  return (
    <div className="bg-white rounded-lg border border-gray-200 p-4 hover:shadow-lg transition-all cursor-pointer group">
      <div className="flex items-start justify-between mb-3">
        <button
          onClick={() => onStatusChange(task.id, task.status === 'completed' ? 'todo' : 'completed')}
        >
          {task.status === 'completed' ? (
            <CheckCircle size={20} className="text-green-500" />
          ) : (
            <Circle size={20} className="text-gray-400 hover:text-blue-600" />
          )}
        </button>
        <div className="flex gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
          <button
            onClick={() => onEdit(task)}
            className="p-1 text-blue-600 hover:bg-blue-50 rounded"
          >
            <Edit2 size={14} />
          </button>
          <button
            onClick={() => onDelete(task.id)}
            className="p-1 text-red-600 hover:bg-red-50 rounded"
          >
            <Trash2 size={14} />
          </button>
        </div>
      </div>

      <h4 className={`font-semibold text-sm mb-2 ${task.status === 'completed' ? 'line-through text-gray-500' : 'text-gray-900'}`}>
        {task.title}
      </h4>

      {task.description && (
        <p className="text-xs text-gray-600 mb-3 line-clamp-2">{task.description}</p>
      )}

      <div className="space-y-2">
        <span className={`inline-block px-2 py-1 rounded-full text-xs font-semibold ${getPriorityBg(task.priority)}`}>
          {getPriorityLabel(task.priority)}
        </span>

        {task.due_date && (
          <div className={`flex items-center gap-1 text-xs ${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-600'}`}>
            <Calendar size={12} />
            {new Date(task.due_date).toLocaleDateString('fr-FR')}
          </div>
        )}

        {task.assigned_user?.full_name && (
          <div className="flex items-center gap-1 text-xs text-gray-600">
            <User size={12} />
            {task.assigned_user.full_name}
          </div>
        )}

        {task.contact && (
          <div className="flex items-center gap-1 text-xs text-blue-600">
            <User size={12} />
            {task.contact.first_name} {task.contact.last_name}
          </div>
        )}

        {task.opportunity && (
          <div className="flex items-center gap-1 text-xs text-green-600">
            <Target size={12} />
            {task.opportunity.name}
          </div>
        )}
      </div>
    </div>
  );
}
