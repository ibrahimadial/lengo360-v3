import { Edit2, Trash2, FolderKanban, Calendar, DollarSign, Plus, X } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { useState } from 'react';
import { supabase } from '../../lib/supabase';

interface Project {
  id: string;
  name: string;
  description: string;
  status: string;
  priority: string;
  start_date: string;
  end_date: string;
  budget: number;
  actual_cost: number;
  progress: number;
  color: string;
  tags: string[];
  customers?: { company_name: string };
}

interface ProjectListProps {
  projects: Project[];
  onEdit: (project: Project) => void;
  onDelete: (project: Project) => void;
  onView: (project: Project) => void;
  onUpdate?: () => void;
}

export default function ProjectList({ projects, onEdit, onDelete, onView, onUpdate }: ProjectListProps) {
  const { currency } = useCompanyCurrency();
  const [quickEditProject, setQuickEditProject] = useState<Project | null>(null);
  const [quickEditData, setQuickEditData] = useState<Partial<Project>>({});
  const [isUpdating, setIsUpdating] = useState(false);

  const handleStatusChange = async (project: Project, newStatus: string) => {
    try {
      const { error } = await supabase
        .from('projects')
        .update({ status: newStatus })
        .eq('id', project.id);

      if (error) throw error;
      onUpdate?.();
    } catch (error) {
      alert('Erreur lors de la mise à jour du statut');
    }
  };

  const openQuickEdit = (project: Project) => {
    setQuickEditProject(project);
    setQuickEditData({
      budget: project.budget,
      actual_cost: project.actual_cost,
      progress: project.progress,
      start_date: project.start_date,
      end_date: project.end_date
    });
  };

  const handleQuickSave = async () => {
    if (!quickEditProject) return;

    setIsUpdating(true);
    try {
      const { error } = await supabase
        .from('projects')
        .update(quickEditData)
        .eq('id', quickEditProject.id);

      if (error) throw error;
      setQuickEditProject(null);
      onUpdate?.();
    } catch (error) {
      alert('Erreur lors de la mise à jour du projet');
    } finally {
      setIsUpdating(false);
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'draft': return 'Brouillon';
      case 'planning': return 'Planification';
      case 'active': return 'Actif';
      case 'in_progress': return 'En cours';
      case 'on_hold': return 'En pause';
      case 'completed': return 'Terminé';
      case 'cancelled': return 'Annulé';
      default: return status;
    }
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'draft': return 'bg-gray-100 text-gray-700';
      case 'planning': return 'bg-gray-100 text-gray-700';
      case 'active': return 'bg-blue-100 text-blue-700';
      case 'in_progress': return 'bg-blue-100 text-blue-700';
      case 'on_hold': return 'bg-orange-100 text-orange-700';
      case 'completed': return 'bg-green-100 text-green-700';
      case 'cancelled': return 'bg-red-100 text-red-700';
      default: return 'bg-gray-100 text-gray-700';
    }
  };

  const getPriorityLabel = (priority: string) => {
    switch (priority) {
      case 'low': return 'Basse';
      case 'medium': return 'Moyenne';
      case 'high': return 'Haute';
      case 'urgent': return 'Urgente';
      default: return priority;
    }
  };

  const getPriorityColor = (priority: string) => {
    switch (priority) {
      case 'low': return 'text-gray-500';
      case 'medium': return 'text-blue-500';
      case 'high': return 'text-orange-500';
      case 'urgent': return 'text-red-500';
      default: return 'text-gray-500';
    }
  };

  if (projects.length === 0) {
    return (
      <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
        <FolderKanban className="mx-auto text-gray-400 mb-4" size={48} />
        <p className="text-gray-500 mb-2">Aucun projet enregistré</p>
        <p className="text-sm text-gray-400">
          Commencez par créer votre premier projet
        </p>
      </div>
    );
  }

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {projects.map((project) => (
        <div
          key={project.id}
          className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-shadow cursor-pointer"
          onClick={() => onView(project)}
        >
          <div className="flex items-start justify-between mb-4">
            <div className="flex items-center gap-3 flex-1">
              <div
                className="w-12 h-12 rounded-lg flex items-center justify-center"
                style={{ backgroundColor: project.color + '20' }}
              >
                <FolderKanban style={{ color: project.color }} size={24} />
              </div>
              <div className="flex-1 min-w-0">
                <h3 className="font-semibold text-gray-900 truncate">{project.name}</h3>
                <span className={`text-xs font-medium ${getPriorityColor(project.priority)}`}>
                  {getPriorityLabel(project.priority)}
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2" onClick={(e) => e.stopPropagation()}>
              <select
                value={project.status}
                onChange={(e) => handleStatusChange(project, e.target.value)}
                className={`px-2 py-1 text-xs rounded-full border-0 focus:ring-2 focus:ring-blue-500 cursor-pointer ${getStatusColor(project.status)}`}
                onClick={(e) => e.stopPropagation()}
              >
                <option value="draft">Brouillon</option>
                <option value="planning">Planification</option>
                <option value="active">Actif</option>
                <option value="in_progress">En cours</option>
                <option value="on_hold">En pause</option>
                <option value="completed">Terminé</option>
                <option value="cancelled">Annulé</option>
              </select>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  openQuickEdit(project);
                }}
                className="p-1.5 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                title="Modifier les infos essentielles"
              >
                <Plus size={16} />
              </button>
            </div>
          </div>

          {project.description && (
            <p className="text-sm text-gray-600 mb-4 line-clamp-2">{project.description}</p>
          )}

          <div className="space-y-3 mb-4">
            {project.customers && (
              <div className="text-xs text-gray-500">
                <span className="font-medium">Client:</span> {project.customers.company_name}
              </div>
            )}

            {(project.start_date || project.end_date) && (
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <Calendar size={14} />
                <span>
                  {project.start_date && new Date(project.start_date).toLocaleDateString('fr-FR')}
                  {project.start_date && project.end_date && ' - '}
                  {project.end_date && new Date(project.end_date).toLocaleDateString('fr-FR')}
                </span>
              </div>
            )}

            {project.budget > 0 && (
              <div className="flex items-center gap-2 text-xs text-gray-600">
                <DollarSign size={14} />
                <span>
                  {project.actual_cost.toLocaleString('fr-FR')} / {project.budget.toLocaleString('fr-FR')} {currency}
                </span>
              </div>
            )}

            <div>
              <div className="flex items-center justify-between text-xs text-gray-600 mb-1">
                <span>Progrès</span>
                <span className="font-medium">{project.progress}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="h-2 rounded-full transition-all"
                  style={{
                    width: `${project.progress}%`,
                    backgroundColor: project.color
                  }}
                />
              </div>
            </div>
          </div>

          {project.tags && project.tags.length > 0 && (
            <div className="flex flex-wrap gap-1 mb-4">
              {project.tags.slice(0, 3).map(tag => (
                <span key={tag} className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                  {tag}
                </span>
              ))}
              {project.tags.length > 3 && (
                <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded">
                  +{project.tags.length - 3}
                </span>
              )}
            </div>
          )}

          <div className="flex gap-2 pt-4 border-t border-gray-200" onClick={(e) => e.stopPropagation()}>
            <button
              onClick={() => onEdit(project)}
              className="flex-1 px-3 py-2 text-blue-600 hover:bg-blue-50 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Edit2 size={16} />
              Modifier
            </button>
            <button
              onClick={() => onDelete(project)}
              className="flex-1 px-3 py-2 text-red-600 hover:bg-red-50 rounded-lg flex items-center justify-center gap-2 transition-colors"
            >
              <Trash2 size={16} />
              Supprimer
            </button>
          </div>
        </div>
      ))}

      {quickEditProject && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4" onClick={() => setQuickEditProject(null)}>
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full p-6" onClick={(e) => e.stopPropagation()}>
            <div className="flex items-center justify-between mb-6">
              <h3 className="text-xl font-semibold text-gray-900">Modifier les infos essentielles</h3>
              <button
                onClick={() => setQuickEditProject(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">Projet</label>
                <div className="text-gray-900 font-medium">{quickEditProject.name}</div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de début
                  </label>
                  <input
                    type="date"
                    value={quickEditData.start_date || ''}
                    onChange={(e) => setQuickEditData({ ...quickEditData, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={quickEditData.end_date || ''}
                    onChange={(e) => setQuickEditData({ ...quickEditData, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Budget ({currency})
                  </label>
                  <input
                    type="number"
                    value={quickEditData.budget || 0}
                    onChange={(e) => setQuickEditData({ ...quickEditData, budget: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Dépensé ({currency})
                  </label>
                  <input
                    type="number"
                    value={quickEditData.actual_cost || 0}
                    onChange={(e) => setQuickEditData({ ...quickEditData, actual_cost: parseFloat(e.target.value) || 0 })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    min="0"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Progrès: {quickEditData.progress || 0}%
                </label>
                <input
                  type="range"
                  value={quickEditData.progress || 0}
                  onChange={(e) => setQuickEditData({ ...quickEditData, progress: parseInt(e.target.value) })}
                  className="w-full"
                  min="0"
                  max="100"
                  step="5"
                />
                <div className="flex justify-between text-xs text-gray-500 mt-1">
                  <span>0%</span>
                  <span>50%</span>
                  <span>100%</span>
                </div>
              </div>
            </div>

            <div className="flex gap-3 mt-6">
              <button
                onClick={() => setQuickEditProject(null)}
                className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleQuickSave}
                disabled={isUpdating}
                className="flex-1 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:opacity-50"
              >
                {isUpdating ? 'Enregistrement...' : 'Enregistrer'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
