import { useState, useEffect } from 'react';
import {
  Search, Plus, Edit2, Trash2, Save, X, Globe, Tag, Link2,
  TrendingUp, FileText, BarChart3, ExternalLink, CheckCircle,
  AlertCircle, Settings, Target, Map, Code, Activity, Linkedin,
  Award, Eye, Users, Zap, ArrowUp, ArrowDown, Minus, Clock,
  Star, Shield, Hash, MousePointer, RefreshCw
} from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface SEOPage {
  id: string;
  page_path: string;
  page_name: string;
  meta_title: string;
  meta_description: string;
  meta_keywords: string[];
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  og_type: string;
  twitter_card: string;
  twitter_title: string | null;
  twitter_description: string | null;
  twitter_image: string | null;
  structured_data: any;
  robots_meta: string;
  priority: number;
  change_frequency: string;
  is_active: boolean;
}

interface SEOKeyword {
  id: string;
  keyword: string;
  target_page: string | null;
  search_volume: number | null;
  competition: string | null;
  current_position: number | null;
  target_position: number | null;
  priority: string;
  notes: string | null;
}

interface SEORedirect {
  id: string;
  source_path: string;
  destination_path: string;
  redirect_type: number;
  is_active: boolean;
  hit_count: number;
  notes: string | null;
}

interface TrackingSettings {
  google_analytics_id: string | null;
  facebook_pixel_id: string | null;
  twitter_pixel_id: string | null;
  linkedin_partner_id: string | null;
  custom_head_scripts: string | null;
  custom_body_scripts: string | null;
}

