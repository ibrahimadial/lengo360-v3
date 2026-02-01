import { Calendar, User, ArrowLeft, Clock, Share2, Facebook, Twitter, Linkedin, Tag } from 'lucide-react';
import { useState, useEffect } from 'react';
import { useNavigate } from '../hooks/useNavigate';
import Header from '../components/landing/Header';
import Footer from '../components/landing/Footer';
import { supabase } from '../lib/supabase';
import { sanitizeHtml } from '../utils/sanitize';
import TrackingScripts from '../components/analytics/TrackingScripts';

interface BlogArticle {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  category: string;
  tags: string[];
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
}

export default function BlogDetail() {
  const navigate = useNavigate();
  const [article, setArticle] = useState<BlogArticle | null>(null);
  const [category, setCategory] = useState<BlogCategory | null>(null);
  const [relatedArticles, setRelatedArticles] = useState<BlogArticle[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const slug = window.location.pathname.split('/blog/')[1];
    if (slug) {
      loadArticle(slug);
    }
  }, []);

  const loadArticle = async (slug: string) => {
    try {
      const { data: articleData, error: articleError } = await supabase
        .from('blog_articles')
        .select('*')
        .eq('slug', slug)
        .eq('status', 'published')
        .maybeSingle();

      if (articleError) throw articleError;

      if (articleData) {
        setArticle(articleData);

        await supabase
          .from('blog_articles')
          .update({ views_count: articleData.views_count + 1 })
          .eq('id', articleData.id);

        const { data: categoryData } = await supabase
          .from('blog_categories')
          .select('*')
          .eq('slug', articleData.category)
          .maybeSingle();

        if (categoryData) setCategory(categoryData);

        const { data: relatedData } = await supabase
          .from('blog_articles')
          .select('id, title, slug, category, featured_image')
          .eq('status', 'published')
          .eq('category', articleData.category)
          .neq('id', articleData.id)
          .limit(2);

        if (relatedData) setRelatedArticles(relatedData);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-50 flex items-center justify-center">
        <div className="text-center">
          <div className="w-12 h-12 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Chargement de l'article...</p>
        </div>
      </div>
    );
  }

  if (!article) {
    return (
      <div className="min-h-screen bg-gray-50">
        <Header />
        <main className="pt-32 pb-20">
          <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
            <h1 className="text-4xl font-bold text-gray-800 mb-4">Article non trouvé</h1>
            <p className="text-gray-600 mb-8">L'article que vous recherchez n'existe pas ou a été supprimé.</p>
            <button
              onClick={() => navigate('/blog')}
              className="bg-primary text-white px-6 py-3 rounded-lg font-semibold hover:bg-orange-600 transition-colors"
            >
              Retour au blog
            </button>
          </div>
        </main>
        <Footer />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <TrackingScripts />
      <Header />

      <main className="pt-32 pb-20">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
          <button
            onClick={() => navigate('/blog')}
            className="flex items-center gap-2 text-primary hover:text-orange-600 font-semibold mb-8 transition-colors group"
          >
            <ArrowLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            Retour au blog
          </button>

          <article className="bg-white rounded-2xl shadow-xl overflow-hidden">
            <div className="relative h-96 overflow-hidden">
              <img
                src={article.featured_image || 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg'}
                alt={article.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/30 to-transparent"></div>
              <div className="absolute bottom-8 left-8 right-8">
                <span className="px-4 py-1.5 bg-primary text-white text-sm font-bold rounded-full shadow-lg inline-block mb-4">
                  {category?.name || article.category}
                </span>
                <h1 className="text-4xl md:text-5xl font-bold text-white mb-4 leading-tight">
                  {article.title}
                </h1>
              </div>
            </div>

            <div className="p-8 md:p-12">
              <div className="flex flex-wrap items-center gap-6 text-gray-600 mb-8 pb-8 border-b border-gray-200">
                <div className="flex items-center gap-2">
                  <User size={18} className="text-primary" />
                  <span className="font-medium">{article.author_name}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Calendar size={18} className="text-primary" />
                  <span>{formatDate(article.published_at)}</span>
                </div>
                <div className="flex items-center gap-2">
                  <Clock size={18} className="text-primary" />
                  <span>{article.read_time} de lecture</span>
                </div>
              </div>

              <div className="flex items-center justify-between mb-8 pb-8 border-b border-gray-200">
                <h3 className="text-lg font-bold text-dark">Partager cet article</h3>
                <div className="flex items-center gap-3">
                  <button className="p-3 bg-blue-600 text-white rounded-full hover:bg-blue-700 transition-colors">
                    <Facebook size={18} />
                  </button>
                  <button className="p-3 bg-sky-500 text-white rounded-full hover:bg-sky-600 transition-colors">
                    <Twitter size={18} />
                  </button>
                  <button className="p-3 bg-blue-700 text-white rounded-full hover:bg-blue-800 transition-colors">
                    <Linkedin size={18} />
                  </button>
                  <button className="p-3 bg-gray-200 text-gray-700 rounded-full hover:bg-gray-300 transition-colors">
                    <Share2 size={18} />
                  </button>
                </div>
              </div>

              <div
                className="prose prose-lg max-w-none"
                dangerouslySetInnerHTML={{ __html: sanitizeHtml(article.content) }}
                style={{
                  lineHeight: '1.8'
                }}
              />

              {article.tags && article.tags.length > 0 && (
                <div className="mt-12 pt-8 border-t border-gray-200">
                  <div className="flex items-center gap-4 mb-4">
                    <Tag className="text-primary" size={20} />
                    <h3 className="text-lg font-bold text-dark">Tags</h3>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {article.tags.map((tag, index) => (
                      <span
                        key={index}
                        className="px-4 py-2 bg-gray-100 text-gray-700 rounded-full text-sm font-medium hover:bg-primary hover:text-white transition-colors cursor-pointer"
                      >
                        {tag}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </article>

          {relatedArticles.length > 0 && (
            <div className="mt-16">
              <h2 className="text-3xl font-bold text-dark mb-8">Articles similaires</h2>
              <div className="grid md:grid-cols-2 gap-8">
                {relatedArticles.map((related) => (
                  <a
                    key={related.id}
                    href={`/blog/${related.slug}`}
                    className="bg-white rounded-2xl overflow-hidden shadow-lg border border-gray-100 hover:shadow-2xl hover:border-primary transition-all duration-300 transform hover:-translate-y-2 cursor-pointer group"
                  >
                    <div className="relative h-48 overflow-hidden">
                      <img
                        src={related.featured_image || 'https://images.pexels.com/photos/3184292/pexels-photo-3184292.jpeg'}
                        alt={related.title}
                        className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-110"
                      />
                      <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="absolute top-4 left-4">
                        <span className="px-4 py-1.5 bg-primary text-white text-sm font-bold rounded-full shadow-lg">
                          {category?.name || related.category}
                        </span>
                      </div>
                    </div>
                    <div className="p-6">
                      <h3 className="text-xl font-bold text-dark group-hover:text-primary transition-colors">
                        {related.title}
                      </h3>
                    </div>
                  </a>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>

      <Footer />

      <style>{`
        .prose h2 {
          font-size: 1.75rem;
          font-weight: 700;
          color: #1a1a1a;
          margin-top: 2rem;
          margin-bottom: 1rem;
        }
        .prose p {
          color: #4b5563;
          margin-bottom: 1.5rem;
        }
        .prose ul {
          list-style-type: disc;
          padding-left: 1.5rem;
          margin-bottom: 1.5rem;
          color: #4b5563;
        }
        .prose li {
          margin-bottom: 0.5rem;
        }
      `}</style>
    </div>
  );
}
