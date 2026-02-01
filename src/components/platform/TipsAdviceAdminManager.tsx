import { useState, useEffect } from 'react';
import { Lightbulb, Plus, Edit2, Trash2, Search, Filter, Eye, ThumbsUp, X, Save } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Tip {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  difficulty_level: string;
  is_published: boolean;
  views_count: number;
  helpful_count: number;
  created_at: string;
  updated_at: string;
}

export default function TipsAdviceAdminManager() {
  const [tips, setTips] = useState<Tip[]>([]);
  const [filteredTips, setFilteredTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [showModal, setShowModal] = useState(false);
  const [editingTip, setEditingTip] = useState<Tip | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'productivity',
    tags: [] as string[],
    difficulty_level: 'beginner',
    is_published: true
  });

  const categories = [
    { value: 'all', label: 'Toutes' },
    { value: 'productivity', label: 'Productivité', color: 'blue' },
    { value: 'finance', label: 'Finance', color: 'green' },
    { value: 'sales', label: 'Ventes', color: 'violet' },
    { value: 'management', label: 'Gestion', color: 'orange' },
    { value: 'legal', label: 'Juridique', color: 'red' },
    { value: 'marketing', label: 'Marketing', color: 'pink' },
    { value: 'customer-service', label: 'Service Client', color: 'cyan' },
    { value: 'best-practices', label: 'Bonnes Pratiques', color: 'teal' }
  ];

  const difficultyLevels = [
    { value: 'beginner', label: 'Débutant', color: 'bg-green-100 text-green-700' },
    { value: 'intermediate', label: 'Intermédiaire', color: 'bg-yellow-100 text-yellow-700' },
    { value: 'advanced', label: 'Avancé', color: 'bg-red-100 text-red-700' }
  ];

  useEffect(() => {
    fetchTips();
  }, []);

  useEffect(() => {
    filterTips();
  }, [tips, searchTerm, categoryFilter]);

  const fetchTips = async () => {
    try {
      const { data, error } = await supabase
        .from('tips_advice')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setTips(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterTips = () => {
    let filtered = tips;

    if (searchTerm) {
      filtered = filtered.filter(tip =>
        tip.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tip.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(tip => tip.category === categoryFilter);
    }

    setFilteredTips(filtered);
  };

  const openCreateModal = () => {
    setEditingTip(null);
    setFormData({
      title: '',
      content: '',
      category: 'productivity',
      tags: [],
      difficulty_level: 'beginner',
      is_published: true
    });
    setShowModal(true);
  };

  const openEditModal = (tip: Tip) => {
    setEditingTip(tip);
    setFormData({
      title: tip.title,
      content: tip.content,
      category: tip.category,
      tags: tip.tags || [],
      difficulty_level: tip.difficulty_level,
      is_published: tip.is_published
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!formData.title || !formData.content) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    setSaving(true);
    try {
      const adminData = sessionStorage.getItem('portal_admin');
      if (!adminData) {
        throw new Error('Session admin non trouvée');
      }

      const admin = JSON.parse(adminData);

      if (editingTip) {
        const { error } = await supabase
          .from('tips_advice')
          .update({
            ...formData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingTip.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('tips_advice')
          .insert([{
            ...formData,
            created_by: admin.id
          }]);

        if (error) throw error;
      }

      await fetchTips();
      setShowModal(false);
    } catch (error: any) {
      alert('Erreur lors de l\'enregistrement');
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette astuce ?')) return;

    try {
      const { error } = await supabase
        .from('tips_advice')
        .delete()
        .eq('id', id);

      if (error) throw error;
      await fetchTips();
    } catch (error: any) {
      alert('Erreur lors de la suppression');
    }
  };

  const handleTagInput = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const input = e.currentTarget;
      const tag = input.value.trim();
      if (tag && !formData.tags.includes(tag)) {
        setFormData({ ...formData, tags: [...formData.tags, tag] });
        input.value = '';
      }
    }
  };

  const removeTag = (tagToRemove: string) => {
    setFormData({
      ...formData,
      tags: formData.tags.filter(tag => tag !== tagToRemove)
    });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-12">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Astuces & Conseils</h2>
          <p className="text-gray-600 mt-1">Gérez les astuces et conseils de la plateforme</p>
        </div>
        <button
          onClick={openCreateModal}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvelle astuce
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
          </div>
          <div className="flex items-center gap-2">
            <Filter size={20} className="text-gray-400" />
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              {categories.map(cat => (
                <option key={cat.value} value={cat.value}>{cat.label}</option>
              ))}
            </select>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {filteredTips.map(tip => {
          const category = categories.find(c => c.value === tip.category);
          const difficulty = difficultyLevels.find(d => d.value === tip.difficulty_level);

          return (
            <div key={tip.id} className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-md transition-shadow">
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 bg-${category?.color}-100 rounded-lg`}>
                  <Lightbulb className={`text-${category?.color}-600`} size={20} />
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => openEditModal(tip)}
                    className="p-1.5 hover:bg-gray-100 rounded-lg transition-colors"
                  >
                    <Edit2 size={16} className="text-gray-600" />
                  </button>
                  <button
                    onClick={() => handleDelete(tip.id)}
                    className="p-1.5 hover:bg-red-50 rounded-lg transition-colors"
                  >
                    <Trash2 size={16} className="text-red-600" />
                  </button>
                </div>
              </div>

              <h3 className="font-semibold text-gray-900 mb-2 line-clamp-2">{tip.title}</h3>
              <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                {tip.content.replace(/<[^>]*>/g, '').substring(0, 100)}...
              </p>

              <div className="flex items-center gap-2 flex-wrap mb-3">
                <span className={`text-xs px-2 py-1 rounded-full ${difficulty?.color}`}>
                  {difficulty?.label}
                </span>
                <span className={`text-xs px-2 py-1 bg-${category?.color}-50 text-${category?.color}-700 rounded-full`}>
                  {category?.label}
                </span>
                {!tip.is_published && (
                  <span className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded-full">
                    Brouillon
                  </span>
                )}
              </div>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100 text-xs text-gray-500">
                <span className="flex items-center gap-1">
                  <Eye size={14} />
                  {tip.views_count}
                </span>
                <span className="flex items-center gap-1">
                  <ThumbsUp size={14} />
                  {tip.helpful_count}
                </span>
              </div>
            </div>
          );
        })}
      </div>

      {filteredTips.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-lg">
          <Lightbulb className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500">Aucune astuce trouvée</p>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-gray-900">
                {editingTip ? 'Modifier l\'astuce' : 'Nouvelle astuce'}
              </h3>
              <button
                onClick={() => setShowModal(false)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Titre de l'astuce"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Contenu *
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={8}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Contenu de l'astuce"
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Catégorie
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {categories.filter(c => c.value !== 'all').map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    Niveau de difficulté
                  </label>
                  <select
                    value={formData.difficulty_level}
                    onChange={(e) => setFormData({ ...formData, difficulty_level: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    {difficultyLevels.map(level => (
                      <option key={level.value} value={level.value}>{level.label}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Tags (Appuyez sur Entrée pour ajouter)
                </label>
                <input
                  type="text"
                  onKeyDown={handleTagInput}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Ajouter un tag"
                />
                {formData.tags.length > 0 && (
                  <div className="flex flex-wrap gap-2 mt-2">
                    {formData.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="flex items-center gap-1 px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm"
                      >
                        {tag}
                        <button
                          onClick={() => removeTag(tag)}
                          className="hover:bg-blue-200 rounded-full p-0.5"
                        >
                          <X size={14} />
                        </button>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_published"
                  checked={formData.is_published}
                  onChange={(e) => setFormData({ ...formData, is_published: e.target.checked })}
                  className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-blue-500"
                />
                <label htmlFor="is_published" className="text-sm text-gray-700">
                  Publier immédiatement
                </label>
              </div>
            </div>

            <div className="sticky bottom-0 bg-gray-50 px-6 py-4 flex items-center justify-end gap-3 border-t border-gray-200">
              <button
                onClick={() => setShowModal(false)}
                className="px-4 py-2 text-gray-700 hover:bg-gray-200 rounded-lg transition-colors"
              >
                Annuler
              </button>
              <button
                onClick={handleSave}
                disabled={saving}
                className="flex items-center gap-2 px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
              >
                {saving ? (
                  <>
                    <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-white"></div>
                    Enregistrement...
                  </>
                ) : (
                  <>
                    <Save size={18} />
                    Enregistrer
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
