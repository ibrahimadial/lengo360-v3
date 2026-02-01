import { useState, useEffect } from 'react';
import { BarChart3, TrendingUp, DollarSign, Users, Target, Calendar, Download } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function ReportsAnalytics() {
  const { currency } = useCompanyCurrency();
  const [dateRange, setDateRange] = useState('30');
  const [loading, setLoading] = useState(true);
  const [analytics, setAnalytics] = useState({
    totalContacts: 0,
    newContacts: 0,
    totalOpportunities: 0,
    opportunitiesWon: 0,
    opportunitiesLost: 0,
    totalValue: 0,
    averageValue: 0,
    conversionRate: 0,
    totalInteractions: 0,
    totalTasks: 0,
    completedTasks: 0,
    avgTaskCompletionTime: 0,
    contactsByStage: {} as any,
    opportunitiesByStage: {} as any,
    interactionsByType: {} as any,
    revenueByMonth: [] as any[]
  });

  useEffect(() => {
    fetchAnalytics();
  }, [dateRange]);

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

      const daysAgo = parseInt(dateRange);
      const startDate = new Date();
      startDate.setDate(startDate.getDate() - daysAgo);

      const [
        contactsResult,
        newContactsResult,
        opportunitiesResult,
        interactionsResult,
        tasksResult
      ] = await Promise.all([
        supabase
          .from('crm_contacts')
          .select('lifecycle_stage')
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform'),
        supabase
          .from('crm_contacts')
          .select('id')
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform')
          .gte('created_at', startDate.toISOString()),
        supabase
          .from('crm_opportunities')
          .select('*, contact:crm_contacts!inner(organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform'),
        supabase
          .from('crm_interactions')
          .select('type, contact:crm_contacts!inner(organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .gte('created_at', startDate.toISOString()),
        supabase
          .from('crm_tasks')
          .select('status, created_at, completed_at, contact:crm_contacts!inner(organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
      ]);

      const contacts = contactsResult.data || [];
      const opportunities = opportunitiesResult.data || [];
      const interactions = interactionsResult.data || [];
      const tasks = tasksResult.data || [];

      const contactsByStage = contacts.reduce((acc: any, c) => {
        acc[c.lifecycle_stage] = (acc[c.lifecycle_stage] || 0) + 1;
        return acc;
      }, {});

      const opportunitiesByStage = opportunities.reduce((acc: any, o) => {
        acc[o.stage] = (acc[o.stage] || 0) + 1;
        return acc;
      }, {});

      const interactionsByType = interactions.reduce((acc: any, i) => {
        acc[i.type] = (acc[i.type] || 0) + 1;
        return acc;
      }, {});

      const totalValue = opportunities.reduce((sum, o) => sum + parseFloat(o.value || 0), 0);
      const wonOpps = opportunities.filter(o => o.stage === 'closed_won');
      const lostOpps = opportunities.filter(o => o.stage === 'closed_lost');

      const completedTasks = tasks.filter(t => t.status === 'completed');
      const avgCompletionTime = completedTasks.length > 0
        ? completedTasks.reduce((sum, t) => {
            if (t.completed_at && t.created_at) {
              const diff = new Date(t.completed_at).getTime() - new Date(t.created_at).getTime();
              return sum + diff / (1000 * 60 * 60 * 24);
            }
            return sum;
          }, 0) / completedTasks.length
        : 0;

      setAnalytics({
        totalContacts: contacts.length,
        newContacts: newContactsResult.data?.length || 0,
        totalOpportunities: opportunities.length,
        opportunitiesWon: wonOpps.length,
        opportunitiesLost: lostOpps.length,
        totalValue,
        averageValue: opportunities.length > 0 ? totalValue / opportunities.length : 0,
        conversionRate: opportunities.length > 0 ? (wonOpps.length / opportunities.length) * 100 : 0,
        totalInteractions: interactions.length,
        totalTasks: tasks.length,
        completedTasks: completedTasks.length,
        avgTaskCompletionTime: avgCompletionTime,
        contactsByStage,
        opportunitiesByStage,
        interactionsByType,
        revenueByMonth: []
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const exportReport = () => {
    const report = {
      date: new Date().toLocaleDateString('fr-FR'),
      period: `${dateRange} derniers jours`,
      ...analytics
    };
    const blob = new Blob([JSON.stringify(report, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `rapport-crm-${new Date().toISOString().split('T')[0]}.json`;
    a.click();
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Rapports & Analyses</h2>
          <p className="text-gray-600 mt-1">Vue d'ensemble des performances CRM</p>
        </div>
        <div className="flex gap-3">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="7">7 derniers jours</option>
            <option value="30">30 derniers jours</option>
            <option value="90">90 derniers jours</option>
            <option value="365">Cette année</option>
          </select>
          <button
            onClick={exportReport}
            className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg flex items-center gap-2 font-medium"
          >
            <Download size={20} />
            Exporter
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Users size={32} />
            <span className="text-3xl font-bold">{analytics.totalContacts}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Contacts Total</h3>
          <p className="text-sm opacity-90">+{analytics.newContacts} cette période</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Target size={32} />
            <span className="text-3xl font-bold">{analytics.totalOpportunities}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Opportunités</h3>
          <p className="text-sm opacity-90">{analytics.conversionRate.toFixed(1)}% de conversion</p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <DollarSign size={32} />
            <span className="text-2xl font-bold">{(analytics.totalValue / 1000000).toFixed(1)}M</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Valeur Pipeline</h3>
          <p className="text-sm opacity-90">{analytics.averageValue.toLocaleString('fr-FR')} {currency} moy.</p>
        </div>

        <div className="bg-gradient-to-br from-orange-500 to-orange-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp size={32} />
            <span className="text-3xl font-bold">{analytics.totalInteractions}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Interactions</h3>
          <p className="text-sm opacity-90">Cette période</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <BarChart3 size={20} className="text-blue-600" />
            Contacts par Statut
          </h3>
          <div className="space-y-3">
            {Object.entries(analytics.contactsByStage).map(([stage, count]: [string, any]) => (
              <div key={stage}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700 capitalize">{stage}</span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-blue-600 rounded-full h-2 transition-all"
                    style={{ width: `${(count / analytics.totalContacts) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Target size={20} className="text-blue-600" />
            Pipeline des Opportunités
          </h3>
          <div className="space-y-3">
            {Object.entries(analytics.opportunitiesByStage).map(([stage, count]: [string, any]) => (
              <div key={stage}>
                <div className="flex justify-between text-sm mb-1">
                  <span className="text-gray-700 capitalize">{stage}</span>
                  <span className="font-semibold text-gray-900">{count}</span>
                </div>
                <div className="w-full bg-gray-200 rounded-full h-2">
                  <div
                    className="bg-green-600 rounded-full h-2 transition-all"
                    style={{ width: `${(count / analytics.totalOpportunities) * 100}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-blue-600" />
            Interactions par Type
          </h3>
          <div className="space-y-3">
            {Object.entries(analytics.interactionsByType).map(([type, count]: [string, any]) => (
              <div key={type} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <span className="text-gray-700 capitalize">{type}</span>
                <span className="font-bold text-blue-600">{count}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp size={20} className="text-blue-600" />
            Performance Globale
          </h3>
          <div className="space-y-4">
            <div className="p-4 bg-blue-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-700">Taux de conversion</span>
                <span className="text-xl font-bold text-blue-600">{analytics.conversionRate.toFixed(1)}%</span>
              </div>
              <div className="text-xs text-gray-600">
                {analytics.opportunitiesWon} gagnées / {analytics.totalOpportunities} totales
              </div>
            </div>

            <div className="p-4 bg-green-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-700">Tâches complétées</span>
                <span className="text-xl font-bold text-green-600">
                  {analytics.totalTasks > 0 ? Math.round((analytics.completedTasks / analytics.totalTasks) * 100) : 0}%
                </span>
              </div>
              <div className="text-xs text-gray-600">
                {analytics.completedTasks} / {analytics.totalTasks} tâches
              </div>
            </div>

            <div className="p-4 bg-purple-50 rounded-lg">
              <div className="flex justify-between items-center mb-2">
                <span className="text-sm text-gray-700">Temps moyen de complétion</span>
                <span className="text-xl font-bold text-purple-600">
                  {analytics.avgTaskCompletionTime.toFixed(1)}j
                </span>
              </div>
              <div className="text-xs text-gray-600">Moyenne des tâches terminées</div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-8 text-white">
        <div className="flex items-start gap-6">
          <BarChart3 size={48} />
          <div>
            <h3 className="text-2xl font-bold mb-2">Analyse Complète Disponible</h3>
            <p className="text-white/90 mb-4">
              Accédez à des rapports détaillés sur vos performances commerciales, avec des insights
              actionnables pour améliorer vos résultats.
            </p>
            <div className="flex gap-4 text-sm">
              <div>
                <div className="font-semibold">Période analysée</div>
                <div className="opacity-90">{dateRange} derniers jours</div>
              </div>
              <div>
                <div className="font-semibold">Opportunités gagnées</div>
                <div className="opacity-90">{analytics.opportunitiesWon}</div>
              </div>
              <div>
                <div className="font-semibold">Opportunités perdues</div>
                <div className="opacity-90">{analytics.opportunitiesLost}</div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
