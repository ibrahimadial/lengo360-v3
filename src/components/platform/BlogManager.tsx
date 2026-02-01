import { useState, useEffect, useRef } from 'react';
import { Plus, Edit, Trash2, Eye, EyeOff, FileText, Calendar, Tag, Search, Filter, BookOpen, Save, X, Upload, Image as ImageIcon, Sparkles, Send, CheckSquare, Square } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import HTMLEditor from '../common/HTMLEditor';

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
  status: 'draft' | 'published' | 'archived';
  published_at: string | null;
  read_time: string;
  views_count: number;
  created_at: string;
  updated_at: string;
}

interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  article_count: number;
}

export default function BlogManager() {
  const [articles, setArticles] = useState<BlogArticle[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingArticle, setEditingArticle] = useState<BlogArticle | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [categoryFilter, setCategoryFilter] = useState<string>('all');
  const [uploadingImage, setUploadingImage] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [showAiAssistant, setShowAiAssistant] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLoading, setAiLoading] = useState(false);
  const [aiMessages, setAiMessages] = useState<Array<{role: 'user' | 'assistant', content: string}>>([]);
  const [selectedArticles, setSelectedArticles] = useState<string[]>([]);

  const [formData, setFormData] = useState({
    title: '',
    slug: '',
    excerpt: '',
    content: '',
    category: '',
    tags: '',
    author_name: '',
    featured_image: '',
    status: 'draft' as 'draft' | 'published' | 'archived',
    read_time: '5 min'
  });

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
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      setArticles(data || []);
    } catch (error) {
      alert('Erreur lors du chargement des articles');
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

  const generateSlug = (title: string) => {
    return title
      .toLowerCase()
      .replace(/[àáâãäå]/g, 'a')
      .replace(/[èéêë]/g, 'e')
      .replace(/[ìíîï]/g, 'i')
      .replace(/[òóôõö]/g, 'o')
      .replace(/[ùúûü]/g, 'u')
      .replace(/[ç]/g, 'c')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '');
  };

  const handleTitleChange = (title: string) => {
    setFormData({
      ...formData,
      title,
      slug: generateSlug(title)
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();


    try {
      const articleData = {
        title: formData.title,
        slug: formData.slug,
        excerpt: formData.excerpt,
        content: formData.content,
        category: formData.category,
        tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
        author_name: formData.author_name,
        featured_image: formData.featured_image,
        status: formData.status,
        read_time: formData.read_time,
        published_at: formData.status === 'published' ? new Date().toISOString() : null,
        updated_at: new Date().toISOString()
      };


      if (editingArticle) {
        const { data, error } = await supabase
          .from('blog_articles')
          .update(articleData)
          .eq('id', editingArticle.id)
          .select();

        if (error) {
          throw error;
        }
      } else {
        const { error } = await supabase
          .from('blog_articles')
          .insert([articleData]);

        if (error) throw error;
      }

      setShowForm(false);
      setEditingArticle(null);
      resetForm();
      loadArticles();
      alert('Article enregistré avec succès !');
    } catch (error: any) {
      alert('Erreur lors de l\'enregistrement de l\'article: ' + (error.message || 'Erreur inconnue'));
    }
  };

  const handleEdit = (article: BlogArticle) => {
    setEditingArticle(article);
    setFormData({
      title: article.title,
      slug: article.slug,
      excerpt: article.excerpt,
      content: article.content,
      category: article.category,
      tags: article.tags.join(', '),
      author_name: article.author_name,
      featured_image: article.featured_image,
      status: article.status,
      read_time: article.read_time
    });
    setShowForm(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cet article ?')) return;

    try {
      const { error } = await supabase
        .from('blog_articles')
        .delete()
        .eq('id', id);

      if (error) throw error;

      loadArticles();
      alert('Article supprimé avec succès');
    } catch (error: any) {
      alert('Erreur lors de la suppression de l\'article: ' + (error.message || 'Erreur inconnue'));
    }
  };

  const handleStatusChange = async (id: string, newStatus: 'draft' | 'published' | 'archived') => {
    try {
      const { error } = await supabase
        .from('blog_articles')
        .update({
          status: newStatus,
          published_at: newStatus === 'published' ? new Date().toISOString() : null
        })
        .eq('id', id);

      if (error) throw error;

      loadArticles();
      alert('Statut mis à jour avec succès');
    } catch (error: any) {
      alert('Erreur lors de la mise à jour du statut: ' + (error.message || 'Erreur inconnue'));
    }
  };

  const handleAiAssist = async () => {
    if (!aiPrompt.trim()) return;

    setAiLoading(true);
    const userMessage = { role: 'user' as const, content: aiPrompt };
    setAiMessages([...aiMessages, userMessage]);
    setAiPrompt('');

    try {
      const adminId = localStorage.getItem('platform_admin_id');
      const systemPrompt = `Tu es Yiri AI, un assistant de rédaction pour articles de blog.
      Tu aides à créer du contenu professionnel, engageant et optimisé SEO.
      Contexte actuel de l'article:
      - Titre: ${formData.title || 'Non défini'}
      - Catégorie: ${formData.category || 'Non définie'}
      - Extrait: ${formData.excerpt || 'Non défini'}

      Fournis des réponses concises, pratiques et directement utilisables dans l'article.`;

      const messages = [
        { role: 'system', content: systemPrompt },
        ...aiMessages,
        userMessage
      ];

      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/yiri-ai-chat`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          messages,
          companyId: 'platform-admin',
          userId: adminId || 'anonymous',
          context: 'blog_writing'
        })
      });

      const result = await response.json();

      if (!response.ok) {
        throw new Error(result.error || 'Erreur lors de la génération du contenu');
      }

      const assistantMessage = { role: 'assistant' as const, content: result.response };
      setAiMessages([...aiMessages, userMessage, assistantMessage]);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la communication avec Yiri AI');
    } finally {
      setAiLoading(false);
    }
  };

  const insertAiContent = (content: string) => {
    const htmlContent = content
      .split('\n')
      .map(line => {
        if (line.trim().startsWith('###')) {
          return `<h3>${line.replace(/^###\s*/, '')}</h3>`;
        } else if (line.trim().startsWith('##')) {
          return `<h2>${line.replace(/^##\s*/, '')}</h2>`;
        } else if (line.trim().startsWith('#')) {
          return `<h1>${line.replace(/^#\s*/, '')}</h1>`;
        } else if (line.trim().startsWith('- ') || line.trim().startsWith('* ')) {
          return `<li>${line.replace(/^[-*]\s*/, '')}</li>`;
        } else if (line.trim() === '') {
          return '<br/>';
        } else {
          return `<p>${line}</p>`;
        }
      })
      .join('');

    const currentContent = formData.content || '';
    const newContent = currentContent + (currentContent ? '<br/><br/>' : '') + htmlContent;

    setFormData({ ...formData, content: newContent });
  };

  const clearAiChat = () => {
    setAiMessages([]);
  };

  const handleImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      alert('Veuillez sélectionner une image');
      return;
    }

    if (file.size > 5 * 1024 * 1024) {
      alert('L\'image ne doit pas dépasser 5 MB');
      return;
    }

    setUploadingImage(true);

    try {
      const fileExt = file.name.split('.').pop();
      const fileName = `${Math.random().toString(36).substring(2)}-${Date.now()}.${fileExt}`;
      const filePath = `blog/${fileName}`;

      const { data, error: uploadError } = await supabase.storage
        .from('company-assets')
        .upload(filePath, file, {
          cacheControl: '3600',
          upsert: false
        });

      if (uploadError) {
        throw uploadError;
      }

      const { data: { publicUrl } } = supabase.storage
        .from('company-assets')
        .getPublicUrl(filePath);

      setFormData({ ...formData, featured_image: publicUrl });
      alert('Image téléchargée avec succès !');
    } catch (error: any) {
      const errorMessage = error?.message || 'Erreur inconnue';
      alert(`Erreur lors du téléchargement de l'image: ${errorMessage}`);
    } finally {
      setUploadingImage(false);
    }
  };

  const resetForm = () => {
    setFormData({
      title: '',
      slug: '',
      excerpt: '',
      content: '',
      category: '',
      tags: '',
      author_name: '',
      featured_image: '',
      status: 'draft',
      read_time: '5 min'
    });
  };

  const handleSelectAll = () => {
    if (selectedArticles.length === filteredArticles.length) {
      setSelectedArticles([]);
    } else {
      setSelectedArticles(filteredArticles.map(a => a.id));
    }
  };

  const handleSelectArticle = (articleId: string) => {
    setSelectedArticles(prev =>
      prev.includes(articleId)
        ? prev.filter(id => id !== articleId)
        : [...prev, articleId]
    );
  };

  const handleBulkDelete = async () => {
    if (selectedArticles.length === 0) return;

    if (!confirm(`Êtes-vous sûr de vouloir supprimer ${selectedArticles.length} article(s) ?`)) return;

    try {
      const { error } = await supabase
        .from('blog_articles')
        .delete()
        .in('id', selectedArticles);

      if (error) throw error;

      setSelectedArticles([]);
      loadArticles();
      alert('Articles supprimés avec succès');
    } catch (error: any) {
      alert('Erreur lors de la suppression des articles: ' + (error.message || 'Erreur inconnue'));
    }
  };

  const handleBulkStatusChange = async (newStatus: 'draft' | 'published' | 'archived') => {
    if (selectedArticles.length === 0) return;

    try {
      const { error } = await supabase
        .from('blog_articles')
        .update({
          status: newStatus,
          published_at: newStatus === 'published' ? new Date().toISOString() : null
        })
        .in('id', selectedArticles);

      if (error) throw error;

      setSelectedArticles([]);
      loadArticles();
      alert('Statut mis à jour avec succès');
    } catch (error: any) {
      alert('Erreur lors de la mise à jour du statut: ' + (error.message || 'Erreur inconnue'));
    }
  };

  const filteredArticles = articles.filter(article => {
    const matchesSearch = article.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         article.excerpt.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === 'all' || article.status === statusFilter;
    const matchesCategory = categoryFilter === 'all' || article.category === categoryFilter;
    return matchesSearch && matchesStatus && matchesCategory;
  });

  const stats = {
    total: articles.length,
    published: articles.filter(a => a.status === 'published').length,
    draft: articles.filter(a => a.status === 'draft').length,
    archived: articles.filter(a => a.status === 'archived').length
  };

  if (showForm) {
    return (
      <div className="p-8">
        <div className="max-w-4xl mx-auto">
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-2xl font-bold text-gray-800">
              {editingArticle ? 'Modifier l\'article' : 'Nouvel article'}
            </h2>
            <button
              onClick={() => {
                setShowForm(false);
                setEditingArticle(null);
                resetForm();
              }}
              className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-6">
            <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 space-y-6">
              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Titre *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => handleTitleChange(e.target.value)}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Slug (URL)
                </label>
                <input
                  type="text"
                  value={formData.slug}
                  onChange={(e) => setFormData({ ...formData, slug: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors bg-gray-50"
                  required
                />
                <p className="text-sm text-gray-500 mt-1">
                  URL: /blog/{formData.slug || 'slug-de-larticle'}
                </p>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Extrait *
                </label>
                <textarea
                  value={formData.excerpt}
                  onChange={(e) => setFormData({ ...formData, excerpt: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <label className="block text-sm font-semibold text-gray-700">
                    Contenu *
                  </label>
                  <button
                    type="button"
                    onClick={() => setShowAiAssistant(!showAiAssistant)}
                    className={`flex items-center gap-2 px-4 py-2 rounded-lg transition-all ${
                      showAiAssistant
                        ? 'bg-gradient-to-r from-purple-600 to-blue-600 text-white'
                        : 'bg-white border-2 border-purple-200 text-purple-600 hover:border-purple-400'
                    }`}
                  >
                    <Sparkles className="w-4 h-4" />
                    <span className="text-sm font-medium">
                      {showAiAssistant ? 'Masquer Yiri AI' : 'Yiri AI Assistant'}
                    </span>
                  </button>
                </div>

                <div className={`grid ${showAiAssistant ? 'grid-cols-2' : 'grid-cols-1'} gap-4`}>
                  <div>
                    <HTMLEditor
                      value={formData.content}
                      onChange={(value) => setFormData({ ...formData, content: value })}
                      placeholder="Rédigez le contenu de votre article..."
                      minHeight="400px"
                    />
                  </div>

                  {showAiAssistant && (
                    <div className="border-2 border-purple-200 rounded-lg bg-gradient-to-br from-purple-50 to-blue-50 flex flex-col">
                      <div className="p-4 border-b border-purple-200 bg-white/50">
                        <div className="flex items-center justify-between">
                          <div className="flex items-center gap-2">
                            <Sparkles className="w-5 h-5 text-purple-600" />
                            <h3 className="font-semibold text-purple-900">Yiri AI Assistant</h3>
                          </div>
                          {aiMessages.length > 0 && (
                            <button
                              type="button"
                              onClick={clearAiChat}
                              className="text-sm text-gray-500 hover:text-gray-700"
                            >
                              Effacer
                            </button>
                          )}
                        </div>
                        <p className="text-xs text-purple-600 mt-1">
                          Demandez de l'aide pour rédiger votre contenu
                        </p>
                      </div>

                      <div className="flex-1 overflow-y-auto p-4 space-y-3" style={{ maxHeight: '350px' }}>
                        {aiMessages.length === 0 ? (
                          <div className="text-center text-gray-500 text-sm py-8">
                            <Sparkles className="w-12 h-12 mx-auto mb-3 text-purple-300" />
                            <p>Posez une question pour commencer</p>
                            <p className="text-xs mt-2">Exemples:</p>
                            <div className="mt-2 space-y-1 text-left">
                              <p className="text-xs bg-white/50 rounded p-2">• Écris une introduction engageante</p>
                              <p className="text-xs bg-white/50 rounded p-2">• Propose 5 conseils pratiques</p>
                              <p className="text-xs bg-white/50 rounded p-2">• Améliore le style de cet extrait</p>
                            </div>
                          </div>
                        ) : (
                          aiMessages.map((msg, idx) => (
                            <div
                              key={idx}
                              className={`p-3 rounded-lg ${
                                msg.role === 'user'
                                  ? 'bg-blue-100 ml-8'
                                  : 'bg-white mr-8 shadow-sm'
                              }`}
                            >
                              <div className="flex items-start gap-2">
                                {msg.role === 'assistant' && (
                                  <Sparkles className="w-4 h-4 text-purple-600 mt-1 flex-shrink-0" />
                                )}
                                <div className="flex-1">
                                  <p className="text-sm text-gray-800 whitespace-pre-wrap">
                                    {msg.content}
                                  </p>
                                  {msg.role === 'assistant' && (
                                    <button
                                      type="button"
                                      onClick={() => insertAiContent(msg.content)}
                                      className="mt-2 text-xs text-purple-600 hover:text-purple-800 font-medium"
                                    >
                                      ↓ Insérer dans l'article
                                    </button>
                                  )}
                                </div>
                              </div>
                            </div>
                          ))
                        )}
                        {aiLoading && (
                          <div className="flex items-center gap-2 text-purple-600 p-3">
                            <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" />
                            <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.1s' }} />
                            <div className="w-2 h-2 bg-purple-600 rounded-full animate-bounce" style={{ animationDelay: '0.2s' }} />
                            <span className="text-sm ml-2">Yiri AI réfléchit...</span>
                          </div>
                        )}
                      </div>

                      <div className="p-3 border-t border-purple-200 bg-white/50">
                        <div className="flex gap-2">
                          <input
                            type="text"
                            value={aiPrompt}
                            onChange={(e) => setAiPrompt(e.target.value)}
                            onKeyPress={(e) => e.key === 'Enter' && !aiLoading && handleAiAssist()}
                            placeholder="Demandez à Yiri AI..."
                            className="flex-1 px-3 py-2 text-sm border border-purple-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-purple-500"
                            disabled={aiLoading}
                          />
                          <button
                            type="button"
                            onClick={handleAiAssist}
                            disabled={aiLoading || !aiPrompt.trim()}
                            className="px-4 py-2 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-lg hover:opacity-90 disabled:opacity-50 disabled:cursor-not-allowed transition-all"
                          >
                            <Send className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                <p className="text-sm text-gray-500 mt-1">
                  Utilisez l'éditeur pour formater votre contenu {showAiAssistant && '• Yiri AI peut vous aider à rédiger'}
                </p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Catégorie *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                    required
                  >
                    <option value="">Sélectionner...</option>
                    {categories.map(cat => (
                      <option key={cat.id} value={cat.slug}>{cat.name}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-semibold text-gray-700 mb-2">
                    Temps de lecture
                  </label>
                  <input
                    type="text"
                    value={formData.read_time}
                    onChange={(e) => setFormData({ ...formData, read_time: e.target.value })}
                    className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                    placeholder="5 min"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  placeholder="Gestion, Productivité, Stratégie"
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Auteur *
                </label>
                <input
                  type="text"
                  value={formData.author_name}
                  onChange={(e) => setFormData({ ...formData, author_name: e.target.value })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Image mise en avant
                </label>
                <div className="space-y-3">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleImageUpload}
                    className="hidden"
                  />

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploadingImage}
                      className="flex items-center gap-2 px-4 py-3 bg-blue-600 text-white rounded-lg font-semibold hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                    >
                      {uploadingImage ? (
                        <>
                          <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                          Téléchargement...
                        </>
                      ) : (
                        <>
                          <Upload size={20} />
                          Télécharger une image
                        </>
                      )}
                    </button>
                    <span className="text-sm text-gray-500">ou</span>
                    <input
                      type="url"
                      value={formData.featured_image}
                      onChange={(e) => setFormData({ ...formData, featured_image: e.target.value })}
                      placeholder="URL de l'image"
                      className="flex-1 px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                    />
                  </div>

                  {formData.featured_image && (
                    <div className="relative group">
                      <img
                        src={formData.featured_image}
                        alt="Aperçu"
                        className="w-full h-48 object-cover rounded-lg border-2 border-gray-200"
                      />
                      <button
                        type="button"
                        onClick={() => setFormData({ ...formData, featured_image: '' })}
                        className="absolute top-2 right-2 p-2 bg-red-600 text-white rounded-lg opacity-0 group-hover:opacity-100 transition-opacity"
                      >
                        <X size={16} />
                      </button>
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-sm font-semibold text-gray-700 mb-2">
                  Statut *
                </label>
                <select
                  value={formData.status}
                  onChange={(e) => setFormData({ ...formData, status: e.target.value as 'draft' | 'published' | 'archived' })}
                  className="w-full px-4 py-3 rounded-lg border-2 border-gray-200 focus:border-blue-500 focus:outline-none transition-colors"
                >
                  <option value="draft">Brouillon</option>
                  <option value="published">Publié</option>
                  <option value="archived">Archivé</option>
                </select>
              </div>
            </div>

            <div className="flex gap-4">
              <button
                type="submit"
                className="flex-1 bg-blue-600 text-white py-3 px-6 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center justify-center gap-2"
              >
                <Save size={20} />
                {editingArticle ? 'Mettre à jour' : 'Publier'}
              </button>
              <button
                type="button"
                onClick={() => {
                  setShowForm(false);
                  setEditingArticle(null);
                  resetForm();
                }}
                className="px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg font-semibold hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-8">
        <div>
          <h2 className="text-2xl font-bold text-gray-800">Gestion des articles</h2>
          <p className="text-gray-600">Créez et gérez les articles du blog</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-6 py-3 rounded-lg font-semibold hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvel article
        </button>
      </div>

      <div className="grid grid-cols-4 gap-6 mb-8">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <BookOpen className="text-blue-600" size={24} />
            <span className="text-3xl font-bold text-gray-800">{stats.total}</span>
          </div>
          <p className="text-gray-600 font-medium">Total articles</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <Eye className="text-green-600" size={24} />
            <span className="text-3xl font-bold text-gray-800">{stats.published}</span>
          </div>
          <p className="text-gray-600 font-medium">Publiés</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <FileText className="text-orange-600" size={24} />
            <span className="text-3xl font-bold text-gray-800">{stats.draft}</span>
          </div>
          <p className="text-gray-600 font-medium">Brouillons</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <EyeOff className="text-gray-600" size={24} />
            <span className="text-3xl font-bold text-gray-800">{stats.archived}</span>
          </div>
          <p className="text-gray-600 font-medium">Archivés</p>
        </div>
      </div>

      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
        <div className="flex flex-wrap gap-4">
          <div className="flex-1 min-w-[300px]">
            <div className="relative">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
              <input
                type="text"
                placeholder="Rechercher un article..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
              />
            </div>
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
          >
            <option value="all">Tous les statuts</option>
            <option value="published">Publiés</option>
            <option value="draft">Brouillons</option>
            <option value="archived">Archivés</option>
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-4 py-2 border-2 border-gray-200 rounded-lg focus:border-blue-500 focus:outline-none transition-colors"
          >
            <option value="all">Toutes les catégories</option>
            {categories.map(cat => (
              <option key={cat.id} value={cat.slug}>{cat.name}</option>
            ))}
          </select>
        </div>
      </div>

      {selectedArticles.length > 0 && (
        <div className="bg-blue-50 border-2 border-blue-200 rounded-xl p-4 mb-6 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <CheckSquare className="text-blue-600" size={20} />
            <span className="font-semibold text-blue-900">
              {selectedArticles.length} article(s) sélectionné(s)
            </span>
          </div>
          <div className="flex items-center gap-3">
            <select
              onChange={(e) => {
                if (e.target.value) {
                  handleBulkStatusChange(e.target.value as any);
                  e.target.value = '';
                }
              }}
              className="px-4 py-2 bg-white border-2 border-blue-200 rounded-lg text-sm font-medium text-gray-700 hover:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
            >
              <option value="">Changer le statut</option>
              <option value="draft">Brouillon</option>
              <option value="published">Publié</option>
              <option value="archived">Archivé</option>
            </select>
            <button
              onClick={handleBulkDelete}
              className="px-4 py-2 bg-red-600 text-white rounded-lg font-semibold hover:bg-red-700 transition-colors flex items-center gap-2"
            >
              <Trash2 size={18} />
              Supprimer
            </button>
            <button
              onClick={() => setSelectedArticles([])}
              className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg font-semibold hover:bg-gray-300 transition-colors"
            >
              Annuler
            </button>
          </div>
        </div>
      )}

      {loading ? (
        <div className="text-center py-12">
          <div className="w-12 h-12 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto"></div>
        </div>
      ) : filteredArticles.length === 0 ? (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-12 text-center">
          <BookOpen className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-600 text-lg">Aucun article trouvé</p>
        </div>
      ) : (
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-6 py-4 text-left">
                    <button
                      onClick={handleSelectAll}
                      className="flex items-center justify-center w-5 h-5 rounded border-2 border-gray-300 hover:border-blue-500 transition-colors"
                    >
                      {selectedArticles.length === filteredArticles.length ? (
                        <CheckSquare className="text-blue-600" size={20} />
                      ) : (
                        <Square className="text-gray-400" size={20} />
                      )}
                    </button>
                  </th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Article</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Catégorie</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Auteur</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Statut</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Date</th>
                  <th className="px-6 py-4 text-left text-sm font-semibold text-gray-700">Vues</th>
                  <th className="px-6 py-4 text-right text-sm font-semibold text-gray-700">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {filteredArticles.map((article) => (
                  <tr key={article.id} className="hover:bg-gray-50 transition-colors">
                    <td className="px-6 py-4">
                      <button
                        onClick={() => handleSelectArticle(article.id)}
                        className="flex items-center justify-center w-5 h-5 rounded border-2 border-gray-300 hover:border-blue-500 transition-colors"
                      >
                        {selectedArticles.includes(article.id) ? (
                          <CheckSquare className="text-blue-600" size={20} />
                        ) : (
                          <Square className="text-gray-400" size={20} />
                        )}
                      </button>
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-start gap-3">
                        {article.featured_image && (
                          <img
                            src={article.featured_image}
                            alt={article.title}
                            className="w-16 h-16 object-cover rounded-lg"
                          />
                        )}
                        <div className="flex-1 min-w-0">
                          <p className="font-semibold text-gray-800 line-clamp-1">{article.title}</p>
                          <p className="text-sm text-gray-600 line-clamp-2">{article.excerpt}</p>
                        </div>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <span className="px-3 py-1 bg-blue-100 text-blue-700 rounded-full text-sm font-medium">
                        {categories.find(c => c.slug === article.category)?.name || article.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 text-gray-700">{article.author_name}</td>
                    <td className="px-6 py-4">
                      <select
                        value={article.status}
                        onChange={(e) => handleStatusChange(article.id, e.target.value as any)}
                        className={`px-3 py-1 rounded-full text-sm font-medium border-2 ${
                          article.status === 'published'
                            ? 'bg-green-100 text-green-700 border-green-200'
                            : article.status === 'draft'
                            ? 'bg-orange-100 text-orange-700 border-orange-200'
                            : 'bg-gray-100 text-gray-700 border-gray-200'
                        }`}
                      >
                        <option value="draft">Brouillon</option>
                        <option value="published">Publié</option>
                        <option value="archived">Archivé</option>
                      </select>
                    </td>
                    <td className="px-6 py-4 text-gray-600 text-sm">
                      {new Date(article.created_at).toLocaleDateString('fr-FR')}
                    </td>
                    <td className="px-6 py-4 text-gray-700 font-medium">
                      {article.views_count.toLocaleString()}
                    </td>
                    <td className="px-6 py-4">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => handleEdit(article)}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                          title="Modifier"
                        >
                          <Edit size={18} />
                        </button>
                        <button
                          onClick={() => handleDelete(article.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                          title="Supprimer"
                        >
                          <Trash2 size={18} />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
}
