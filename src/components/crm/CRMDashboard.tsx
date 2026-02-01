import { useState, useEffect } from 'react';
import { Users, DollarSign, CheckCircle, TrendingUp, Calendar, Activity, Target } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

export default function CRMDashboard() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState({
    totalContacts: 0,
    newContacts: 0,
    totalOpportunities: 0,
    opportunitiesValue: 0,
    tasksTotal: 0,
    tasksCompleted: 0,
    interactionsToday: 0,
    conversionRate: 0
  });
  const [recentActivities, setRecentActivities] = useState<any[]>([]);
  const [upcomingTasks, setUpcomingTasks] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDashboardData();
  }, []);

  const fetchDashboardData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const today = new Date();
      const thirtyDaysAgo = new Date(today.getTime() - 30 * 24 * 60 * 60 * 1000);

      const [
        contactsResult,
        newContactsResult,
        opportunitiesResult,
        tasksResult,
        interactionsResult,
        upcomingTasksResult
      ] = await Promise.all([
        supabase
          .from('crm_contacts')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform'),
        supabase
          .from('crm_contacts')
          .select('id', { count: 'exact', head: true })
          .eq('company_id', profile.company_id)
          .neq('organization', 'Lengo360 Platform')
          .gte('created_at', thirtyDaysAgo.toISOString()),
        supabase
          .from('crm_opportunities')
          .select('value, stage, contact:crm_contacts!inner(organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .neq('stage', 'closed_lost'),
        supabase
          .from('crm_tasks')
          .select('status, contact:crm_contacts!inner(organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform'),
        supabase
          .from('crm_interactions')
          .select('id, contact:crm_contacts!inner(organization)', { count: 'exact', head: true })
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .gte('completed_at', today.toISOString().split('T')[0]),
        supabase
          .from('crm_tasks')
          .select('*, contact:crm_contacts!inner(first_name, last_name, organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .eq('status', 'todo')
          .not('due_date', 'is', null)
          .order('due_date', { ascending: true })
          .limit(5)
      ]);

      const opportunities = opportunitiesResult.data || [];
      const tasks = tasksResult.data || [];
      const totalOpportunities = opportunities.length;
      const totalValue = opportunities.reduce((sum, opp) => sum + parseFloat(opp.value || 0), 0);
      const wonOpportunities = opportunities.filter(o => o.stage === 'closed_won').length;

      setStats({
        totalContacts: contactsResult.count || 0,
        newContacts: newContactsResult.count || 0,
        totalOpportunities,
        opportunitiesValue: totalValue,
        tasksTotal: tasks.length,
        tasksCompleted: tasks.filter(t => t.status === 'completed').length,
        interactionsToday: interactionsResult.count || 0,
        conversionRate: totalOpportunities > 0 ? Math.round((wonOpportunities / totalOpportunities) * 100) : 0
      });

      setUpcomingTasks(upcomingTasksResult.data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Tableau de Bord CRM</h2>
        <p className="text-gray-600 mt-1">Vue d'ensemble de vos activités commerciales</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <Users size={32} />
            <span className="text-2xl font-bold">{stats.totalContacts}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Contacts</h3>
          <p className="text-sm opacity-90">+{stats.newContacts} ce mois</p>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <DollarSign size={32} />
            <span className="text-2xl font-bold">{stats.totalOpportunities}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Opportunités</h3>
          <p className="text-sm opacity-90">{(stats.opportunitiesValue / 1000000).toFixed(1)}M {currency} en pipeline</p>
        </div>

        <div className="bg-gradient-to-br from-blue-600 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <CheckCircle size={32} />
            <span className="text-2xl font-bold">{stats.tasksCompleted}/{stats.tasksTotal}</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Tâches</h3>
          <p className="text-sm opacity-90">
            {stats.tasksTotal > 0 ? Math.round((stats.tasksCompleted / stats.tasksTotal) * 100) : 0}% complétées
          </p>
        </div>

        <div className="bg-gradient-to-br from-purple-500 to-purple-600 rounded-xl p-6 text-white">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp size={32} />
            <span className="text-2xl font-bold">{stats.conversionRate}%</span>
          </div>
          <h3 className="text-lg font-semibold mb-1">Conversion</h3>
          <p className="text-sm opacity-90">{stats.interactionsToday} interactions aujourd'hui</p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Calendar size={20} className="text-blue-600" />
            Tâches À Venir
          </h3>
          {upcomingTasks.length > 0 ? (
            <div className="space-y-3">
              {upcomingTasks.map((task) => {
                const isOverdue = new Date(task.due_date) < new Date();
                return (
                  <div key={task.id} className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                    <div className="flex-1">
                      <h4 className="font-medium text-gray-900">{task.title}</h4>
                      {task.contact && (
                        <p className="text-sm text-gray-600">
                          {task.contact.first_name} {task.contact.last_name}
                        </p>
                      )}
                      <p className={`text-sm mt-1 ${isOverdue ? 'text-red-600 font-semibold' : 'text-gray-600'}`}>
                        {isOverdue ? '⚠️ En retard - ' : ''}
                        {new Date(task.due_date).toLocaleDateString('fr-FR')}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <p className="text-gray-500 text-center py-8">Aucune tâche à venir</p>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <Target size={20} className="text-blue-600" />
            Performance Commerciale
          </h3>
          <div className="space-y-4">
            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Taux de complétion des tâches</span>
                <span className="font-semibold text-gray-900">
                  {stats.tasksTotal > 0 ? Math.round((stats.tasksCompleted / stats.tasksTotal) * 100) : 0}%
                </span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-blue-600 rounded-full h-2 transition-all"
                  style={{
                    width: `${stats.tasksTotal > 0 ? (stats.tasksCompleted / stats.tasksTotal) * 100 : 0}%`
                  }}
                />
              </div>
            </div>

            <div>
              <div className="flex justify-between text-sm mb-2">
                <span className="text-gray-600">Taux de conversion</span>
                <span className="font-semibold text-gray-900">{stats.conversionRate}%</span>
              </div>
              <div className="w-full bg-gray-200 rounded-full h-2">
                <div
                  className="bg-green-500 rounded-full h-2 transition-all"
                  style={{ width: `${stats.conversionRate}%` }}
                />
              </div>
            </div>

            <div className="pt-4 border-t border-gray-200">
              <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                <span className="text-sm font-medium text-blue-900">Valeur moyenne opportunité</span>
                <span className="text-lg font-bold text-blue-600">
                  {stats.totalOpportunities > 0
                    ? Math.round(stats.opportunitiesValue / stats.totalOpportunities).toLocaleString('fr-FR')
                    : 0}{' '}
                  {currency}
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-gradient-to-r from-blue-600 to-blue-600 rounded-xl p-8 text-white">
        <div className="flex items-center gap-4">
          <Activity size={48} />
          <div>
            <h3 className="text-2xl font-bold mb-2">Votre CRM est opérationnel !</h3>
            <p className="text-white/90">
              Suivez vos contacts, gérez vos opportunités et automatisez vos processus commerciaux.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
