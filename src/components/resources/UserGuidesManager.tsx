import { useState, useEffect } from 'react';
import { BookOpen, Video, ChevronDown, ChevronUp, Search, ChevronLeft, ChevronRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function UserGuidesManager() {
  const [guides, setGuides] = useState<any[]>([]);
  const [filteredGuides, setFilteredGuides] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [expandedGuide, setExpandedGuide] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const guidesPerPage = 5;

  const categories = [
    { value: 'getting-started', label: 'Démarrage' },
    { value: 'clients', label: 'Gestion des clients' },
    { value: 'quotes', label: 'Devis & Factures' },
    { value: 'accounting', label: 'Comptabilité' },
    { value: 'products', label: 'Produits & Services' },
    { value: 'crm', label: 'CRM' },
    { value: 'partnerships', label: 'Partenariats' },
    { value: 'legal', label: 'Module Légal' },
    { value: 'settings', label: 'Paramètres' }
  ];

  useEffect(() => {
    fetchGuides();
  }, []);

  useEffect(() => {
    filterGuides();
    setCurrentPage(1);
  }, [guides, searchTerm, categoryFilter]);

  const fetchGuides = async () => {
    try {
      const { data, error } = await supabase
        .from('user_guides')
        .select('*')
        .eq('is_published', true)
        .order('order_index', { ascending: true });


      if (error) throw error;
      setGuides(data || []);
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const filterGuides = () => {
    let filtered = guides;

    if (searchTerm) {
      filtered = filtered.filter(g =>
        g.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        g.content.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (categoryFilter !== 'all') {
      filtered = filtered.filter(g => g.category === categoryFilter);
    }

    setFilteredGuides(filtered);
  };

  const toggleGuide = (guideId: string) => {
    setExpandedGuide(expandedGuide === guideId ? null : guideId);
  };

  const indexOfLastGuide = currentPage * guidesPerPage;
  const indexOfFirstGuide = indexOfLastGuide - guidesPerPage;
  const currentGuides = filteredGuides.slice(indexOfFirstGuide, indexOfLastGuide);
  const totalPages = Math.ceil(filteredGuides.length / guidesPerPage);

  const goToNextPage = () => {
    if (currentPage < totalPages) {
      setCurrentPage(currentPage + 1);
      setExpandedGuide(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToPreviousPage = () => {
    if (currentPage > 1) {
      setCurrentPage(currentPage - 1);
      setExpandedGuide(null);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const goToPage = (pageNumber: number) => {
    setCurrentPage(pageNumber);
    setExpandedGuide(null);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-500">Chargement des guides...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-100 rounded-lg flex-shrink-0">
            <BookOpen size={28} className="text-blue-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-xl font-bold text-gray-900 mb-2">Guide d'utilisation Lengo360</h3>
            <p className="text-gray-700 leading-relaxed">
              Documentation complète pour maîtriser toutes les fonctionnalités de la plateforme.
              Découvrez des tutoriels détaillés, des vidéos explicatives et des conseils pratiques.
            </p>
          </div>
        </div>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher dans les guides..."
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

      <div className="space-y-4">
        {currentGuides.map(guide => {
          const isExpanded = expandedGuide === guide.id;
          return (
            <div
              key={guide.id}
              className={`bg-white rounded-xl border-2 overflow-hidden transition-all duration-300 ${
                isExpanded
                  ? 'border-blue-300 shadow-lg'
                  : 'border-gray-200 hover:border-blue-200 hover:shadow-md'
              }`}
            >
              <button
                onClick={() => toggleGuide(guide.id)}
                className="w-full flex items-center justify-between p-6 hover:bg-gradient-to-r hover:from-blue-50 hover:to-transparent transition-colors"
              >
                <div className="flex items-center gap-4">
                  <div className={`p-3 rounded-xl transition-all ${
                    isExpanded
                      ? 'bg-gradient-to-br from-blue-100 to-cyan-100 shadow-md'
                      : 'bg-blue-50'
                  }`}>
                    <BookOpen size={24} className={isExpanded ? 'text-blue-600' : 'text-blue-500'} />
                  </div>
                  <div className="text-left">
                    <h4 className={`font-bold mb-1 transition-colors ${
                      isExpanded ? 'text-blue-900' : 'text-gray-900'
                    }`}>
                      {guide.title}
                    </h4>
                    <div className="flex items-center gap-2">
                      <span className={`text-sm px-3 py-1 rounded-full ${
                        isExpanded
                          ? 'bg-blue-100 text-blue-700 font-medium'
                          : 'bg-gray-100 text-gray-600'
                      }`}>
                        {categories.find(c => c.value === guide.category)?.label}
                      </span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {guide.video_url && (
                    <div className="flex items-center gap-2 px-3 py-1.5 bg-gradient-to-r from-purple-100 to-pink-100 rounded-full">
                      <Video size={16} className="text-purple-600" />
                      <span className="text-sm font-medium text-purple-700">Vidéo</span>
                    </div>
                  )}
                  <div className={`p-2 rounded-lg transition-colors ${
                    isExpanded ? 'bg-blue-100' : 'bg-gray-100'
                  }`}>
                    {isExpanded ? (
                      <ChevronUp size={20} className="text-blue-600" />
                    ) : (
                      <ChevronDown size={20} className="text-gray-500" />
                    )}
                  </div>
                </div>
              </button>

              {isExpanded && (
                <div className="px-6 pb-6 pt-2 border-t-2 border-blue-100 bg-gradient-to-b from-blue-50 to-white">
                  <div className="mt-4 prose prose-sm max-w-none">
                    <div className="whitespace-pre-wrap text-gray-700 leading-relaxed bg-white rounded-lg p-6 border border-gray-200">
                      {guide.content}
                    </div>
                  </div>

                  {guide.video_url && (
                    <div className="mt-6">
                      <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-xl p-4 border border-purple-200">
                        <div className="flex items-center gap-2 mb-3">
                          <Video size={20} className="text-purple-600" />
                          <h5 className="font-bold text-gray-900">Tutoriel Vidéo</h5>
                        </div>
                        <div className="aspect-video bg-gray-900 rounded-lg overflow-hidden shadow-lg">
                          <iframe
                            src={guide.video_url}
                            className="w-full h-full"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                            allowFullScreen
                          />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {filteredGuides.length > 0 && totalPages > 1 && (
        <div className="flex items-center justify-between border-t-2 border-gray-200 pt-6">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-600">
              Affichage de {indexOfFirstGuide + 1} à {Math.min(indexOfLastGuide, filteredGuides.length)} sur {filteredGuides.length} guides
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={goToPreviousPage}
              disabled={currentPage === 1}
              className={`p-2 rounded-lg border transition-colors ${
                currentPage === 1
                  ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
              }`}
            >
              <ChevronLeft size={20} />
            </button>

            <div className="flex gap-1">
              {Array.from({ length: totalPages }, (_, i) => i + 1).map(pageNum => (
                <button
                  key={pageNum}
                  onClick={() => goToPage(pageNum)}
                  className={`px-4 py-2 rounded-lg font-medium transition-all ${
                    currentPage === pageNum
                      ? 'bg-gradient-to-r from-blue-600 to-cyan-600 text-white shadow-md'
                      : 'bg-white border border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
                  }`}
                >
                  {pageNum}
                </button>
              ))}
            </div>

            <button
              onClick={goToNextPage}
              disabled={currentPage === totalPages}
              className={`p-2 rounded-lg border transition-colors ${
                currentPage === totalPages
                  ? 'border-gray-200 text-gray-400 cursor-not-allowed'
                  : 'border-gray-300 text-gray-700 hover:bg-gray-50 hover:border-gray-400'
              }`}
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>
      )}

      {filteredGuides.length === 0 && (
        <div className="text-center py-16 bg-gradient-to-br from-gray-50 to-blue-50 rounded-xl border-2 border-gray-200">
          <div className="w-20 h-20 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <BookOpen size={40} className="text-gray-400" />
          </div>
          <h4 className="text-lg font-bold text-gray-900 mb-2">Aucun guide trouvé</h4>
          <p className="text-gray-600 mb-4">Essayez de modifier vos critères de recherche</p>
          <button
            onClick={() => {
              setSearchTerm('');
              setCategoryFilter('all');
            }}
            className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            Réinitialiser les filtres
          </button>
        </div>
      )}
    </div>
  );
}
