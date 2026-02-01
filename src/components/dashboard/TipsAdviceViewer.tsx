import { useState, useEffect } from 'react';
import { Lightbulb, Search, Tag, ThumbsUp, Eye, Filter, X, BookOpen } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { sanitizeHtml } from '../../utils/sanitize';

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
}

export default function TipsAdviceViewer() {
  const [tips, setTips] = useState<Tip[]>([]);
  const [filteredTips, setFilteredTips] = useState<Tip[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedTip, setSelectedTip] = useState<Tip | null>(null);

  const categories = [
    { value: 'all', label: 'Tous', color: 'gray' },
    { value: 'productivity', label: 'Productivité', color: 'blue' },
    { value: 'finance', label: 'Finance', color: 'green' },
    { value: 'sales', label: 'Ventes', color: 'violet' },
    { value: 'management', label: 'Gestion', color: 'orange' },
    { value: 'legal', label: 'Juridique', color: 'red' },
    { value: 'marketing', label: 'Marketing', color: 'pink' },
    { value: 'customer-service', label: 'Service Client', color: 'cyan' },
    { value: 'best-practices', label: 'Bonnes Pratiques', color: 'teal' }
  ];

  const difficultyLevels: Record<string, { label: string; color: string }> = {
    'beginner': { label: 'Débutant', color: 'bg-green-100 text-green-700' },
    'intermediate': { label: 'Intermédiaire', color: 'bg-yellow-100 text-yellow-700' },
    'advanced': { label: 'Avancé', color: 'bg-red-100 text-red-700' }
  };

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
        .eq('is_published', true)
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
        tip.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        tip.tags?.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(tip => tip.category === categoryFilter);
    }

    setFilteredTips(filtered);
  };

  const incrementViews = async (tipId: string) => {
    try {
      const { error } = await supabase.rpc('increment_tips_views', {
        tip_id: tipId
      });
      if (error) throw error;
    } catch (error) {
    }
  };

  const markHelpful = async (tipId: string) => {
    try {
      const { error } = await supabase.rpc('increment_tips_helpful', {
        tip_id: tipId
      });
      if (error) throw error;

      setTips(tips.map(tip =>
        tip.id === tipId ? { ...tip, helpful_count: tip.helpful_count + 1 } : tip
      ));
    } catch (error) {
    }
  };

  const openTipDetail = (tip: Tip) => {
    setSelectedTip(tip);
    incrementViews(tip.id);
  };

  const getCategoryColor = (category: string) => {
    const cat = categories.find(c => c.value === category);
    return cat?.color || 'gray';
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
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
        <div className="flex items-center gap-3 mb-2">
          <Lightbulb className="text-yellow-300" size={32} />
          <h1 className="text-2xl font-bold">Astuces & Conseils</h1>
        </div>
        <p className="text-blue-100">
          Découvrez nos meilleurs conseils pour optimiser votre utilisation de la plateforme
        </p>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher une astuce..."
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
          const difficulty = difficultyLevels[tip.difficulty_level] || difficultyLevels['beginner'];

          return (
            <div
              key={tip.id}
              onClick={() => openTipDetail(tip)}
              className="bg-white rounded-lg border border-gray-200 p-5 hover:shadow-lg transition-shadow cursor-pointer group"
            >
              <div className="flex items-start justify-between mb-3">
                <div className={`p-2 bg-${category?.color}-100 rounded-lg`}>
                  <Lightbulb className={`text-${category?.color}-600`} size={20} />
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${difficulty.color}`}>
                  {difficulty.label}
                </span>
              </div>

              <h3 className="font-semibold text-gray-900 mb-2 group-hover:text-blue-600 transition-colors line-clamp-2">
                {tip.title}
              </h3>

              <p className="text-sm text-gray-600 mb-4 line-clamp-3">
                {tip.content.replace(/<[^>]*>/g, '').substring(0, 150)}...
              </p>

              <div className="flex items-center justify-between pt-3 border-t border-gray-100">
                <div className="flex items-center gap-3 text-xs text-gray-500">
                  <span className="flex items-center gap-1">
                    <Eye size={14} />
                    {tip.views_count}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp size={14} />
                    {tip.helpful_count}
                  </span>
                </div>
                {tip.tags && tip.tags.length > 0 && (
                  <div className="flex items-center gap-1">
                    <Tag size={14} className="text-gray-400" />
                    <span className="text-xs text-gray-500">{tip.tags.length}</span>
                  </div>
                )}
              </div>

              {category && (
                <div className="mt-3">
                  <span className={`text-xs px-2 py-1 bg-${category.color}-50 text-${category.color}-700 rounded-full`}>
                    {category.label}
                  </span>
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredTips.length === 0 && (
        <div className="text-center py-12">
          <BookOpen className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500">Aucune astuce trouvée</p>
        </div>
      )}

      {selectedTip && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <Lightbulb className="text-blue-600" size={24} />
                <h2 className="text-xl font-bold text-gray-900">{selectedTip.title}</h2>
              </div>
              <button
                onClick={() => setSelectedTip(null)}
                className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div className="flex items-center gap-2 flex-wrap">
                <span className={`text-xs px-3 py-1 rounded-full ${difficultyLevels[selectedTip.difficulty_level]?.color || difficultyLevels['beginner'].color}`}>
                  {difficultyLevels[selectedTip.difficulty_level]?.label || 'Débutant'}
                </span>
                {selectedTip.category && (
                  <span className={`text-xs px-3 py-1 bg-${getCategoryColor(selectedTip.category)}-50 text-${getCategoryColor(selectedTip.category)}-700 rounded-full`}>
                    {categories.find(c => c.value === selectedTip.category)?.label}
                  </span>
                )}
              </div>

              <div
                className="prose prose-sm max-w-none text-gray-700"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(selectedTip.content) }}
              />

              {selectedTip.tags && selectedTip.tags.length > 0 && (
                <div className="pt-4 border-t border-gray-200">
                  <div className="flex items-center gap-2 flex-wrap">
                    <Tag size={16} className="text-gray-400" />
                    {selectedTip.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="text-xs px-2 py-1 bg-gray-100 text-gray-700 rounded"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex items-center justify-between pt-4 border-t border-gray-200">
                <div className="flex items-center gap-4 text-sm text-gray-500">
                  <span className="flex items-center gap-1">
                    <Eye size={16} />
                    {selectedTip.views_count} vues
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp size={16} />
                    {selectedTip.helpful_count} utiles
                  </span>
                </div>
                <button
                  onClick={() => markHelpful(selectedTip.id)}
                  className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
                >
                  <ThumbsUp size={16} />
                  Utile
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
