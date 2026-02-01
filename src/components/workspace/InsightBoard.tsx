import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, TrendingDown, Users, Heart, AlertTriangle, Calendar, DollarSign, Clock, Target, CheckCircle, Sparkles, X } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface MoodStats {
  average: number;
  trend: number;
  totalResponses: number;
  distribution: { [key: number]: number };
}

interface Alert {
  type: 'warning' | 'danger' | 'info';
  message: string;
  icon: any;
}

interface InsightBoardProps {
  onClose?: () => void;
}

export default function InsightBoard({ onClose }: InsightBoardProps = {}) {
  const [companyId, setCompanyId] = useState<string>('');
  const [moodStats, setMoodStats] = useState<MoodStats | null>(null);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedPeriod, setSelectedPeriod] = useState<'week' | 'month'>('week');
  const [yiriSummary, setYiriSummary] = useState<string>('');
  const { user } = useAuth();

  useEffect(() => {
    loadInsights();
  }, [user, selectedPeriod]);

  const loadInsights = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, role')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      if (profile.role !== 'dg' && profile.role !== 'rh') {
        alert('Accès réservé au Directeur Général et RH uniquement');
        return;
      }

      setCompanyId(profile.company_id);

      await Promise.all([
        loadMoodStats(profile.company_id),
        loadAlerts(profile.company_id),
        generateYiriSummary(profile.company_id)
      ]);

      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const loadMoodStats = async (companyId: string) => {
    const daysAgo = selectedPeriod === 'week' ? 7 : 30;
    const startDate = new Date();
    startDate.setDate(startDate.getDate() - daysAgo);

    const { data } = await supabase
      .from('work_health')
      .select('mood, date')
      .eq('company_id', companyId)
      .gte('date', startDate.toISOString().split('T')[0])
      .order('date', { ascending: false });

    if (!data || data.length === 0) {
      setMoodStats({ average: 0, trend: 0, totalResponses: 0, distribution: {} });
      return;
    }

    const total = data.reduce((sum, item) => sum + item.mood, 0);
    const average = total / data.length;

    const halfPoint = Math.floor(data.length / 2);
    const recentAvg = data.slice(0, halfPoint).reduce((sum, item) => sum + item.mood, 0) / halfPoint || 0;
    const olderAvg = data.slice(halfPoint).reduce((sum, item) => sum + item.mood, 0) / (data.length - halfPoint) || 0;
    const trend = ((recentAvg - olderAvg) / olderAvg) * 100;

    const distribution: { [key: number]: number } = {};
    data.forEach(item => {
      distribution[item.mood] = (distribution[item.mood] || 0) + 1;
    });

    setMoodStats({ average, trend, totalResponses: data.length, distribution });
  };

  const loadAlerts = async (companyId: string) => {
    const alertsList: Alert[] = [];

    const { data: projects } = await supabase
      .from('projects')
      .select('name, end_date, status')
      .eq('company_id', companyId)
      .eq('status', 'in_progress');

    if (projects) {
      const now = new Date();
      const riskyProjects = projects.filter(p => {
        const endDate = new Date(p.end_date);
        const daysLeft = (endDate.getTime() - now.getTime()) / (1000 * 60 * 60 * 24);
        return daysLeft < 7 && daysLeft > 0;
      });

      if (riskyProjects.length > 0) {
        alertsList.push({
          type: 'warning',
          message: `${riskyProjects.length} projet${riskyProjects.length > 1 ? 's' : ''} risque${riskyProjects.length === 1 ? '' : 'nt'} un retard`,
          icon: Clock
        });
      }
    }

    const { data: customers } = await supabase
      .from('customers')
      .select('name, updated_at')
      .eq('company_id', companyId);

    if (customers) {
      const now = new Date();
      const inactiveCustomers = customers.filter(c => {
        const lastUpdate = new Date(c.updated_at);
        const daysSince = (now.getTime() - lastUpdate.getTime()) / (1000 * 60 * 60 * 24);
        return daysSince > 15;
      });

      if (inactiveCustomers.length > 0) {
        alertsList.push({
          type: 'info',
          message: `${inactiveCustomers.length} client${inactiveCustomers.length > 1 ? 's' : ''} inactif${inactiveCustomers.length > 1 ? 's' : ''} depuis 15 jours`,
          icon: Users
        });
      }
    }

    const todayMood = await supabase
      .from('work_health')
      .select('mood')
      .eq('company_id', companyId)
      .eq('date', new Date().toISOString().split('T')[0]);

    if (todayMood.data) {
      const lowMoodCount = todayMood.data.filter(m => m.mood <= 2).length;
      if (lowMoodCount > 0) {
        alertsList.push({
          type: 'danger',
          message: `${lowMoodCount} employé${lowMoodCount > 1 ? 's' : ''} signale${lowMoodCount === 1 ? '' : 'nt'} un moral faible aujourd'hui`,
          icon: Heart
        });
      }
    }

    setAlerts(alertsList);
  };

  const generateYiriSummary = async (companyId: string) => {
    if (!moodStats) return;

    const summaries = [
      "L'énergie globale de l'équipe est stable cette semaine.",
      "Une légère baisse de motivation est observée, pensez à organiser une activité d'équipe.",
      "L'équipe affiche un excellent moral ! Continuez sur cette lancée.",
      "Certains membres montrent des signes de fatigue, envisagez des ajustements de charge.",
      "Le climat interne est positif, avec une bonne dynamique collaborative."
    ];

    const trendText = moodStats.trend > 10 ? 'en hausse' : moodStats.trend < -10 ? 'en baisse' : 'stable';
    const summaryText = `L'énergie globale de l'équipe est ${trendText} de ${Math.abs(Math.round(moodStats.trend))}% cette semaine.`;

    setYiriSummary(summaryText);
  };

  const getMoodEmoji = (mood: number) => {
    const emojis = ['😞', '😔', '😐', '🙂', '😄'];
    return emojis[mood - 1] || '😐';
  };

  const getMoodLabel = (mood: number) => {
    const labels = ['Démotivé', 'Fatigué', 'Neutre', 'Bien', 'Motivé'];
    return labels[mood - 1] || 'N/A';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="flex-1 flex flex-col bg-gray-50 overflow-hidden">
      <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between flex-shrink-0">
        <div>
          <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-3">
            <BarChart3 size={28} className="text-blue-600" />
            Insight Board
          </h1>
          <p className="text-sm text-gray-600 mt-1">Vue dirigeants</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            <button
              onClick={() => setSelectedPeriod('week')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedPeriod === 'week'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Cette semaine
            </button>
            <button
              onClick={() => setSelectedPeriod('month')}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                selectedPeriod === 'month'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-200 text-gray-700 hover:bg-gray-300'
              }`}
            >
              Ce mois
            </button>
          </div>
          {onClose && (
            <button
              onClick={onClose}
              className="p-2 text-gray-500 hover:text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
              title="Fermer"
            >
              <X size={24} />
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6">{/* Rest of the content */}

      {yiriSummary && (
        <div className="bg-gradient-to-r from-purple-50 to-blue-50 border border-purple-200 rounded-xl p-6">
          <div className="flex items-start gap-4">
            <div className="p-3 bg-purple-100 rounded-lg">
              <Sparkles size={24} className="text-purple-600" />
            </div>
            <div className="flex-1">
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Résumé Yiri IA</h3>
              <p className="text-gray-700">{yiriSummary}</p>
            </div>
          </div>
        </div>
      )}

      {alerts.length > 0 && (
        <div className="bg-white rounded-xl shadow-md p-6">
          <h2 className="text-xl font-bold text-gray-900 mb-4 flex items-center gap-2">
            <AlertTriangle size={24} className="text-orange-600" />
            Alertes et Notifications
          </h2>
          <div className="space-y-3">
            {alerts.map((alert, index) => {
              const Icon = alert.icon;
              const colors = {
                warning: 'bg-yellow-50 border-yellow-300 text-yellow-800',
                danger: 'bg-red-50 border-red-300 text-red-800',
                info: 'bg-blue-50 border-blue-300 text-blue-800'
              };
              return (
                <div
                  key={index}
                  className={`flex items-center gap-3 p-4 rounded-lg border ${colors[alert.type]}`}
                >
                  <Icon size={20} />
                  <span className="font-medium">{alert.message}</span>
                </div>
              );
            })}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Bien-être Moyen</h3>
            <Heart size={24} className="text-red-500" />
          </div>
          <div className="text-4xl font-bold text-gray-900 mb-2">
            {moodStats ? moodStats.average.toFixed(1) : '0'} / 5
          </div>
          <div className="flex items-center gap-2">
            {moodStats && moodStats.trend > 0 ? (
              <>
                <TrendingUp size={20} className="text-green-600" />
                <span className="text-green-600 font-medium">+{moodStats.trend.toFixed(1)}%</span>
              </>
            ) : (
              <>
                <TrendingDown size={20} className="text-red-600" />
                <span className="text-red-600 font-medium">{moodStats?.trend.toFixed(1)}%</span>
              </>
            )}
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Participation</h3>
            <Users size={24} className="text-blue-600" />
          </div>
          <div className="text-4xl font-bold text-gray-900 mb-2">
            {moodStats?.totalResponses || 0}
          </div>
          <span className="text-gray-600">Réponses collectées</span>
        </div>

        <div className="bg-white rounded-xl shadow-md p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Période</h3>
            <Calendar size={24} className="text-purple-600" />
          </div>
          <div className="text-2xl font-bold text-gray-900 mb-2">
            {selectedPeriod === 'week' ? '7 derniers jours' : '30 derniers jours'}
          </div>
          <span className="text-gray-600">Analyse en cours</span>
        </div>
      </div>

      {moodStats && Object.keys(moodStats.distribution).length > 0 && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6">Distribution du moral</h2>
            <div className="space-y-4">
              {[5, 4, 3, 2, 1].map(mood => {
                const count = moodStats.distribution[mood] || 0;
                const percentage = moodStats.totalResponses > 0
                  ? (count / moodStats.totalResponses) * 100
                  : 0;

                return (
                  <div key={mood} className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="text-2xl">{getMoodEmoji(mood)}</span>
                        <span className="font-medium text-gray-700">{getMoodLabel(mood)}</span>
                      </div>
                      <span className="text-sm text-gray-600">
                        {count} ({percentage.toFixed(0)}%)
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-3">
                      <div
                        className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="bg-white rounded-xl shadow-md p-6">
            <h2 className="text-xl font-bold text-gray-900 mb-6 flex items-center gap-2">
              <Target size={24} className="text-blue-600" />
              Objectifs stratégiques
            </h2>
            <div className="space-y-6">
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900">Objectifs RH Q4</span>
                  <span className="text-sm font-bold text-blue-600">74%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-1">
                  <div
                    className="bg-gradient-to-r from-blue-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: '74%' }}
                  />
                </div>
                <p className="text-xs text-gray-600">Cible trimestrielle en bonne voie</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900">Croissance commerciale</span>
                  <span className="text-sm font-bold text-emerald-600">92%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-1">
                  <div
                    className="bg-gradient-to-r from-emerald-500 to-green-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: '92%' }}
                  />
                </div>
                <p className="text-xs text-gray-600">Excellent rythme, objectif proche</p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900">Satisfaction client</span>
                  <span className="text-sm font-bold text-amber-600">58%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-1">
                  <div
                    className="bg-gradient-to-r from-amber-500 to-orange-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: '58%' }}
                  />
                </div>
                <p className="text-xs text-red-600 flex items-center gap-1">
                  <AlertTriangle size={12} />
                  Risque de non-atteinte
                </p>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="font-semibold text-gray-900">Innovation produit</span>
                  <span className="text-sm font-bold text-blue-600">81%</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-3 mb-1">
                  <div
                    className="bg-gradient-to-r from-cyan-500 to-blue-600 h-3 rounded-full transition-all duration-500"
                    style={{ width: '81%' }}
                  />
                </div>
                <p className="text-xs text-gray-600">Progression constante</p>
              </div>

              <div className="mt-6 pt-6 border-t border-gray-200">
                <div className="flex items-start gap-3 bg-blue-50 rounded-lg p-4">
                  <Sparkles size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
                  <div>
                    <p className="text-sm font-medium text-gray-900 mb-1">Analyse Yiri IA</p>
                    <p className="text-sm text-gray-700">
                      Les objectifs RH avancent à 74% de la cible Q4. L'objectif satisfaction client nécessite une attention immédiate avec un plan d'action correctif.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
      </div>
    </div>
  );
}
