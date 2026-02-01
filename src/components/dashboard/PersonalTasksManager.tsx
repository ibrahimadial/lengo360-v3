import { useState, useEffect } from 'react';
import { Plus, CheckCircle, Circle, Clock, AlertCircle, Calendar, Trash2, Edit2, X, Filter, StickyNote, Target, Archive, Tag, Search, RefreshCw } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface PersonalTask {
  id: string;
  type: 'note' | 'action';
  title: string;
  description: string;
  due_date: string;
  priority: 'low' | 'medium' | 'high' | 'urgent';
  status: 'todo' | 'in_progress' | 'completed';
  period_type: 'daily' | 'weekly' | 'monthly';
  tags: string[];
  is_archived: boolean;
  completed_at: string | null;
  created_at: string;
}

type ViewTab = 'notes' | 'actions';

export default function PersonalTasksManager() {
  const { user } = useAuth();
  const [items, setItems] = useState<PersonalTask[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingItem, setEditingItem] = useState<PersonalTask | null>(null);
  const [activeTab, setActiveTab] = useState<ViewTab>('actions');
  const [priorityFilter, setPriorityFilter] = useState<'all' | 'low' | 'medium' | 'high' | 'urgent'>('all');
  const [companyId, setCompanyId] = useState<string>('');
  const [showFilters, setShowFilters] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedTag, setSelectedTag] = useState<string>('all');
  const [showArchived, setShowArchived] = useState(false);

  const [formData, setFormData] = useState({
    type: 'action' as 'note' | 'action',
    title: '',
    description: '',
    due_date: '',
    priority: 'medium' as 'low' | 'medium' | 'high' | 'urgent',
    status: 'todo' as 'todo' | 'in_progress' | 'completed',
    period_type: 'daily' as 'daily' | 'weekly' | 'monthly',
    tags: [] as string[],
    is_archived: false
  });

  const [newTag, setNewTag] = useState('');

  useEffect(() => {
    if (user) {
      fetchCompanyId();
    }
  }, [user]);

  useEffect(() => {
    if (companyId) {
      fetchItems();
    }
  }, [companyId, activeTab, priorityFilter, showArchived]);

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

  const fetchItems = async () => {
    if (!user || !companyId) return;

    try {
      setLoading(true);

      let query = supabase
        .from('personal_tasks')
        .select('*')
        .eq('user_id', user.id)
        .eq('company_id', companyId)
        .eq('type', activeTab === 'notes' ? 'note' : 'action')
        .eq('is_archived', showArchived)
        .order('created_at', { ascending: false });

      if (priorityFilter !== 'all') {
        query = query.eq('priority', priorityFilter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setItems(data || []);
    } catch (error) {
      console.error('Erreur chargement:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !companyId) return;

    try {
      if (editingItem) {
        const { error } = await supabase
          .from('personal_tasks')
          .update({
            ...formData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingItem.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('personal_tasks')
          .insert([{
            ...formData,
            user_id: user.id,
            company_id: companyId
          }]);

        if (error) throw error;
      }

      resetForm();
      fetchItems();
    } catch (error) {
      console.error('Erreur sauvegarde:', error);
    }
  };

  const toggleStatus = async (item: PersonalTask) => {
    try {
      let newStatus: 'todo' | 'in_progress' | 'completed' = 'todo';
      let completedAt = null;

      if (item.status === 'todo') {
        newStatus = 'in_progress';
      } else if (item.status === 'in_progress') {
        newStatus = 'completed';
        completedAt = new Date().toISOString();
      } else {
        newStatus = 'todo';
      }

      const { error } = await supabase
        .from('personal_tasks')
        .update({
          status: newStatus,
          completed_at: completedAt
        })
        .eq('id', item.id);

      if (error) throw error;
      fetchItems();
    } catch (error) {
      console.error('Erreur mise à jour statut:', error);
    }
  };

  const toggleArchive = async (item: PersonalTask) => {
    try {
      const { error } = await supabase
        .from('personal_tasks')
        .update({
          is_archived: !item.is_archived
        })
        .eq('id', item.id);

      if (error) throw error;
      fetchItems();
    } catch (error) {
      console.error('Erreur archivage:', error);
    }
  };

  const deleteItem = async (itemId: string) => {
    if (!confirm('Supprimer cet élément ?')) return;

    try {
      const { error } = await supabase
        .from('personal_tasks')
        .delete()
        .eq('id', itemId);

      if (error) throw error;
      fetchItems();
    } catch (error) {
      console.error('Erreur suppression:', error);
    }
  };

  const editItem = (item: PersonalTask) => {
    setEditingItem(item);
    setFormData({
      type: item.type,
      title: item.title,
      description: item.description || '',
      due_date: item.due_date,
      priority: item.priority,
      status: item.status,
      period_type: item.period_type,
      tags: item.tags || [],
      is_archived: item.is_archived
    });
    setShowForm(true);
  };

  const resetForm = () => {
    setFormData({
      type: activeTab === 'notes' ? 'note' : 'action',
      title: '',
      description: '',
      due_date: '',
      priority: 'medium',
      status: 'todo',
      period_type: 'daily',
      tags: [],
      is_archived: false
    });
    setEditingItem(null);
    setShowForm(false);
    setNewTag('');
  };

  const addTag = () => {
    if (newTag.trim() && !formData.tags.includes(newTag.trim())) {
      setFormData({
        ...formData,
        tags: [...formData.tags, newTag.trim()]
      });
      setNewTag('');
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove)
    });
  };

  const getPriorityConfig = (priority: string) => {
    switch (priority) {
      case 'urgent':
        return { color: 'border-red-500 bg-red-50', badge: 'bg-red-100 text-red-700', label: 'Urgente' };
      case 'high':
        return { color: 'border-orange-500 bg-orange-50', badge: 'bg-orange-100 text-orange-700', label: 'Haute' };
      case 'medium':
        return { color: 'border-yellow-500 bg-yellow-50', badge: 'bg-yellow-100 text-yellow-700', label: 'Moyenne' };
      case 'low':
        return { color: 'border-green-500 bg-green-50', badge: 'bg-green-100 text-green-700', label: 'Basse' };
      default:
        return { color: 'border-gray-500 bg-gray-50', badge: 'bg-gray-100 text-gray-700', label: priority };
    }
  };

  const isOverdue = (dueDate: string, status: string) => {
    if (status === 'completed') return false;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    const due = new Date(dueDate);
    return due < today;
  };

  const getFilteredItems = () => {
    let filtered = items;

    if (searchTerm) {
      filtered = filtered.filter(item =>
        item.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        item.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (selectedTag !== 'all' && activeTab === 'notes') {
      filtered = filtered.filter(item => item.tags?.includes(selectedTag));
    }

    return filtered;
  };

  const getAllTags = () => {
    const tags = new Set<string>();
    items.forEach(item => {
      item.tags?.forEach(tag => tags.add(tag));
    });
    return Array.from(tags);
  };

  const getActionsByStatus = (status: 'todo' | 'in_progress' | 'completed') => {
    return getFilteredItems().filter(item => item.status === status);
  };

  const stats = {
    notes: {
      total: items.filter(i => i.type === 'note' && !i.is_archived).length,
      archived: items.filter(i => i.type === 'note' && i.is_archived).length
    },
    actions: {
      total: items.filter(i => i.type === 'action').length,
      todo: items.filter(i => i.type === 'action' && i.status === 'todo').length,
      inProgress: items.filter(i => i.type === 'action' && i.status === 'in_progress').length,
      completed: items.filter(i => i.type === 'action' && i.status === 'completed').length,
      overdue: items.filter(i => i.type === 'action' && isOverdue(i.due_date, i.status)).length
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-96">
        <div className="text-center">
          <div className="animate-spin rounded-full h-16 w-16 border-b-4 border-blue-600 mx-auto"></div>
          <p className="mt-4 text-gray-600 font-medium">Chargement...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold text-gray-900">Notes & Actions</h1>
          <p className="text-gray-600 mt-1">
            <span className="font-semibold">Notes:</span> prises de notes liées au travail •
            <span className="font-semibold ml-2">Actions:</span> tâches à réaliser, suivies et clôturées
          </p>
        </div>
        <button
          onClick={() => {
            setFormData({ ...formData, type: activeTab === 'notes' ? 'note' : 'action' });
            setShowForm(true);
          }}
          className="flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 shadow-lg hover:shadow-xl transition-all duration-200 font-medium"
        >
          <Plus className="w-5 h-5" />
          {activeTab === 'notes' ? 'Nouvelle Note' : 'Nouvelle Action'}
        </button>
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-200">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('actions')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-colors border-b-2 -mb-px ${
              activeTab === 'actions'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <Target className="w-5 h-5" />
            Actions
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'actions' ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {stats.actions.total}
            </span>
          </button>

          <button
            onClick={() => setActiveTab('notes')}
            className={`flex items-center gap-2 px-6 py-3 font-semibold transition-colors border-b-2 -mb-px ${
              activeTab === 'notes'
                ? 'border-green-600 text-green-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <StickyNote className="w-5 h-5" />
            Notes
            <span className={`px-2 py-0.5 rounded-full text-xs font-bold ${
              activeTab === 'notes' ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-600'
            }`}>
              {stats.notes.total}
            </span>
          </button>
        </div>
      </div>

      {/* Statistics */}
      {activeTab === 'actions' ? (
        <div className="grid grid-cols-1 md:grid-cols-5 gap-4">
          <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white shadow-lg">
            <p className="text-blue-100 text-sm font-medium">Total</p>
            <p className="text-3xl font-bold mt-1">{stats.actions.total}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm">
            <p className="text-gray-600 text-sm font-medium">À faire</p>
            <p className="text-3xl font-bold text-gray-900 mt-1">{stats.actions.todo}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm">
            <p className="text-blue-600 text-sm font-medium">En cours</p>
            <p className="text-3xl font-bold text-blue-600 mt-1">{stats.actions.inProgress}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-green-200 shadow-sm">
            <p className="text-green-600 text-sm font-medium">Terminées</p>
            <p className="text-3xl font-bold text-green-600 mt-1">{stats.actions.completed}</p>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-red-200 shadow-sm">
            <p className="text-red-600 text-sm font-medium">En retard</p>
            <p className="text-3xl font-bold text-red-600 mt-1">{stats.actions.overdue}</p>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white shadow-lg">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-green-100 text-sm font-medium">Notes actives</p>
                <p className="text-3xl font-bold mt-1">{stats.notes.total}</p>
              </div>
              <StickyNote className="w-10 h-10 text-green-200" />
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-gray-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-gray-600 text-sm font-medium">Archivées</p>
                <p className="text-3xl font-bold text-gray-900 mt-1">{stats.notes.archived}</p>
              </div>
              <Archive className="w-10 h-10 text-gray-400" />
            </div>
          </div>
          <div className="bg-white rounded-xl p-6 border-2 border-blue-200 shadow-sm">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-blue-600 text-sm font-medium">Tags utilisés</p>
                <p className="text-3xl font-bold text-blue-600 mt-1">{getAllTags().length}</p>
              </div>
              <Tag className="w-10 h-10 text-blue-400" />
            </div>
          </div>
        </div>
      )}

      {/* Filters and Search */}
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-4">
        <div className="flex items-center gap-3 flex-wrap">
          <div className="flex-1 min-w-[200px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" />
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Rechercher..."
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>

          {activeTab === 'notes' && getAllTags().length > 0 && (
            <select
              value={selectedTag}
              onChange={(e) => setSelectedTag(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Tous les tags</option>
              {getAllTags().map(tag => (
                <option key={tag} value={tag}>{tag}</option>
              ))}
            </select>
          )}

          {activeTab === 'actions' && (
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as any)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="all">Toutes priorités</option>
              <option value="urgent">Urgente</option>
              <option value="high">Haute</option>
              <option value="medium">Moyenne</option>
              <option value="low">Basse</option>
            </select>
          )}

          <button
            onClick={() => setShowArchived(!showArchived)}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-colors ${
              showArchived ? 'bg-blue-100 text-blue-700' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Archive className="w-4 h-4" />
            {showArchived ? 'Masquer archivées' : 'Voir archivées'}
          </button>

          <button
            onClick={fetchItems}
            className="flex items-center gap-2 px-4 py-2 rounded-lg bg-gray-100 text-gray-700 hover:bg-gray-200 transition-colors"
          >
            <RefreshCw className="w-4 h-4" />
            Actualiser
          </button>
        </div>
      </div>

      {/* Form Modal */}
      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto shadow-2xl">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <h3 className="text-2xl font-bold text-gray-900">
                  {editingItem
                    ? `Modifier ${formData.type === 'note' ? 'la Note' : "l'Action"}`
                    : `Nouvelle ${formData.type === 'note' ? 'Note' : 'Action'}`}
                </h3>
                <button onClick={resetForm} className="text-gray-400 hover:text-gray-600 transition-colors">
                  <X className="w-6 h-6" />
                </button>
              </div>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-5">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                  placeholder={formData.type === 'note' ? "Ex: Compte-rendu réunion client" : "Ex: Préparer la présentation"}
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={4}
                  className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all resize-none"
                  placeholder={formData.type === 'note' ? "Vos notes détaillées..." : "Détails de l'action..."}
                />
              </div>

              {formData.type === 'note' && (
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Tags
                  </label>
                  <div className="flex gap-2 mb-2">
                    <input
                      type="text"
                      value={newTag}
                      onChange={(e) => setNewTag(e.target.value)}
                      onKeyPress={(e) => e.key === 'Enter' && (e.preventDefault(), addTag())}
                      className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                      placeholder="Ajouter un tag..."
                    />
                    <button
                      type="button"
                      onClick={addTag}
                      className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                    >
                      Ajouter
                    </button>
                  </div>
                  {formData.tags.length > 0 && (
                    <div className="flex flex-wrap gap-2">
                      {formData.tags.map(tag => (
                        <span
                          key={tag}
                          className="inline-flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium"
                        >
                          {tag}
                          <button
                            type="button"
                            onClick={() => removeTag(tag)}
                            className="hover:text-blue-900"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {formData.type === 'action' && (
                <>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Date d'échéance *
                      </label>
                      <input
                        type="date"
                        value={formData.due_date}
                        onChange={(e) => setFormData({ ...formData, due_date: e.target.value })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                        required
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Période
                      </label>
                      <select
                        value={formData.period_type}
                        onChange={(e) => setFormData({ ...formData, period_type: e.target.value as any })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      >
                        <option value="daily">Quotidienne</option>
                        <option value="weekly">Hebdomadaire</option>
                        <option value="monthly">Mensuelle</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Priorité
                      </label>
                      <select
                        value={formData.priority}
                        onChange={(e) => setFormData({ ...formData, priority: e.target.value as any })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      >
                        <option value="low">Basse</option>
                        <option value="medium">Moyenne</option>
                        <option value="high">Haute</option>
                        <option value="urgent">Urgente</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-semibold text-gray-700 mb-2">
                        Statut
                      </label>
                      <select
                        value={formData.status}
                        onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                        className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-all"
                      >
                        <option value="todo">À faire</option>
                        <option value="in_progress">En cours</option>
                        <option value="completed">Terminée</option>
                      </select>
                    </div>
                  </div>
                </>
              )}

              <div className="flex gap-3 justify-end pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={resetForm}
                  className="px-6 py-3 text-gray-700 bg-gray-100 rounded-xl hover:bg-gray-200 font-medium transition-all"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-6 py-3 bg-blue-600 text-white rounded-xl hover:bg-blue-700 font-medium shadow-lg hover:shadow-xl transition-all"
                >
                  {editingItem ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Content */}
      {getFilteredItems().length === 0 ? (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-gray-100 rounded-2xl border-2 border-dashed border-gray-300">
          <div className="inline-flex items-center justify-center w-20 h-20 bg-blue-100 rounded-full mb-6">
            {activeTab === 'notes' ? <StickyNote className="w-10 h-10 text-blue-600" /> : <Target className="w-10 h-10 text-blue-600" />}
          </div>
          <h3 className="text-2xl font-bold text-gray-900 mb-2">
            {showArchived ? 'Aucun élément archivé' : `Aucune ${activeTab === 'notes' ? 'note' : 'action'} pour le moment`}
          </h3>
          <p className="text-gray-600 mb-6 max-w-md mx-auto">
            {activeTab === 'notes'
              ? "Commencez à prendre des notes liées à votre travail"
              : "Commencez à organiser votre journée en créant vos actions"}
          </p>
          <button
            onClick={() => {
              setFormData({ ...formData, type: activeTab === 'notes' ? 'note' : 'action' });
              setShowForm(true);
            }}
            className="inline-flex items-center gap-2 bg-blue-600 text-white px-6 py-3 rounded-xl hover:bg-blue-700 font-medium shadow-lg hover:shadow-xl transition-all"
          >
            <Plus className="w-5 h-5" />
            {activeTab === 'notes' ? 'Créer ma première note' : 'Créer ma première action'}
          </button>
        </div>
      ) : activeTab === 'actions' ? (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-gray-900 flex items-center gap-2">
                <Circle className="w-5 h-5 text-gray-500" />
                À faire
              </h3>
              <span className="bg-gray-200 text-gray-700 text-sm font-bold px-3 py-1 rounded-full">
                {getActionsByStatus('todo').length}
              </span>
            </div>
            <div className="space-y-3">
              {getActionsByStatus('todo').map((item) => (
                <ActionCard
                  key={item.id}
                  item={item}
                  onToggle={toggleStatus}
                  onEdit={editItem}
                  onDelete={deleteItem}
                  onArchive={toggleArchive}
                  getPriorityConfig={getPriorityConfig}
                  isOverdue={isOverdue}
                />
              ))}
            </div>
          </div>

          <div className="bg-blue-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-blue-900 flex items-center gap-2">
                <Clock className="w-5 h-5 text-blue-600" />
                En cours
              </h3>
              <span className="bg-blue-200 text-blue-700 text-sm font-bold px-3 py-1 rounded-full">
                {getActionsByStatus('in_progress').length}
              </span>
            </div>
            <div className="space-y-3">
              {getActionsByStatus('in_progress').map((item) => (
                <ActionCard
                  key={item.id}
                  item={item}
                  onToggle={toggleStatus}
                  onEdit={editItem}
                  onDelete={deleteItem}
                  onArchive={toggleArchive}
                  getPriorityConfig={getPriorityConfig}
                  isOverdue={isOverdue}
                />
              ))}
            </div>
          </div>

          <div className="bg-green-50 rounded-xl p-4">
            <div className="flex items-center justify-between mb-4">
              <h3 className="text-lg font-bold text-green-900 flex items-center gap-2">
                <CheckCircle className="w-5 h-5 text-green-600" />
                Terminées
              </h3>
              <span className="bg-green-200 text-green-700 text-sm font-bold px-3 py-1 rounded-full">
                {getActionsByStatus('completed').length}
              </span>
            </div>
            <div className="space-y-3">
              {getActionsByStatus('completed').map((item) => (
                <ActionCard
                  key={item.id}
                  item={item}
                  onToggle={toggleStatus}
                  onEdit={editItem}
                  onDelete={deleteItem}
                  onArchive={toggleArchive}
                  getPriorityConfig={getPriorityConfig}
                  isOverdue={isOverdue}
                />
              ))}
            </div>
          </div>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {getFilteredItems().map((item) => (
            <NoteCard
              key={item.id}
              item={item}
              onEdit={editItem}
              onDelete={deleteItem}
              onArchive={toggleArchive}
              getPriorityConfig={getPriorityConfig}
            />
          ))}
        </div>
      )}
    </div>
  );
}

interface ActionCardProps {
  item: PersonalTask;
  onToggle: (item: PersonalTask) => void;
  onEdit: (item: PersonalTask) => void;
  onDelete: (itemId: string) => void;
  onArchive: (item: PersonalTask) => void;
  getPriorityConfig: (priority: string) => any;
  isOverdue: (dueDate: string, status: string) => boolean;
}

function ActionCard({ item, onToggle, onEdit, onDelete, onArchive, getPriorityConfig, isOverdue }: ActionCardProps) {
  const priorityConfig = getPriorityConfig(item.priority);
  const overdue = isOverdue(item.due_date, item.status);

  const getStatusIcon = () => {
    switch (item.status) {
      case 'completed':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'in_progress':
        return <Clock className="w-5 h-5 text-blue-600" />;
      default:
        return <Circle className="w-5 h-5 text-gray-400" />;
    }
  };

  return (
    <div className={`bg-white rounded-xl p-4 shadow-sm hover:shadow-md transition-all duration-200 border-l-4 ${
      overdue ? 'border-l-red-500 bg-red-50/50' : priorityConfig.color.split(' ')[0]
    }`}>
      <div className="flex items-start gap-3">
        <button onClick={() => onToggle(item)} className="mt-1 hover:scale-110 transition-transform flex-shrink-0">
          {getStatusIcon()}
        </button>

        <div className="flex-1 min-w-0">
          <div className="flex items-start justify-between gap-3 mb-2">
            <h4 className={`font-semibold text-gray-900 ${item.status === 'completed' ? 'line-through text-gray-500' : ''}`}>
              {item.title}
            </h4>

            <div className="flex items-center gap-1 flex-shrink-0">
              <button onClick={() => onArchive(item)} className="text-gray-600 hover:bg-gray-100 p-1.5 rounded-lg transition-colors">
                <Archive className="w-4 h-4" />
              </button>
              <button onClick={() => onEdit(item)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors">
                <Edit2 className="w-4 h-4" />
              </button>
              <button onClick={() => onDelete(item.id)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
                <Trash2 className="w-4 h-4" />
              </button>
            </div>
          </div>

          {item.description && (
            <p className="text-sm text-gray-600 mb-3 line-clamp-2">{item.description}</p>
          )}

          <div className="flex items-center gap-2 flex-wrap">
            <span className={`text-xs px-2.5 py-1 rounded-full font-semibold ${priorityConfig.badge}`}>
              {priorityConfig.label}
            </span>

            <div className={`flex items-center gap-1 text-xs font-medium ${overdue ? 'text-red-600' : 'text-gray-600'}`}>
              {overdue && <AlertCircle className="w-3.5 h-3.5" />}
              <Calendar className="w-3.5 h-3.5" />
              <span>
                {new Date(item.due_date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' })}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

interface NoteCardProps {
  item: PersonalTask;
  onEdit: (item: PersonalTask) => void;
  onDelete: (itemId: string) => void;
  onArchive: (item: PersonalTask) => void;
  getPriorityConfig: (priority: string) => any;
}

function NoteCard({ item, onEdit, onDelete, onArchive, getPriorityConfig }: NoteCardProps) {
  const priorityConfig = getPriorityConfig(item.priority);

  return (
    <div className={`bg-white rounded-xl p-5 shadow-sm hover:shadow-lg transition-all duration-200 border-l-4 ${priorityConfig.color.split(' ')[0]}`}>
      <div className="flex items-start justify-between gap-3 mb-3">
        <div className="flex items-center gap-2 flex-1">
          <StickyNote className="w-5 h-5 text-green-600 flex-shrink-0" />
          <h4 className="font-bold text-gray-900 line-clamp-1">{item.title}</h4>
        </div>

        <div className="flex items-center gap-1 flex-shrink-0">
          <button onClick={() => onArchive(item)} className="text-gray-600 hover:bg-gray-100 p-1.5 rounded-lg transition-colors" title={item.is_archived ? "Désarchiver" : "Archiver"}>
            <Archive className="w-4 h-4" />
          </button>
          <button onClick={() => onEdit(item)} className="text-blue-600 hover:bg-blue-50 p-1.5 rounded-lg transition-colors">
            <Edit2 className="w-4 h-4" />
          </button>
          <button onClick={() => onDelete(item.id)} className="text-red-600 hover:bg-red-50 p-1.5 rounded-lg transition-colors">
            <Trash2 className="w-4 h-4" />
          </button>
        </div>
      </div>

      {item.description && (
        <p className="text-sm text-gray-600 mb-4 line-clamp-3 whitespace-pre-wrap">{item.description}</p>
      )}

      {item.tags && item.tags.length > 0 && (
        <div className="flex flex-wrap gap-1.5 mb-3">
          {item.tags.map(tag => (
            <span key={tag} className="inline-flex items-center gap-1 px-2 py-0.5 bg-blue-50 text-blue-600 rounded text-xs font-medium">
              <Tag className="w-3 h-3" />
              {tag}
            </span>
          ))}
        </div>
      )}

      <div className="flex items-center justify-between text-xs text-gray-500 pt-3 border-t border-gray-100">
        <span className={`px-2 py-1 rounded-full font-medium ${priorityConfig.badge}`}>
          {priorityConfig.label}
        </span>
        <span>
          {new Date(item.created_at).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' })}
        </span>
      </div>
    </div>
  );
}
