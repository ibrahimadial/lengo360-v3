import { Calendar, User, ArrowRight, TrendingUp, BookOpen, Lightbulb, Search, Tag, ChevronLeft, ChevronRight } from 'lucide-react';
import { useState, useEffect } from 'react';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import TrackingScripts from '../components/analytics/TrackingScripts';
import { supabase } from '../lib/supabase';
import { useSEO } from '../hooks/useSEO';

interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  category: string;
  author_name: string;
  featured_image: string;
  published_at: string;
  read_time: string;
  views_count: number;
}

interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  article_count: number;
}

export default function Blog() {
  useSEO('/blog');

  const [currentPage, setCurrentPage] = useState(1);
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');

  const articlesPerPage = 9;

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    setLoading(true);
    await Promise.all([loadArticles(), loadCategories()]);
    setLoading(false);
  };

  const loadArticles = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_articles')
        .select('id, title, slug, excerpt, category, author_name, featured_image, published_at, read_time, views_count')
        .eq('status', 'published')
        .order('published_at', { ascending: false });

      if (error) throw error;
      setArticles(data || []);
    } catch (error) {
    }
  };

  const loadCategories = async () => {
    try {
      const { data, error } = await supabase
        .from('blog_categories')
        .select('*')
        .order('name');

      if (error) throw error;
      setCategories(data || []);
    } catch (error) {
    }
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         article.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'all' || article.category === selectedCategory;
    return matchesSearch && matchesCategory;
  });

  const totalPages = Math.ceil(filteredArticles.length / articlesPerPage);
  const startIndex = (currentPage - 1) * articlesPerPage;
  const paginatedArticles = filteredArticles.slice(startIndex, startIndex + articlesPerPage);

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  const getCategoryName = (slug: string) => {
    const category = categories.find(c => c.slug === slug);
    return category?.name || slug;
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <TrackingScripts />
      <Header />

      <main className="pt-32 pb-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-16 animate-fade-in">
            <h1 className="text-5xl md:text-6xl font-bold text-dark mb-6">
              Notre <span className="text-primary">Blog</span>
            </h1>
            <p className="text-xl text-gray-600 max-w-3xl mx-auto">
              Conseils, guides et actualités pour optimiser la gestion de votre entreprise
            </p>
          </div>

          <div className="flex flex-col lg:flex-row gap-8">
            <aside className="lg:w-80 space-y-6">
              <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <Search className="text-primary" size={20} />
                  <h3 className="text-lg font-bold text-dark">Rechercher</h3>
                </div>
                <input
                  type="text"
                  placeholder="Rechercher un article..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full px-4 py-3 rounded-xl border-2 border-gray-200 focus:border-primary focus:outline-none transition-colors"
                />
              </div>

              <div className="bg-white rounded-2xl p-6 shadow-md border border-gray-100">
                <div className="flex items-center gap-2 mb-4">
                  <Tag className="text-primary" size={20} />
                  <h3 className="text-lg font-bold text-dark">Catégories</h3>
                </div>
                <div className="space-y-2">
                  <button
                    onClick={() => setSelectedCategory('all')}
                    className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors text-left group ${
                      selectedCategory === 'all' ? 'bg-primary text-white' : 'hover:bg-orange-50'
                    }`}
                  >
                    <span className={`font-medium ${
                      selectedCategory === 'all' ? 'text-white' : 'text-gray-700 group-hover:text-primary'
                    }`}>
                      Toutes
                    </span>
                    <span className={`text-sm px-2 py-1 rounded-full transition-colors ${
                      selectedCategory === 'all'
                        ? 'bg-white text-primary'
                        : 'bg-gray-100 group-hover:bg-primary group-hover:text-white'
                    }`}>
                      {articles.length}
                    </span>
                  </button>
                  {categories.map((category) => (
                    <button
                      key={category.id}
                      onClick={() => setSelectedCategory(category.slug)}
                      className={`w-full flex items-center justify-between px-4 py-3 rounded-lg transition-colors text-left group ${
                        selectedCategory === category.slug ? 'bg-primary text-white' : 'hover:bg-orange-50'
                      }`}
                    >
                      <span className={`font-medium ${
                        selectedCategory === category.slug ? 'text-white' : 'text-gray-700 group-hover:text-primary'
                      }`}>
                        {category.name}
                      </span>
                      <span className={`text-sm px-2 py-1 rounded-full transition-colors ${
                        selectedCategory === category.slug
                          ? 'bg-white text-primary'
                          : 'bg-gray-100 group-hover:bg-primary group-hover:text-white'
                      }`}>
                        {category.article_count}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

            </aside>

            <div className="flex-1">
              {loading ? (
                <div className="text-center py-12">
                  <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
                  <p className="text-gray-600">Chargement des articles...</p>
                </div>
              ) : paginatedArticles.length === 0 ? (
                <div className="bg-white rounded-2xl shadow-md border border-gray-100 p-12 text-center">
                  <BookOpen className="mx-auto text-gray-400 mb-4" size={48} />
                  <p className="text-gray-600 text-lg">Aucun article trouvé</p>
                </div>
              ) : (
                <>
              <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8 mb-12 animate-slide-up">
                {paginatedArticles.map((article, index) => (
                  <article
                    key={article.id}
                    className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-100 hover:shadow-2xl hover:border-primary transition-all duration-300 transform hover:-translate-y-2 cursor-pointer group"
                    style={{ animationDelay: `${index * 0.1}s` }}
                  >
                    <div className="relative h-56 overflow-hidden">
                      <img
                        src={article.featured_image || 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg'}
                        alt={article.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="absolute top-4 left-4">
                        <span className="px-4 py-1.5 bg-primary text-white text-sm font-bold rounded-full shadow-lg">
                          {getCategoryName(article.category)}
                        </span>
                      </div>
                    </div>

                    <div className="p-6">
                      <div className="flex items-center gap-4 text-sm text-gray-500 mb-4">
                        <div className="flex items-center gap-1.5">
                          <Calendar size={16} />
                          <span>{formatDate(article.published_at)}</span>
                        </div>
                        <span>•</span>
                        <span className="font-medium">{article.read_time}</span>
                      </div>

                      <h2 className="text-xl font-bold text-dark mb-3 group-hover:text-primary transition-colors line-clamp-2 leading-tight">
                        {article.title}
                      </h2>

                      <p className="text-base text-gray-600 mb-4 line-clamp-3 leading-relaxed">
                        {article.excerpt}
                      </p>

                      <div className="flex items-center justify-between pt-4 border-t border-gray-100">
                        <div className="flex items-center gap-2">
                          <User size={16} className="text-gray-400" />
                          <span className="text-sm font-medium text-gray-700">{article.author_name}</span>
                        </div>
                        <a
                          href={`/blog/${article.slug}`}
                          className="flex items-center gap-2 text-primary text-sm font-bold hover:gap-3 transition-all"
                        >
                          Lire plus
                          <ArrowRight size={16} />
                        </a>
                      </div>
                    </div>
                  </article>
                ))}
              </div>

              {totalPages > 1 && (
                <div className="flex items-center justify-center gap-2">
                  <button
                    onClick={() => setCurrentPage(Math.max(1, currentPage - 1))}
                    disabled={currentPage === 1}
                    className="p-2 rounded-lg bg-white border-2 border-gray-200 text-gray-600 hover:border-primary hover:text-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft size={20} />
                  </button>

                  {Array.from({ length: Math.min(5, totalPages) }, (_, i) => {
                    let pageNumber;
                    if (totalPages <= 5) {
                      pageNumber = i + 1;
                    } else if (currentPage <= 3) {
                      pageNumber = i + 1;
                    } else if (currentPage >= totalPages - 2) {
                      pageNumber = totalPages - 4 + i;
                    } else {
                      pageNumber = currentPage - 2 + i;
                    }

                    return (
                      <button
                        key={pageNumber}
                        onClick={() => setCurrentPage(pageNumber)}
                        className={`w-10 h-10 rounded-lg font-semibold transition-all ${
                          currentPage === pageNumber
                            ? 'bg-primary text-white shadow-md'
                            : 'bg-white text-gray-600 border-2 border-gray-200 hover:border-primary hover:text-primary'
                        }`}
                      >
                        {pageNumber}
                      </button>
                    );
                  })}

                  <button
                    onClick={() => setCurrentPage(Math.min(totalPages, currentPage + 1))}
                    disabled={currentPage === totalPages}
                    className="p-2 rounded-lg bg-white border-2 border-gray-200 text-gray-600 hover:border-primary hover:text-primary transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    <ChevronRight size={20} />
                  </button>
                </div>
              )}
              </>
              )}
            </div>
          </div>
        </div>
      </main>

      <Footer />
    </div>
  );
}