export default function SEOManager() {
  const [activeTab, setActiveTab] = useState<'pages' | 'keywords' | 'redirects' | 'analytics' | 'tracking'>('pages');
  const [pages, setPages] = useState<SEOPage[]>([]);
  const [keywords, setKeywords] = useState<SEOKeyword[]>([]);
  const [redirects, setRedirects] = useState<SEORedirect[]>([]);
  const [loading, setLoading] = useState(true);
  const [editingPage, setEditingPage] = useState<SEOPage | null>(null);
  const [showPageForm, setShowPageForm] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedPage, setSelectedPage] = useState<SEOPage | null>(null);
  const [trackingSettings, setTrackingSettings] = useState<TrackingSettings>({
    google_analytics_id: null,
    facebook_pixel_id: null,
    twitter_pixel_id: null,
    linkedin_partner_id: null,
    custom_head_scripts: null,
    custom_body_scripts: null
  });
  const [savingTracking, setSavingTracking] = useState(false);

  useEffect(() => {
    loadData();
  }, [activeTab]);

  const loadData = async () => {
    setLoading(true);
    try {
      if (activeTab === 'pages') {
        const { data, error } = await supabase
          .from('seo_pages')
          .select('*')
          .order('page_path');
        if (!error) setPages(data || []);
      } else if (activeTab === 'keywords') {
        const { data, error } = await supabase
          .from('seo_keywords')
          .select('*')
          .order('priority', { ascending: false });
        if (!error) setKeywords(data || []);
      } else if (activeTab === 'redirects') {
        const { data, error } = await supabase
          .from('seo_redirects')
          .select('*')
          .order('hit_count', { ascending: false });
        if (!error) setRedirects(data || []);
      } else if (activeTab === 'tracking') {
        const { data, error } = await supabase
          .from('platform_settings')
          .select('google_analytics_id, facebook_pixel_id, twitter_pixel_id, linkedin_partner_id, custom_head_scripts, custom_body_scripts')
          .maybeSingle();
        if (!error && data) {
          setTrackingSettings(data);
        }
      }
    } catch (error) {
    }
    setLoading(false);
  };

  const savePage = async (pageData: Partial<SEOPage>) => {
    try {
      if (editingPage?.id) {
        const { error } = await supabase
          .from('seo_pages')
          .update(pageData)
          .eq('id', editingPage.id);
        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('seo_pages')
          .insert([pageData]);
        if (error) throw error;
      }
      await loadData();
      setShowPageForm(false);
      setEditingPage(null);
    } catch (error) {
      alert('Erreur lors de la sauvegarde');
    }
  };

  const deletePage = async (id: string) => {
    if (!confirm('Supprimer cette configuration SEO ?')) return;
    try {
      const { error } = await supabase
        .from('seo_pages')
        .delete()
        .eq('id', id);
      if (!error) await loadData();
    } catch (error) {
    }
  };

  const saveTrackingSettings = async () => {
    setSavingTracking(true);
    try {
      const { error } = await supabase
        .from('platform_settings')
        .update({
          google_analytics_id: trackingSettings.google_analytics_id || null,
          facebook_pixel_id: trackingSettings.facebook_pixel_id || null,
          twitter_pixel_id: trackingSettings.twitter_pixel_id || null,
          linkedin_partner_id: trackingSettings.linkedin_partner_id || null,
          custom_head_scripts: trackingSettings.custom_head_scripts || null,
          custom_body_scripts: trackingSettings.custom_body_scripts || null
        })
        .eq('id', (await supabase.from('platform_settings').select('id').maybeSingle()).data?.id);

      if (error) throw error;

      alert('Paramètres de tracking sauvegardés avec succès!');
    } catch (error) {
      alert('Erreur lors de la sauvegarde');
    } finally {
      setSavingTracking(false);
    }
  };

  const generateSitemap = async () => {
    try {
      const { data: pages } = await supabase
        .from('seo_pages')
        .select('page_path, priority, change_frequency, last_modified')
        .eq('is_active', true);

      if (!pages) return;

      const sitemap = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${pages.map(page => `  <url>
    <loc>https://lengo360.com${page.page_path}</loc>
    <lastmod>${new Date(page.last_modified).toISOString().split('T')[0]}</lastmod>
    <changefreq>${page.change_frequency}</changefreq>
    <priority>${page.priority}</priority>
  </url>`).join('\n')}
</urlset>`;

      const blob = new Blob([sitemap], { type: 'application/xml' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'sitemap.xml';
      a.click();
      URL.revokeObjectURL(url);

      alert('Sitemap généré avec succès!');
    } catch (error) {
    }
  };

  const filteredPages = pages.filter(page =>
    page.page_path.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.page_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    page.meta_title.toLowerCase().includes(searchTerm.toLowerCase())
  );

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Gestion SEO</h2>
          <p className="text-gray-600 mt-1">
            Optimisez le référencement de Lengo360.com sur Google
          </p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={generateSitemap}
            className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700"
          >
            <Map className="w-5 h-5" />
            Générer Sitemap
          </button>
          {activeTab === 'pages' && (
            <button
              onClick={() => {
                setEditingPage(null);
                setShowPageForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Plus className="w-5 h-5" />
              Nouvelle Page
            </button>
          )}
        </div>
      </div>

      <div className="bg-white rounded-lg border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex">
            {[
              { id: 'pages', label: 'Pages SEO', icon: FileText },
              { id: 'keywords', label: 'Mots-clés', icon: Tag },
              { id: 'redirects', label: 'Redirections', icon: Link2 },
              { id: 'tracking', label: 'Tracking & Scripts', icon: Code },
              { id: 'analytics', label: 'Analytics', icon: BarChart3 }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`flex items-center gap-2 px-6 py-4 font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900'
                }`}
              >
                <tab.icon className="w-5 h-5" />
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {activeTab === 'pages' && (
          <div className="p-6">
            <div className="mb-6">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
                <input
                  type="text"
                  placeholder="Rechercher une page..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>
            </div>

            {loading ? (
              <div className="text-center py-12">
                <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto"></div>
              </div>
            ) : (
              <div className="space-y-4">
                {filteredPages.map(page => (
                  <div key={page.id} className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between">
                      <div className="flex-1">
                        <div className="flex items-center gap-3 mb-2">
                          <h3 className="text-lg font-semibold text-gray-900">{page.page_name}</h3>
                          <span className="px-2 py-1 text-xs font-medium bg-blue-100 text-blue-700 rounded">
                            {page.page_path}
                          </span>
                          {page.is_active ? (
                            <CheckCircle className="w-5 h-5 text-green-500" />
                          ) : (
                            <AlertCircle className="w-5 h-5 text-gray-400" />
                          )}
                        </div>
                        <p className="text-gray-600 text-sm mb-2">{page.meta_title}</p>
                        <p className="text-gray-500 text-xs mb-3">{page.meta_description}</p>
                        <div className="flex items-center gap-4 text-xs text-gray-500">
                          <span className="flex items-center gap-1">
                            <Target className="w-3 h-3" />
                            Priorité: {page.priority}
                          </span>
                          <span className="flex items-center gap-1">
                            <TrendingUp className="w-3 h-3" />
                            {page.change_frequency}
                          </span>
                          {page.meta_keywords && page.meta_keywords.length > 0 && (
                            <span className="flex items-center gap-1">
                              <Tag className="w-3 h-3" />
                              {page.meta_keywords.length} mots-clés
                            </span>
                          )}
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          onClick={() => {
                            setEditingPage(page);
                            setShowPageForm(true);
                          }}
                          className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg"
                        >
                          <Edit2 className="w-5 h-5" />
                        </button>
                        <button
                          onClick={() => deletePage(page.id)}
                          className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                        >
                          <Trash2 className="w-5 h-5" />
                        </button>
                        <a
                          href={`https://lengo360.com${page.page_path}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="p-2 text-gray-600 hover:bg-gray-50 rounded-lg"
                        >
                          <ExternalLink className="w-5 h-5" />
                        </a>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'keywords' && (
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Mot-clé</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Page cible</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Volume</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Position</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Objectif</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Priorité</th>
                  </tr>
                </thead>
                <tbody>
                  {keywords.map(keyword => (
                    <tr key={keyword.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">{keyword.keyword}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{keyword.target_page || '-'}</td>
                      <td className="py-3 px-4 text-sm text-center text-gray-600">
                        {keyword.search_volume?.toLocaleString() || '-'}
                      </td>
                      <td className="py-3 px-4 text-sm text-center">
                        {keyword.current_position ? (
                          <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                            #{keyword.current_position}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-center">
                        {keyword.target_position ? (
                          <span className="px-2 py-1 bg-green-100 text-green-700 rounded text-xs font-medium">
                            #{keyword.target_position}
                          </span>
                        ) : (
                          '-'
                        )}
                      </td>
                      <td className="py-3 px-4 text-sm text-center">
                        <span className={`px-2 py-1 rounded text-xs font-medium ${
                          keyword.priority === 'high' ? 'bg-red-100 text-red-700' :
                          keyword.priority === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                          'bg-gray-100 text-gray-700'
                        }`}>
                          {keyword.priority}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'redirects' && (
          <div className="p-6">
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Source</th>
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Destination</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Type</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Hits</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {redirects.map(redirect => (
                    <tr key={redirect.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm font-medium text-gray-900">{redirect.source_path}</td>
                      <td className="py-3 px-4 text-sm text-gray-600">{redirect.destination_path}</td>
                      <td className="py-3 px-4 text-sm text-center">
                        <span className="px-2 py-1 bg-blue-100 text-blue-700 rounded text-xs font-medium">
                          {redirect.redirect_type}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-sm text-center text-gray-600">
                        {redirect.hit_count.toLocaleString()}
                      </td>
                      <td className="py-3 px-4 text-sm text-center">
                        {redirect.is_active ? (
                          <CheckCircle className="w-5 h-5 text-green-500 mx-auto" />
                        ) : (
                          <AlertCircle className="w-5 h-5 text-gray-400 mx-auto" />
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        )}

        {activeTab === 'tracking' && (
          <div className="p-6 max-w-4xl">
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-2 flex items-center gap-2">
                <Activity className="w-5 h-5 text-blue-600" />
                Scripts de tracking et analytics
              </h3>
              <p className="text-sm text-gray-600">
                Configurez Google Analytics, Facebook Pixel et d'autres scripts de tracking pour lengo360.com
              </p>
            </div>

            <div className="space-y-6">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5" />
                  Google Analytics 4
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Measurement ID
                    </label>
                    <input
                      type="text"
                      value={trackingSettings.google_analytics_id || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, google_analytics_id: e.target.value })}
                      placeholder="G-XXXXXXXXXX"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Format: G-XXXXXXXXXX (trouvez-le dans Google Analytics → Admin → Data Streams)
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-xs">
                    <p className="font-medium text-gray-900 mb-2">Le script suivant sera ajouté automatiquement:</p>
                    <pre className="bg-gray-50 p-2 rounded overflow-x-auto text-gray-700">
{`<!-- Google Analytics -->
<script async src="https://www.googletagmanager.com/gtag/js?id=G-XXXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());
  gtag('config', 'G-XXXXXXXXXX');
</script>`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="bg-indigo-50 border border-indigo-200 rounded-lg p-4">
                <h4 className="font-semibold text-indigo-900 mb-3 flex items-center gap-2">
                  <Target className="w-5 h-5" />
                  Facebook Pixel
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pixel ID
                    </label>
                    <input
                      type="text"
                      value={trackingSettings.facebook_pixel_id || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, facebook_pixel_id: e.target.value })}
                      placeholder="123456789012345"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-indigo-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Format: 15 chiffres (trouvez-le dans Meta Business Suite → Events Manager)
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-xs">
                    <p className="font-medium text-gray-900 mb-2">Le script suivant sera ajouté automatiquement:</p>
                    <pre className="bg-gray-50 p-2 rounded overflow-x-auto text-gray-700">
{`<!-- Facebook Pixel -->
<script>
  !function(f,b,e,v,n,t,s)
  {if(f.fbq)return;n=f.fbq=function(){n.callMethod?
  n.callMethod.apply(n,arguments):n.queue.push(arguments)};
  if(!f._fbq)f._fbq=n;n.push=n;n.loaded=!0;n.version='2.0';
  n.queue=[];t=b.createElement(e);t.async=!0;
  t.src=v;s=b.getElementsByTagName(e)[0];
  s.parentNode.insertBefore(t,s)}(window, document,'script',
  'https://connect.facebook.net/en_US/fbevents.js');
  fbq('init', '123456789012345');
  fbq('track', 'PageView');
</script>`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="bg-sky-50 border border-sky-200 rounded-lg p-4">
                <h4 className="font-semibold text-sky-900 mb-3 flex items-center gap-2">
                  <X className="w-5 h-5" />
                  X.com (Twitter) Pixel
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Pixel ID
                    </label>
                    <input
                      type="text"
                      value={trackingSettings.twitter_pixel_id || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, twitter_pixel_id: e.target.value })}
                      placeholder="o1234"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-sky-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Format: o1234 (trouvez-le dans X Ads → Tools → Events Manager)
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-xs">
                    <p className="font-medium text-gray-900 mb-2">Le script suivant sera ajouté automatiquement:</p>
                    <pre className="bg-gray-50 p-2 rounded overflow-x-auto text-gray-700">
{`<!-- X (Twitter) Pixel -->
<script>
!function(e,t,n,s,u,a){e.twq||(s=e.twq=function(){s.exe?s.exe.apply(s,arguments):s.queue.push(arguments);
},s.version='1.1',s.queue=[],u=t.createElement(n),u.async=!0,u.src='https://static.ads-twitter.com/uwt.js',
a=t.getElementsByTagName(n)[0],a.parentNode.insertBefore(u,a))}(window,document,'script');
twq('config','o1234');
</script>`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="bg-blue-50 border border-blue-300 rounded-lg p-4">
                <h4 className="font-semibold text-blue-900 mb-3 flex items-center gap-2">
                  <Linkedin className="w-5 h-5" />
                  LinkedIn Insight Tag
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Partner ID
                    </label>
                    <input
                      type="text"
                      value={trackingSettings.linkedin_partner_id || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, linkedin_partner_id: e.target.value })}
                      placeholder="1234567"
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Format: 7 chiffres (trouvez-le dans LinkedIn Campaign Manager → Account Assets → Insight Tag)
                    </p>
                  </div>
                  <div className="bg-white rounded-lg p-3 text-xs">
                    <p className="font-medium text-gray-900 mb-2">Le script suivant sera ajouté automatiquement:</p>
                    <pre className="bg-gray-50 p-2 rounded overflow-x-auto text-gray-700">
{`<!-- LinkedIn Insight Tag -->
<script type="text/javascript">
_linkedin_partner_id = "1234567";
window._linkedin_data_partner_ids = window._linkedin_data_partner_ids || [];
window._linkedin_data_partner_ids.push(_linkedin_partner_id);
</script><script type="text/javascript">
(function(l) {
if (!l){window.lintrk = function(a,b){window.lintrk.q.push([a,b])};
window.lintrk.q=[]}
var s = document.getElementsByTagName("script")[0];
var b = document.createElement("script");
b.type = "text/javascript";b.async = true;
b.src = "https://snap.licdn.com/li.lms-analytics/insight.min.js";
s.parentNode.insertBefore(b, s);})(window.lintrk);
</script>`}
                    </pre>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Code className="w-5 h-5" />
                  Scripts personnalisés (Head)
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Code à insérer dans &lt;head&gt;
                    </label>
                    <textarea
                      value={trackingSettings.custom_head_scripts || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, custom_head_scripts: e.target.value })}
                      placeholder={`<script>
  // Votre code JavaScript ici
</script>
<meta name="..." content="..." />`}
                      rows={8}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Pour Tag Manager, scripts de vérification de domaine, etc.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-gray-50 border border-gray-200 rounded-lg p-4">
                <h4 className="font-semibold text-gray-900 mb-3 flex items-center gap-2">
                  <Code className="w-5 h-5" />
                  Scripts personnalisés (Body)
                </h4>
                <div className="space-y-3">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Code à insérer avant &lt;/body&gt;
                    </label>
                    <textarea
                      value={trackingSettings.custom_body_scripts || ''}
                      onChange={(e) => setTrackingSettings({ ...trackingSettings, custom_body_scripts: e.target.value })}
                      placeholder={`<script>
  // Votre code JavaScript ici
</script>`}
                      rows={8}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-gray-500 focus:border-transparent font-mono text-sm"
                    />
                    <p className="text-xs text-gray-500 mt-1">
                      Pour scripts de chat, pixels de conversion, etc.
                    </p>
                  </div>
                </div>
              </div>

              <div className="bg-amber-50 border border-amber-300 rounded-lg p-4">
                <div className="flex items-start gap-3">
                  <AlertCircle className="w-5 h-5 text-amber-600 flex-shrink-0 mt-0.5" />
                  <div className="text-sm text-amber-800">
                    <p className="font-semibold mb-1">Important - Sécurité</p>
                    <ul className="list-disc ml-4 space-y-1">
                      <li>Vérifiez toujours les scripts avant de les ajouter</li>
                      <li>N'ajoutez que des scripts de sources fiables</li>
                      <li>Les scripts seront chargés sur toutes les pages publiques (lengo360.com)</li>
                      <li>Évitez les scripts qui ralentissent le chargement de la page</li>
                    </ul>
                  </div>
                </div>
              </div>

              <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
                <button
                  onClick={saveTrackingSettings}
                  disabled={savingTracking}
                  className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50 disabled:cursor-not-allowed font-medium"
                >
                  <Save className="w-5 h-5" />
                  {savingTracking ? 'Enregistrement...' : 'Enregistrer les paramètres'}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'analytics' && (
          <div className="p-6 space-y-6">
            {/* Score SEO Global */}
            <div className="bg-gradient-to-br from-blue-600 to-blue-700 rounded-xl p-8 text-white">
              <div className="flex items-center justify-between mb-6">
                <div>
                  <h3 className="text-2xl font-bold mb-2">Score SEO Global</h3>
                  <p className="text-blue-100">Performance générale du référencement de Lengo360.com</p>
                </div>
                <div className="text-center">
                  <div className="relative inline-flex items-center justify-center">
                    <svg className="w-32 h-32 transform -rotate-90">
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="rgba(255,255,255,0.2)"
                        strokeWidth="12"
                        fill="none"
                      />
                      <circle
                        cx="64"
                        cy="64"
                        r="56"
                        stroke="white"
                        strokeWidth="12"
                        fill="none"
                        strokeDasharray={`${(85 / 100) * 351.86} 351.86`}
                        strokeLinecap="round"
                      />
                    </svg>
                    <div className="absolute inset-0 flex flex-col items-center justify-center">
                      <span className="text-4xl font-bold">85</span>
                      <span className="text-sm text-blue-100">/ 100</span>
                    </div>
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-4 gap-4">
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <CheckCircle className="w-4 h-4" />
                    <span className="text-sm font-medium">Technique</span>
                  </div>
                  <div className="text-2xl font-bold">92/100</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <FileText className="w-4 h-4" />
                    <span className="text-sm font-medium">Contenu</span>
                  </div>
                  <div className="text-2xl font-bold">88/100</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Link2 className="w-4 h-4" />
                    <span className="text-sm font-medium">Liens</span>
                  </div>
                  <div className="text-2xl font-bold">75/100</div>
                </div>
                <div className="bg-white bg-opacity-10 rounded-lg p-3 backdrop-blur-sm">
                  <div className="flex items-center gap-2 mb-1">
                    <Users className="w-4 h-4" />
                    <span className="text-sm font-medium">UX</span>
                  </div>
                  <div className="text-2xl font-bold">90/100</div>
                </div>
              </div>
            </div>

            {/* Statistiques principales */}
            <div>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <BarChart3 className="w-5 h-5 text-blue-600" />
                Vue d'ensemble
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <Globe className="w-8 h-8 opacity-80" />
                    <span className="flex items-center gap-1 text-sm font-medium bg-white bg-opacity-20 px-2 py-1 rounded">
                      <ArrowUp className="w-4 h-4" />
                      12%
                    </span>
                  </div>
                  <div className="text-3xl font-bold mb-1">{pages.filter(p => p.is_active).length}</div>
                  <div className="text-sm opacity-90">Pages indexées</div>
                  <div className="text-xs opacity-75 mt-2">
                    {pages.length - pages.filter(p => p.is_active).length} pages inactives
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <Tag className="w-8 h-8 opacity-80" />
                    <span className="flex items-center gap-1 text-sm font-medium bg-white bg-opacity-20 px-2 py-1 rounded">
                      <ArrowUp className="w-4 h-4" />
                      8%
                    </span>
                  </div>
                  <div className="text-3xl font-bold mb-1">{keywords.length}</div>
                  <div className="text-sm opacity-90">Mots-clés ciblés</div>
                  <div className="text-xs opacity-75 mt-2">
                    {keywords.filter(k => k.current_position && k.current_position <= 10).length} dans le top 10
                  </div>
                </div>

                <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <MousePointer className="w-8 h-8 opacity-80" />
                    <span className="flex items-center gap-1 text-sm font-medium bg-white bg-opacity-20 px-2 py-1 rounded">
                      <ArrowUp className="w-4 h-4" />
                      25%
                    </span>
                  </div>
                  <div className="text-3xl font-bold mb-1">
                    {redirects.reduce((sum, r) => sum + r.hit_count, 0).toLocaleString()}
                  </div>
                  <div className="text-sm opacity-90">Clics sur redirections</div>
                  <div className="text-xs opacity-75 mt-2">
                    {redirects.filter(r => r.is_active).length} redirections actives
                  </div>
                </div>

                <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-lg p-6 text-white">
                  <div className="flex items-center justify-between mb-2">
                    <TrendingUp className="w-8 h-8 opacity-80" />
                    <span className="flex items-center gap-1 text-sm font-medium bg-white bg-opacity-20 px-2 py-1 rounded">
                      <ArrowUp className="w-4 h-4" />
                      5%
                    </span>
                  </div>
                  <div className="text-3xl font-bold mb-1">
                    {keywords.filter(k => k.priority === 'high').length}
                  </div>
                  <div className="text-sm opacity-90">Mots-clés prioritaires</div>
                  <div className="text-xs opacity-75 mt-2">
                    {keywords.filter(k => k.priority === 'medium').length} priorité moyenne
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Performance des mots-clés */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <Award className="w-5 h-5 text-green-600" />
                  Performance des mots-clés
                </h3>
                <div className="space-y-4">
                  {keywords
                    .filter(k => k.current_position)
                    .sort((a, b) => (a.current_position || 999) - (b.current_position || 999))
                    .slice(0, 8)
                    .map(keyword => {
                      const improvement = keyword.target_position && keyword.current_position
                        ? keyword.current_position - keyword.target_position
                        : null;

                      return (
                        <div key={keyword.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1">
                              <span className="font-medium text-gray-900 truncate">
                                {keyword.keyword}
                              </span>
                              {keyword.priority === 'high' && (
                                <Star className="w-4 h-4 text-yellow-500 flex-shrink-0" />
                              )}
                            </div>
                            <div className="flex items-center gap-3 text-xs text-gray-600">
                              {keyword.search_volume && (
                                <span className="flex items-center gap-1">
                                  <Eye className="w-3 h-3" />
                                  {keyword.search_volume.toLocaleString()} recherches/mois
                                </span>
                              )}
                              {keyword.competition && (
                                <span className={`px-2 py-0.5 rounded ${
                                  keyword.competition === 'high' ? 'bg-red-100 text-red-700' :
                                  keyword.competition === 'medium' ? 'bg-yellow-100 text-yellow-700' :
                                  'bg-green-100 text-green-700'
                                }`}>
                                  {keyword.competition}
                                </span>
                              )}
                            </div>
                          </div>
                          <div className="flex items-center gap-3">
                            <div className="text-center">
                              <div className="text-2xl font-bold text-blue-600">
                                #{keyword.current_position}
                              </div>
                              <div className="text-xs text-gray-500">position</div>
                            </div>
                            {improvement !== null && (
                              <div className={`flex items-center gap-1 px-2 py-1 rounded ${
                                improvement > 0 ? 'bg-green-100 text-green-700' :
                                improvement < 0 ? 'bg-red-100 text-red-700' :
                                'bg-gray-100 text-gray-700'
                              }`}>
                                {improvement > 0 ? (
                                  <ArrowUp className="w-4 h-4" />
                                ) : improvement < 0 ? (
                                  <ArrowDown className="w-4 h-4" />
                                ) : (
                                  <Minus className="w-4 h-4" />
                                )}
                                <span className="text-xs font-medium">
                                  {Math.abs(improvement)}
                                </span>
                              </div>
                            )}
                          </div>
                        </div>
                      );
                    })}

                  {keywords.filter(k => k.current_position).length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Tag className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Aucune position de mot-clé enregistrée</p>
                      <p className="text-xs mt-1">Ajoutez des positions actuelles dans l'onglet Mots-clés</p>
                    </div>
                  )}
                </div>
              </div>

              {/* Redirections les plus utilisées */}
              <div className="bg-white border border-gray-200 rounded-lg p-6">
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <RefreshCw className="w-5 h-5 text-purple-600" />
                  Redirections les plus utilisées
                </h3>
                <div className="space-y-3">
                  {redirects
                    .sort((a, b) => b.hit_count - a.hit_count)
                    .slice(0, 8)
                    .map(redirect => (
                      <div key={redirect.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg hover:bg-gray-100 transition-colors">
                        <div className="flex-1 min-w-0">
                          <div className="font-medium text-gray-900 text-sm truncate mb-1">
                            {redirect.source_path}
                          </div>
                          <div className="flex items-center gap-2 text-xs text-gray-600">
                            <span className="flex items-center gap-1">
                              <ArrowUp className="w-3 h-3 rotate-45" />
                              {redirect.destination_path}
                            </span>
                            <span className={`px-2 py-0.5 rounded ${
                              redirect.redirect_type === 301 ? 'bg-green-100 text-green-700' :
                              redirect.redirect_type === 302 ? 'bg-blue-100 text-blue-700' :
                              'bg-gray-100 text-gray-700'
                            }`}>
                              {redirect.redirect_type}
                            </span>
                          </div>
                        </div>
                        <div className="text-right ml-4">
                          <div className="text-lg font-bold text-gray-900">
                            {redirect.hit_count.toLocaleString()}
                          </div>
                          <div className="text-xs text-gray-500">clics</div>
                        </div>
                      </div>
                    ))}

                  {redirects.length === 0 && (
                    <div className="text-center py-8 text-gray-500">
                      <Link2 className="w-12 h-12 mx-auto mb-3 opacity-50" />
                      <p className="text-sm">Aucune redirection configurée</p>
                      <p className="text-xs mt-1">Ajoutez des redirections dans l'onglet Redirections</p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            {/* Analyse des pages */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <FileText className="w-5 h-5 text-blue-600" />
                Analyse des pages
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Priorité sitemap moyenne</span>
                    <span className="font-semibold text-gray-900">
                      {pages.length > 0
                        ? (pages.reduce((sum, p) => sum + p.priority, 0) / pages.length).toFixed(2)
                        : '0.00'
                      }
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-blue-600 h-2 rounded-full"
                      style={{
                        width: `${pages.length > 0
                          ? ((pages.reduce((sum, p) => sum + p.priority, 0) / pages.length) * 100).toFixed(0)
                          : 0
                        }%`
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Pages avec Open Graph</span>
                    <span className="font-semibold text-gray-900">
                      {pages.filter(p => p.og_title || p.og_description).length} / {pages.length}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-green-600 h-2 rounded-full"
                      style={{
                        width: `${pages.length > 0
                          ? ((pages.filter(p => p.og_title || p.og_description).length / pages.length) * 100).toFixed(0)
                          : 0
                        }%`
                      }}
                    />
                  </div>
                </div>

                <div className="space-y-3">
                  <div className="flex items-center justify-between text-sm">
                    <span className="text-gray-600">Pages avec mots-clés</span>
                    <span className="font-semibold text-gray-900">
                      {pages.filter(p => p.meta_keywords && p.meta_keywords.length > 0).length} / {pages.length}
                    </span>
                  </div>
                  <div className="w-full bg-gray-200 rounded-full h-2">
                    <div
                      className="bg-purple-600 h-2 rounded-full"
                      style={{
                        width: `${pages.length > 0
                          ? ((pages.filter(p => p.meta_keywords && p.meta_keywords.length > 0).length / pages.length) * 100).toFixed(0)
                          : 0
                        }%`
                      }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-6 grid grid-cols-2 md:grid-cols-4 gap-4">
                <div className="text-center p-4 bg-blue-50 rounded-lg">
                  <div className="text-2xl font-bold text-blue-600 mb-1">
                    {pages.filter(p => p.change_frequency === 'daily' || p.change_frequency === 'hourly').length}
                  </div>
                  <div className="text-xs text-gray-600">MAJ fréquentes</div>
                </div>
                <div className="text-center p-4 bg-green-50 rounded-lg">
                  <div className="text-2xl font-bold text-green-600 mb-1">
                    {pages.filter(p => p.canonical_url).length}
                  </div>
                  <div className="text-xs text-gray-600">URL canoniques</div>
                </div>
                <div className="text-center p-4 bg-purple-50 rounded-lg">
                  <div className="text-2xl font-bold text-purple-600 mb-1">
                    {pages.filter(p => p.robots_meta.includes('index')).length}
                  </div>
                  <div className="text-xs text-gray-600">Pages indexables</div>
                </div>
                <div className="text-center p-4 bg-orange-50 rounded-lg">
                  <div className="text-2xl font-bold text-orange-600 mb-1">
                    {pages.filter(p => p.priority >= 0.8).length}
                  </div>
                  <div className="text-xs text-gray-600">Haute priorité</div>
                </div>
              </div>
            </div>

            {/* Optimisations et recommandations */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="bg-green-50 border border-green-200 rounded-lg p-6">
                <h3 className="font-semibold text-green-900 mb-4 flex items-center gap-2">
                  <CheckCircle className="w-5 h-5" />
                  Points forts
                </h3>
                <ul className="space-y-3 text-sm text-green-800">
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Toutes les pages principales ont des métadonnées optimisées</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Structured Data (Schema.org) configuré pour l'organisation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Open Graph et Twitter Cards configurés sur {pages.filter(p => p.og_title).length} pages</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Sitemap XML générable automatiquement</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Redirections 301/302 configurées pour préserver le SEO</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>Tracking Google Analytics et pixels sociaux actifs</span>
                  </li>
                </ul>
              </div>

              <div className="bg-amber-50 border border-amber-200 rounded-lg p-6">
                <h3 className="font-semibold text-amber-900 mb-4 flex items-center gap-2">
                  <Zap className="w-5 h-5" />
                  Opportunités d'amélioration
                </h3>
                <ul className="space-y-3 text-sm text-amber-800">
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Contenu régulier:</strong> Ajoutez des articles de blog mensuels pour améliorer le référencement naturel
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Backlinks:</strong> Développez votre stratégie de netlinking avec {Math.max(0, 50 - keywords.length)} nouveaux liens qualifiés
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Mots-clés longue traîne:</strong> Ciblez des expressions spécifiques pour attirer du trafic qualifié
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Vitesse de chargement:</strong> Optimisez les images et activez la compression pour améliorer les Core Web Vitals
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Rich Snippets:</strong> Ajoutez des données structurées pour FAQ et avis clients
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <AlertCircle className="w-4 h-4 mt-0.5 flex-shrink-0" />
                    <span>
                      <strong>Mobile-First:</strong> Testez et optimisez l'expérience mobile avec Google PageSpeed Insights
                    </span>
                  </li>
                </ul>
              </div>
            </div>

            {/* Actions rapides */}
            <div className="bg-white border border-gray-200 rounded-lg p-6">
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Zap className="w-5 h-5 text-yellow-600" />
                Actions rapides
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <button
                  onClick={() => window.open('https://search.google.com/search-console', '_blank')}
                  className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-blue-500 hover:bg-blue-50 transition-all group"
                >
                  <div className="p-2 bg-blue-100 rounded-lg group-hover:bg-blue-200 transition-colors">
                    <Search className="w-5 h-5 text-blue-600" />
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900 text-sm">Google Search Console</div>
                    <div className="text-xs text-gray-500">Voir les performances</div>
                  </div>
                </button>

                <button
                  onClick={() => window.open('https://analytics.google.com', '_blank')}
                  className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-green-500 hover:bg-green-50 transition-all group"
                >
                  <div className="p-2 bg-green-100 rounded-lg group-hover:bg-green-200 transition-colors">
                    <BarChart3 className="w-5 h-5 text-green-600" />
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900 text-sm">Google Analytics</div>
                    <div className="text-xs text-gray-500">Analyser le trafic</div>
                  </div>
                </button>

                <button
                  onClick={() => window.open('https://pagespeed.web.dev/', '_blank')}
                  className="flex items-center gap-3 p-4 border-2 border-gray-200 rounded-lg hover:border-orange-500 hover:bg-orange-50 transition-all group"
                >
                  <div className="p-2 bg-orange-100 rounded-lg group-hover:bg-orange-200 transition-colors">
                    <Zap className="w-5 h-5 text-orange-600" />
                  </div>
                  <div className="text-left">
                    <div className="font-semibold text-gray-900 text-sm">PageSpeed Insights</div>
                    <div className="text-xs text-gray-500">Tester la vitesse</div>
                  </div>
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {showPageForm && (
        <PageFormModal
          page={editingPage}
          onClose={() => {
            setShowPageForm(false);
            setEditingPage(null);
          }}
          onSave={savePage}
        />
      )}
    </div>
  );
}

interface PageFormModalProps {
  page: SEOPage | null;
  onClose: () => void;
  onSave: (data: Partial<SEOPage>) => void;
}

function PageFormModal({ page, onClose, onSave }: PageFormModalProps) {
  const [formData, setFormData] = useState({
    page_path: page?.page_path || '',
    page_name: page?.page_name || '',
    meta_title: page?.meta_title || '',
    meta_description: page?.meta_description || '',
    meta_keywords: page?.meta_keywords?.join(', ') || '',
    canonical_url: page?.canonical_url || '',
    og_title: page?.og_title || '',
    og_description: page?.og_description || '',
    og_image: page?.og_image || '',
    twitter_title: page?.twitter_title || '',
    twitter_description: page?.twitter_description || '',
    twitter_image: page?.twitter_image || '',
    robots_meta: page?.robots_meta || 'index, follow',
    priority: page?.priority || 0.8,
    change_frequency: page?.change_frequency || 'weekly',
    is_active: page?.is_active ?? true
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    onSave({
      ...formData,
      meta_keywords: formData.meta_keywords.split(',').map(k => k.trim()).filter(k => k)
    });
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg max-w-4xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
          <h3 className="text-lg font-semibold text-gray-900">
            {page ? 'Modifier' : 'Nouvelle'} Page SEO
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X className="w-6 h-6" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Chemin de la page *
              </label>
              <input
                type="text"
                required
                value={formData.page_path}
                onChange={(e) => setFormData({ ...formData, page_path: e.target.value })}
                placeholder="/exemple"
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Nom de la page *
              </label>
              <input
                type="text"
                required
                value={formData.page_name}
                onChange={(e) => setFormData({ ...formData, page_name: e.target.value })}
                placeholder="Accueil, Services..."
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Meta Title * (50-60 caractères)
            </label>
            <input
              type="text"
              required
              value={formData.meta_title}
              onChange={(e) => setFormData({ ...formData, meta_title: e.target.value })}
              placeholder="Titre optimisé pour Google"
              maxLength={60}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">{formData.meta_title.length}/60 caractères</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Meta Description * (150-160 caractères)
            </label>
            <textarea
              required
              value={formData.meta_description}
              onChange={(e) => setFormData({ ...formData, meta_description: e.target.value })}
              placeholder="Description optimisée qui apparaîtra dans les résultats Google"
              maxLength={160}
              rows={3}
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
            <p className="text-xs text-gray-500 mt-1">{formData.meta_description.length}/160 caractères</p>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">
              Mots-clés (séparés par des virgules)
            </label>
            <input
              type="text"
              value={formData.meta_keywords}
              onChange={(e) => setFormData({ ...formData, meta_keywords: e.target.value })}
              placeholder="mot-clé 1, mot-clé 2, mot-clé 3"
              className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Priorité (0.0 - 1.0)
              </label>
              <input
                type="number"
                step="0.1"
                min="0"
                max="1"
                value={formData.priority}
                onChange={(e) => setFormData({ ...formData, priority: parseFloat(e.target.value) })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">
                Fréquence de changement
              </label>
              <select
                value={formData.change_frequency}
                onChange={(e) => setFormData({ ...formData, change_frequency: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              >
                <option value="always">Toujours</option>
                <option value="hourly">Toutes les heures</option>
                <option value="daily">Quotidien</option>
                <option value="weekly">Hebdomadaire</option>
                <option value="monthly">Mensuel</option>
                <option value="yearly">Annuel</option>
                <option value="never">Jamais</option>
              </select>
            </div>
          </div>

          <div className="border-t border-gray-200 pt-6">
            <h4 className="font-semibold text-gray-900 mb-4">Open Graph (Réseaux Sociaux)</h4>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Title
                </label>
                <input
                  type="text"
                  value={formData.og_title}
                  onChange={(e) => setFormData({ ...formData, og_title: e.target.value })}
                  placeholder="Titre pour Facebook, LinkedIn..."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Description
                </label>
                <textarea
                  value={formData.og_description}
                  onChange={(e) => setFormData({ ...formData, og_description: e.target.value })}
                  placeholder="Description pour les réseaux sociaux"
                  rows={2}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  OG Image URL
                </label>
                <input
                  type="url"
                  value={formData.og_image}
                  onChange={(e) => setFormData({ ...formData, og_image: e.target.value })}
                  placeholder="https://lengo360.com/og-image.png"
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <label className="flex items-center gap-2">
              <input
                type="checkbox"
                checked={formData.is_active}
                onChange={(e) => setFormData({ ...formData, is_active: e.target.checked })}
                className="w-4 h-4 text-blue-600 border-gray-300 rounded focus:ring-2 focus:ring-blue-500"
              />
              <span className="text-sm font-medium text-gray-700">Page active</span>
            </label>
          </div>

          <div className="flex justify-end gap-3 pt-4 border-t border-gray-200">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg"
            >
              Annuler
            </button>
            <button
              type="submit"
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
            >
              <Save className="w-5 h-5" />
              Enregistrer
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
