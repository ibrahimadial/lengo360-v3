import { useState, useEffect } from 'react';
import { Lightbulb, Search, Tag } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function TipsAdviceManager() {
  const [tips, setTips] = useState<any[]>([]);
  const [filteredTips, setFilteredTips] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [selectedTip, setSelectedTip] = useState<any>(null);

  const categories = [
    { value: 'productivity', label: 'Productivité', color: 'blue' },
    { value: 'finance', label: 'Finance', color: 'green' },
    { value: 'sales', label: 'Ventes', color: 'purple' },
    { value: 'management', label: 'Gestion', color: 'orange' },
    { value: 'legal', label: 'Juridique', color: 'red' },
    { value: 'marketing', label: 'Marketing', color: 'pink' },
    { value: 'customer-service', label: 'Service Client', color: 'indigo' },
    { value: 'best-practices', label: 'Bonnes Pratiques', color: 'teal' }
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
      filtered = filtered.filter(t =>
        t.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        t.tags?.some((tag: string) => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(t => t.category === categoryFilter);
    }

    setFilteredTips(filtered);
  };

  const getCategoryColor = (category: string) => {
    const cat = categories.find(c => c.value === category);
    return cat?.color || 'gray';
  };

  const getCategoryLabel = (category: string) => {
    const cat = categories.find(c => c.value === category);
    return cat?.label || category;
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h3 className="text-xl font-bold text-gray-900">Astuces & Conseils</h3>
        <p className="text-gray-600 mt-1">Découvrez des conseils pratiques pour optimiser votre activité</p>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher une astuce..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
        >
          <option value="all">Toutes les catégories</option>
          {categories.map(cat => (
            <option key={cat.value} value={cat.value}>{cat.label}</option>
          ))}
        </select>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {filteredTips.map(tip => (
          <div
            key={tip.id}
            className="bg-white rounded-xl border border-gray-200 p-6 hover:shadow-lg transition-all cursor-pointer"
            onClick={() => setSelectedTip(tip)}
          >
            <div className="flex items-start gap-3 mb-4">
              <div className={`p-2 bg-${getCategoryColor(tip.category)}-100 rounded-lg`}>
                <Lightbulb size={20} className={`text-${getCategoryColor(tip.category)}-600`} />
              </div>
              <div className="flex-1">
                <span className={`text-xs font-medium px-2 py-1 bg-${getCategoryColor(tip.category)}-100 text-${getCategoryColor(tip.category)}-700 rounded-full`}>
                  {getCategoryLabel(tip.category)}
                </span>
              </div>
            </div>

            <h4 className="font-semibold text-gray-900 mb-2">{tip.title}</h4>
            <p className="text-sm text-gray-600 line-clamp-3">{tip.content}</p>

            {tip.tags && tip.tags.length > 0 && (
              <div className="flex flex-wrap gap-2 mt-4 pt-4 border-t border-gray-100">
                {tip.tags.slice(0, 3).map((tag: string, index: number) => (
                  <span key={index} className="flex items-center gap-1 text-xs text-gray-500">
                    <Tag size={12} />
                    {tag}
                  </span>
                ))}
                {tip.tags.length > 3 && (
                  <span className="text-xs text-gray-400">+{tip.tags.length - 3}</span>
                )}
              </div>
            )}
          </div>
        ))}
      </div>

      {filteredTips.length === 0 && (
        <div className="text-center py-12 bg-gray-50 rounded-xl">
          <Lightbulb size={48} className="mx-auto text-gray-400 mb-3" />
          <p className="text-gray-600">Aucune astuce trouvée</p>
          <p className="text-sm text-gray-500 mt-1">Essayez de modifier vos critères de recherche</p>
        </div>
      )}

      {selectedTip && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className={`p-6 bg-${getCategoryColor(selectedTip.category)}-50 border-b border-${getCategoryColor(selectedTip.category)}-100`}>
              <div className="flex items-start gap-4">
                <div className={`p-3 bg-${getCategoryColor(selectedTip.category)}-100 rounded-lg`}>
                  <Lightbulb size={24} className={`text-${getCategoryColor(selectedTip.category)}-600`} />
                </div>
                <div className="flex-1">
                  <span className={`text-xs font-medium px-2 py-1 bg-${getCategoryColor(selectedTip.category)}-100 text-${getCategoryColor(selectedTip.category)}-700 rounded-full`}>
                    {getCategoryLabel(selectedTip.category)}
                  </span>
                  <h3 className="text-xl font-bold text-gray-900 mt-2">{selectedTip.title}</h3>
                </div>
                <button
                  onClick={() => setSelectedTip(null)}
                  className="p-2 hover:bg-white rounded-lg transition-colors"
                >
                  ✕
                </button>
              </div>
            </div>

            <div className="p-6 overflow-y-auto flex-1">
              <div className="prose prose-sm max-w-none">
                <div className="whitespace-pre-wrap text-gray-700">{selectedTip.content}</div>
              </div>

              {selectedTip.tags && selectedTip.tags.length > 0 && (
                <div className="mt-6 pt-6 border-t border-gray-200">
                  <h4 className="text-sm font-medium text-gray-700 mb-3">Tags</h4>
                  <div className="flex flex-wrap gap-2">
                    {selectedTip.tags.map((tag: string, index: number) => (
                      <span
                        key={index}
                        className="flex items-center gap-1 px-3 py-1 bg-gray-100 text-gray-700 rounded-full text-sm"
                      >
                        <Tag size={14} />
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="p-6 border-t border-gray-200">
              <button
                onClick={() => setSelectedTip(null)}
                className="w-full px-4 py-2 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg font-medium"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
