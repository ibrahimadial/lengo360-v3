import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, Users, MapPin, Award, Eye, Target, Network } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function NetworkAnalytics() {
  const [analytics, setAnalytics] = useState<any>({
    profileViews: [],
    sectorInterests: [],
    opportunitiesByRegion: [],
    influenceScore: 0,
    connections: 0,
    messagesSent: 0,
    opportunitiesCreated: 0
  });
  const [loading, setLoading] = useState(true);
  const [hasNimbaVerified, setHasNimbaVerified] = useState(false);

  useEffect(() => {
    checkNimbaVerified();
    fetchAnalytics();
  }, []);

  const checkNimbaVerified = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: packData } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          network_packs!inner(slug, name)
        `)
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      setHasNimbaVerified(packData?.network_packs?.slug === 'nimba-verified');
    } catch (error) {
    }
  };

  const fetchAnalytics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [connectionsData, opportunitiesData, messagesData] = await Promise.all([
        supabase
          .from('network_connections')
          .select('*')
          .or(`requester_company_id.eq.${profile.company_id},receiver_company_id.eq.${profile.company_id}`)
          .eq('status', 'accepted'),
        supabase
          .from('business_opportunities')
          .select('*')
          .eq('company_id', profile.company_id),
        supabase
          .from('messages')
          .select('*')
          .eq('sender_company_id', profile.company_id)
      ]);

      const influenceScore = Math.min(100,
        (connectionsData.data?.length || 0) * 5 +
        (opportunitiesData.data?.length || 0) * 10 +
        (messagesData.data?.length || 0) * 2
      );

      setAnalytics({
        profileViews: generateMockProfileViews(),
        sectorInterests: generateMockSectorInterests(),
        opportunitiesByRegion: generateMockOpportunitiesByRegion(),
        influenceScore,
        connections: connectionsData.data?.length || 0,
        messagesSent: messagesData.data?.length || 0,
        opportunitiesCreated: opportunitiesData.data?.length || 0
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const generateMockProfileViews = () => {
    const companies = ['Tech Solutions SA', 'African Trade Co', 'Global Ventures Ltd', 'Innovation Hub', 'Business Partners'];
    return companies.map((name, i) => ({
      company: name,
      views: Math.floor(Math.random() * 50) + 10,
      lastViewed: new Date(Date.now() - Math.random() * 7 * 24 * 60 * 60 * 1000).toISOString()
    }));
  };

  const generateMockSectorInterests = () => {
    const sectors = [
      { name: 'Technologies', count: 45 },
      { name: 'Commerce', count: 32 },
      { name: 'Services', count: 28 },
      { name: 'Agriculture', count: 15 },
      { name: 'Industrie', count: 12 }
    ];
    return sectors;
  };

  const generateMockOpportunitiesByRegion = () => {
    const regions = [
      { name: 'Abidjan', count: 28 },
      { name: 'Dakar', count: 18 },
      { name: 'Lagos', count: 15 },
      { name: 'Accra', count: 12 },
      { name: 'Autres', count: 8 }
    ];
    return regions;
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-12 h-12 border-4 border-amber-600 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!hasNimbaVerified) {
    return (
      <div className="bg-gradient-to-br from-amber-50 to-yellow-50 rounded-xl p-8 text-center">
        <div className="w-16 h-16 bg-amber-100 rounded-full flex items-center justify-center mx-auto mb-4">
          <Award className="text-amber-600" size={32} />
        </div>
        <h3 className="text-xl font-bold text-gray-900 mb-2">Analytics Réservées Nimba Verified</h3>
        <p className="text-gray-600 mb-6">
          Accédez aux statistiques avancées, analyses sectorielles et score d'influence avec Nimba Verified
        </p>
        <button className="bg-amber-600 hover:bg-amber-700 text-white px-6 py-3 rounded-lg font-medium transition">
          Passer à Nimba Verified
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-gradient-to-r from-amber-600 to-yellow-500 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold mb-2">Business Intelligence</h2>
            <p className="opacity-90">Tableau de bord analytique Nimba Verified</p>
          </div>
          <Award size={48} className="opacity-80" />
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-blue-100 rounded-lg">
              <TrendingUp className="text-blue-600" size={24} />
            </div>
            <span className="text-2xl font-bold text-blue-600">{analytics.influenceScore}</span>
          </div>
          <h3 className="font-semibold text-gray-900">Score d'Influence</h3>
          <p className="text-sm text-gray-600 mt-1">Sur 100</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-green-100 rounded-lg">
              <Users className="text-green-600" size={24} />
            </div>
            <span className="text-2xl font-bold text-green-600">{analytics.connections}</span>
          </div>
          <h3 className="font-semibold text-gray-900">Connexions</h3>
          <p className="text-sm text-gray-600 mt-1">Entreprises connectées</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Target className="text-purple-600" size={24} />
            </div>
            <span className="text-2xl font-bold text-purple-600">{analytics.opportunitiesCreated}</span>
          </div>
          <h3 className="font-semibold text-gray-900">Opportunités</h3>
          <p className="text-sm text-gray-600 mt-1">Créées</p>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 bg-amber-100 rounded-lg">
              <Network className="text-amber-600" size={24} />
            </div>
            <span className="text-2xl font-bold text-amber-600">{analytics.messagesSent}</span>
          </div>
          <h3 className="font-semibold text-gray-900">Messages</h3>
          <p className="text-sm text-gray-600 mt-1">Envoyés</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-4">
            <Eye className="text-blue-600" size={24} />
            <h3 className="text-lg font-bold text-gray-900">Qui Consulte Votre Profil</h3>
          </div>
          <div className="space-y-3">
            {analytics.profileViews.map((view: any, index: number) => (
              <div key={index} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{view.company}</p>
                  <p className="text-sm text-gray-600">
                    {new Date(view.lastViewed).toLocaleDateString('fr-FR')}
                  </p>
                </div>
                <span className="text-lg font-bold text-blue-600">{view.views}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
          <div className="flex items-center gap-3 mb-4">
            <BarChart3 className="text-green-600" size={24} />
            <h3 className="text-lg font-bold text-gray-900">Secteurs Qui Vous Recherchent</h3>
          </div>
          <div className="space-y-3">
            {analytics.sectorInterests.map((sector: any, index: number) => (
              <div key={index} className="space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-medium text-gray-900">{sector.name}</span>
                  <span className="text-sm font-semibold text-green-600">{sector.count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 h-2 rounded-full transition-all duration-500"
                    style={{ width: `${(sector.count / 50) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl p-6 shadow-sm border border-gray-200">
        <div className="flex items-center gap-3 mb-4">
          <MapPin className="text-purple-600" size={24} />
          <h3 className="text-lg font-bold text-gray-900">Cartographie des Opportunités par Région</h3>
        </div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4">
          {analytics.opportunitiesByRegion.map((region: any, index: number) => (
            <div key={index} className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 text-center">
              <p className="text-2xl font-bold text-purple-600 mb-1">{region.count}</p>
              <p className="text-sm font-medium text-gray-700">{region.name}</p>
            </div>
          ))}
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-xl p-6 border border-blue-200">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-blue-100 rounded-lg">
            <TrendingUp className="text-blue-600" size={24} />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Recommandations Intelligentes</h3>
            <ul className="space-y-2 text-gray-700">
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>Votre profil est très consulté par le secteur Technologies - Envisagez de créer des opportunités dans ce domaine</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>Vous avez {analytics.connections} connexions - Continuez à développer votre réseau pour augmenter votre score d'influence</span>
              </li>
              <li className="flex items-start gap-2">
                <span className="text-blue-600 mt-1">•</span>
                <span>La région d'Abidjan concentre le plus d'opportunités - Ciblez vos actions dans cette zone</span>
              </li>
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
