import { useState, useEffect } from 'react';
import { Lightbulb, AlertTriangle, TrendingUp, Target, Zap, Brain, CheckCircle, XCircle, Calendar, DollarSign, ArrowUp, ArrowDown, ArrowRight } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { formatCurrency } from '../../utils/formatCurrency';

interface Recommendation {
  id: string;
  type: 'info' | 'warning' | 'success' | 'danger';
  category: string;
  title: string;
  description: string;
  impact: 'low' | 'medium' | 'high';
  actionable: boolean;
  action?: string;
}

interface Forecast {
  period: string;
  revenue: number;
  expenses: number;
  netIncome: number;
  confidence: number;
}

interface Scenario {
  name: string;
  type: 'optimistic' | 'realistic' | 'pessimistic';
  revenue: number;
  expenses: number;
  netIncome: number;
  probability: number;
}

interface Alert {
  id: string;
  severity: 'info' | 'warning' | 'critical';
  title: string;
  message: string;
  metric: string;
  currentValue: number;
  threshold: number;
  timestamp: string;
}

export default function DecisionSupport() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [recommendations, setRecommendations] = useState<Recommendation[]>([]);
  const [forecasts, setForecasts] = useState<Forecast[]>([]);
  const [scenarios, setScenarios] = useState<Scenario[]>([]);
  const [alerts, setAlerts] = useState<Alert[]>([]);
  const [activeTab, setActiveTab] = useState<'recommendations' | 'forecasts' | 'scenarios' | 'alerts'>('recommendations');

  useEffect(() => {
    if (user) {
      fetchDecisionData();
    }
  }, [user]);

  const fetchDecisionData = async () => {
    try {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const endDate = new Date();
      const startDate = new Date();
      startDate.setMonth(startDate.getMonth() - 12);

      const { data: entries } = await supabase
        .from('accounting_entries')
        .select(`
          id,
          entry_date,
          description
        `)
        .eq('company_id', profile.company_id)
        .gte('entry_date', startDate.toISOString().split('T')[0])
        .lte('entry_date', endDate.toISOString().split('T')[0])
        .order('entry_date');

      if (entries && entries.length > 0) {
        const entryIds = entries.map(e => e.id);
        const { data: lines } = await supabase
          .from('accounting_entry_lines')
          .select('entry_id, account_number, debit, credit')
          .in('entry_id', entryIds);

        const { data: accounts } = await supabase
          .from('chart_of_accounts')
          .select('account_number, account_type')
          .eq('company_id', profile.company_id);

        const accountTypeMap = new Map(accounts?.map(a => [a.account_number, a.account_type]) || []);

        const enrichedEntries = entries.map(entry => {
          const entryLines = lines?.filter(l => l.entry_id === entry.id) || [];
          return {
            ...entry,
            lines: entryLines.map(line => ({
              ...line,
              account_type: accountTypeMap.get(line.account_number)
            }))
          };
        });

        generateRecommendations(enrichedEntries as any);
        generateForecasts(enrichedEntries as any);
        generateScenarios(enrichedEntries as any);
        generateAlerts(enrichedEntries as any);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const generateRecommendations = (entries: any[]) => {
    let revenue = 0;
    let expenses = 0;

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        const debit = parseFloat(line.debit || 0);
        const credit = parseFloat(line.credit || 0);

        if (line.account_type === 'Produits') {
          revenue += credit - debit;
        } else if (line.account_type === 'Charges') {
          expenses += debit - credit;
        }
      });
    });

    const netIncome = revenue - expenses;
    const profitMargin = revenue > 0 ? (netIncome / revenue) * 100 : 0;

    const recommendations: Recommendation[] = [];

    if (profitMargin < 10) {
      recommendations.push({
        id: '1',
        type: 'warning',
        category: 'Rentabilité',
        title: 'Marge bénéficiaire faible',
        description: `Votre marge nette actuelle est de ${profitMargin.toFixed(1)}%, ce qui est inférieur au seuil recommandé de 10%. Il est conseillé d'optimiser vos coûts ou d'augmenter vos prix.`,
        impact: 'high',
        actionable: true,
        action: 'Analyser les postes de dépenses les plus importants',
      });
    }

    if (profitMargin >= 20) {
      recommendations.push({
        id: '2',
        type: 'success',
        category: 'Rentabilité',
        title: 'Excellente performance financière',
        description: `Votre marge nette de ${profitMargin.toFixed(1)}% est excellente. C'est le moment idéal pour investir dans la croissance.`,
        impact: 'high',
        actionable: true,
        action: 'Considérer des investissements stratégiques',
      });
    }

    const expenseGrowth = expenses / revenue * 100;
    if (expenseGrowth > 80) {
      recommendations.push({
        id: '3',
        type: 'danger',
        category: 'Coûts',
        title: 'Charges élevées par rapport au CA',
        description: `Vos charges représentent ${expenseGrowth.toFixed(1)}% de votre chiffre d'affaires. Il est urgent d'optimiser vos coûts opérationnels.`,
        impact: 'high',
        actionable: true,
        action: 'Revoir les contrats fournisseurs et négocier',
      });
    }

    const monthlyRevenue = revenue / 12;
    const monthlyExpenses = expenses / 12;
    const cashRunway = monthlyExpenses > 0 ? Math.floor(netIncome / monthlyExpenses) : 0;

    if (cashRunway < 3 && netIncome > 0) {
      recommendations.push({
        id: '4',
        type: 'warning',
        category: 'Trésorerie',
        title: 'Autonomie financière limitée',
        description: `Avec vos résultats actuels, vous avez environ ${cashRunway} mois d'autonomie. Prévoyez des levées de fonds ou optimisez la trésorerie.`,
        impact: 'high',
        actionable: true,
        action: 'Mettre en place un plan de trésorerie à 6 mois',
      });
    }

    recommendations.push({
      id: '5',
      type: 'info',
      category: 'Fiscalité',
      title: 'Optimisation fiscale possible',
      description: 'Consultez votre expert-comptable pour identifier des opportunités d\'optimisation fiscale légale avant la clôture de l\'exercice.',
      impact: 'medium',
      actionable: true,
      action: 'Prendre rendez-vous avec votre expert-comptable',
    });

    if (netIncome > 0 && profitMargin > 15) {
      recommendations.push({
        id: '6',
        type: 'success',
        category: 'Investissement',
        title: 'Capacité d\'investissement disponible',
        description: 'Vos résultats positifs vous permettent d\'envisager des investissements dans de nouveaux équipements ou l\'embauche de personnel.',
        impact: 'medium',
        actionable: true,
        action: 'Établir un plan d\'investissement',
      });
    }

    setRecommendations(recommendations);
  };

  const generateForecasts = (entries: any[]) => {
    const monthlyData: Record<string, { revenue: number; expenses: number }> = {};

    entries.forEach(entry => {
      const date = new Date(entry.entry_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = { revenue: 0, expenses: 0 };
      }

      entry.lines?.forEach((line: any) => {
        const debit = parseFloat(line.debit || 0);
        const credit = parseFloat(line.credit || 0);

        if (line.account_type === 'Produits') {
          monthlyData[monthKey].revenue += credit - debit;
        } else if (line.account_type === 'Charges') {
          monthlyData[monthKey].expenses += debit - credit;
        }
      });
    });

    const months = Object.keys(monthlyData).sort();
    if (months.length < 3) {
      setForecasts([]);
      return;
    }

    const recentMonths = months.slice(-6);
    const avgRevenue = recentMonths.reduce((sum, month) => sum + monthlyData[month].revenue, 0) / recentMonths.length;
    const avgExpenses = recentMonths.reduce((sum, month) => sum + monthlyData[month].expenses, 0) / recentMonths.length;

    const revenueGrowth = recentMonths.length >= 2
      ? ((monthlyData[recentMonths[recentMonths.length - 1]].revenue - monthlyData[recentMonths[0]].revenue) / monthlyData[recentMonths[0]].revenue) / recentMonths.length
      : 0.05;

    const expenseGrowth = recentMonths.length >= 2
      ? ((monthlyData[recentMonths[recentMonths.length - 1]].expenses - monthlyData[recentMonths[0]].expenses) / monthlyData[recentMonths[0]].expenses) / recentMonths.length
      : 0.03;

    const forecasts: Forecast[] = [];
    const currentDate = new Date();

    for (let i = 1; i <= 6; i++) {
      const forecastDate = new Date(currentDate.getFullYear(), currentDate.getMonth() + i, 1);
      const forecastRevenue = avgRevenue * (1 + revenueGrowth * i);
      const forecastExpenses = avgExpenses * (1 + expenseGrowth * i);
      const confidence = Math.max(60 - i * 5, 40);

      forecasts.push({
        period: `${forecastDate.getFullYear()}-${String(forecastDate.getMonth() + 1).padStart(2, '0')}`,
        revenue: forecastRevenue,
        expenses: forecastExpenses,
        netIncome: forecastRevenue - forecastExpenses,
        confidence,
      });
    }

    setForecasts(forecasts);
  };

  const generateScenarios = (entries: any[]) => {
    let revenue = 0;
    let expenses = 0;

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        const debit = parseFloat(line.debit || 0);
        const credit = parseFloat(line.credit || 0);

        if (line.account_type === 'Produits') {
          revenue += credit - debit;
        } else if (line.account_type === 'Charges') {
          expenses += debit - credit;
        }
      });
    });

    const baseRevenue = revenue / 12;
    const baseExpenses = expenses / 12;

    const scenarios: Scenario[] = [
      {
        name: 'Scénario optimiste',
        type: 'optimistic',
        revenue: baseRevenue * 1.25,
        expenses: baseExpenses * 1.05,
        netIncome: baseRevenue * 1.25 - baseExpenses * 1.05,
        probability: 20,
      },
      {
        name: 'Scénario réaliste',
        type: 'realistic',
        revenue: baseRevenue * 1.10,
        expenses: baseExpenses * 1.08,
        netIncome: baseRevenue * 1.10 - baseExpenses * 1.08,
        probability: 60,
      },
      {
        name: 'Scénario pessimiste',
        type: 'pessimistic',
        revenue: baseRevenue * 0.90,
        expenses: baseExpenses * 1.03,
        netIncome: baseRevenue * 0.90 - baseExpenses * 1.03,
        probability: 20,
      },
    ];

    setScenarios(scenarios);
  };

  const generateAlerts = (entries: any[]) => {
    let revenue = 0;
    let expenses = 0;

    entries.forEach(entry => {
      entry.lines?.forEach((line: any) => {
        const debit = parseFloat(line.debit || 0);
        const credit = parseFloat(line.credit || 0);

        if (line.account_type === 'Produits') {
          revenue += credit - debit;
        } else if (line.account_type === 'Charges') {
          expenses += debit - credit;
        }
      });
    });

    const profitMargin = revenue > 0 ? (revenue - expenses) / revenue * 100 : 0;

    const alerts: Alert[] = [];

    if (profitMargin < 5) {
      alerts.push({
        id: '1',
        severity: 'critical',
        title: 'Marge critique',
        message: 'Votre marge bénéficiaire est inférieure à 5%, ce qui met en danger la viabilité de l\'entreprise.',
        metric: 'Marge nette',
        currentValue: profitMargin,
        threshold: 5,
        timestamp: new Date().toISOString(),
      });
    }

    const expenseRatio = revenue > 0 ? expenses / revenue * 100 : 0;
    if (expenseRatio > 85) {
      alerts.push({
        id: '2',
        severity: 'warning',
        title: 'Charges élevées',
        message: 'Vos charges représentent plus de 85% de votre chiffre d\'affaires.',
        metric: 'Ratio de charges',
        currentValue: expenseRatio,
        threshold: 85,
        timestamp: new Date().toISOString(),
      });
    }

    setAlerts(alerts);
  };

  const getRecommendationIcon = (type: string) => {
    switch (type) {
      case 'success':
        return <CheckCircle className="text-green-500" size={24} />;
      case 'warning':
        return <AlertTriangle className="text-yellow-500" size={24} />;
      case 'danger':
        return <XCircle className="text-red-500" size={24} />;
      default:
        return <Lightbulb className="text-blue-500" size={24} />;
    }
  };

  const getRecommendationColor = (type: string) => {
    switch (type) {
      case 'success':
        return 'bg-green-50 border-green-200';
      case 'warning':
        return 'bg-yellow-50 border-yellow-200';
      case 'danger':
        return 'bg-red-50 border-red-200';
      default:
        return 'bg-blue-50 border-blue-200';
    }
  };

  const getImpactBadge = (impact: string) => {
    const colors = {
      high: 'bg-red-100 text-red-800',
      medium: 'bg-yellow-100 text-yellow-800',
      low: 'bg-green-100 text-green-800',
    };
    return colors[impact as keyof typeof colors] || colors.low;
  };

  const getScenarioIcon = (type: string) => {
    switch (type) {
      case 'optimistic':
        return <ArrowUp className="text-green-500" size={20} />;
      case 'pessimistic':
        return <ArrowDown className="text-red-500" size={20} />;
      default:
        return <ArrowRight className="text-blue-500" size={20} />;
    }
  };

  const getScenarioColor = (type: string) => {
    switch (type) {
      case 'optimistic':
        return 'border-green-300 bg-green-50';
      case 'pessimistic':
        return 'border-red-300 bg-red-50';
      default:
        return 'border-blue-300 bg-blue-50';
    }
  };

  const getAlertColor = (severity: string) => {
    switch (severity) {
      case 'critical':
        return 'bg-red-100 border-red-300 text-red-900';
      case 'warning':
        return 'bg-yellow-100 border-yellow-300 text-yellow-900';
      default:
        return 'bg-blue-100 border-blue-300 text-blue-900';
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Aide à la décision</h2>
        <p className="text-gray-600 mt-1">Recommandations intelligentes, prévisions et analyses de scénarios</p>
      </div>

      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('recommendations')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'recommendations'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Lightbulb size={18} />
            Recommandations ({recommendations.length})
          </div>
        </button>
        <button
          onClick={() => setActiveTab('forecasts')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'forecasts'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <TrendingUp size={18} />
            Prévisions
          </div>
        </button>
        <button
          onClick={() => setActiveTab('scenarios')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'scenarios'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Target size={18} />
            Scénarios
          </div>
        </button>
        <button
          onClick={() => setActiveTab('alerts')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'alerts'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <AlertTriangle size={18} />
            Alertes ({alerts.length})
          </div>
        </button>
      </div>

      {activeTab === 'recommendations' && (
        <div className="space-y-4">
          {recommendations.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Brain className="mx-auto text-gray-400 mb-4" size={64} />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune recommandation disponible</h3>
              <p className="text-gray-600">Les recommandations seront générées une fois que vous aurez suffisamment de données.</p>
            </div>
          ) : (
            recommendations.map((rec) => (
              <div key={rec.id} className={`border rounded-xl p-6 ${getRecommendationColor(rec.type)}`}>
                <div className="flex items-start gap-4">
                  <div className="flex-shrink-0">
                    {getRecommendationIcon(rec.type)}
                  </div>
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <div>
                        <span className="text-xs font-medium text-gray-600 uppercase">{rec.category}</span>
                        <h3 className="text-lg font-bold text-gray-900 mt-1">{rec.title}</h3>
                      </div>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getImpactBadge(rec.impact)}`}>
                        Impact {rec.impact === 'high' ? 'élevé' : rec.impact === 'medium' ? 'moyen' : 'faible'}
                      </span>
                    </div>
                    <p className="text-gray-700 mb-4">{rec.description}</p>
                    {rec.actionable && rec.action && (
                      <div className="flex items-center gap-2 text-sm font-medium text-blue-600">
                        <Zap size={16} />
                        <span>Action suggérée : {rec.action}</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'forecasts' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center gap-2 mb-6">
            <Calendar className="text-blue-600" size={24} />
            <h3 className="text-xl font-bold text-gray-900">Prévisions sur 6 mois</h3>
          </div>

          {forecasts.length === 0 ? (
            <div className="text-center py-8">
              <p className="text-gray-600">Pas assez de données pour générer des prévisions fiables.</p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full">
                <thead>
                  <tr className="border-b border-gray-200">
                    <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Période</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Produits prévus</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Charges prévues</th>
                    <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Résultat prévu</th>
                    <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Confiance</th>
                  </tr>
                </thead>
                <tbody>
                  {forecasts.map((forecast) => (
                    <tr key={forecast.period} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {new Date(forecast.period + '-01').toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-green-600 font-medium">
                        {formatCurrency(forecast.revenue, currency)}
                      </td>
                      <td className="py-3 px-4 text-sm text-right text-red-600 font-medium">
                        {formatCurrency(forecast.expenses, currency)}
                      </td>
                      <td className="py-3 px-4 text-sm text-right font-bold">
                        <span className={forecast.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}>
                          {formatCurrency(forecast.netIncome, currency)}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="flex items-center justify-center gap-2">
                          <div className="w-24 bg-gray-200 rounded-full h-2">
                            <div
                              className="bg-blue-600 h-2 rounded-full"
                              style={{ width: `${forecast.confidence}%` }}
                            ></div>
                          </div>
                          <span className="text-xs text-gray-600">{forecast.confidence}%</span>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-6 p-4 bg-blue-50 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Note :</strong> Ces prévisions sont basées sur l'analyse de vos données historiques et des tendances observées.
              Le niveau de confiance diminue avec le temps car l'incertitude augmente.
            </p>
          </div>
        </div>
      )}

      {activeTab === 'scenarios' && (
        <div className="space-y-4">
          {scenarios.map((scenario) => (
            <div key={scenario.name} className={`border-2 rounded-xl p-6 ${getScenarioColor(scenario.type)}`}>
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  {getScenarioIcon(scenario.type)}
                  <div>
                    <h3 className="text-lg font-bold text-gray-900">{scenario.name}</h3>
                    <p className="text-sm text-gray-600">Probabilité : {scenario.probability}%</p>
                  </div>
                </div>
              </div>

              <div className="grid md:grid-cols-3 gap-4">
                <div className="bg-white rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Produits mensuels</div>
                  <div className="text-2xl font-bold text-green-600">
                    {formatCurrency(scenario.revenue, currency)}
                  </div>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Charges mensuelles</div>
                  <div className="text-2xl font-bold text-red-600">
                    {formatCurrency(scenario.expenses, currency)}
                  </div>
                </div>
                <div className="bg-white rounded-lg p-4">
                  <div className="text-sm text-gray-600 mb-1">Résultat mensuel</div>
                  <div className={`text-2xl font-bold ${scenario.netIncome >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                    {formatCurrency(scenario.netIncome, currency)}
                  </div>
                </div>
              </div>
            </div>
          ))}

          <div className="bg-gray-50 border border-gray-200 rounded-xl p-6">
            <h4 className="font-bold text-gray-900 mb-3">Comment utiliser ces scénarios ?</h4>
            <ul className="space-y-2 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                <span><strong>Scénario optimiste :</strong> Préparez-vous à investir et à capitaliser sur la croissance</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-blue-500 mt-0.5 flex-shrink-0" />
                <span><strong>Scénario réaliste :</strong> Basez vos décisions stratégiques sur ce scénario</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle size={16} className="text-red-500 mt-0.5 flex-shrink-0" />
                <span><strong>Scénario pessimiste :</strong> Prévoyez des plans de contingence et des réserves</span>
              </li>
            </ul>
          </div>
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-4">
          {alerts.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <CheckCircle className="mx-auto text-green-500 mb-4" size={64} />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune alerte active</h3>
              <p className="text-gray-600">Tous vos indicateurs sont dans les normes. Continuez ainsi !</p>
            </div>
          ) : (
            alerts.map((alert) => (
              <div key={alert.id} className={`border-2 rounded-xl p-6 ${getAlertColor(alert.severity)}`}>
                <div className="flex items-start gap-4">
                  <AlertTriangle size={32} />
                  <div className="flex-1">
                    <div className="flex items-start justify-between mb-2">
                      <h3 className="text-lg font-bold">{alert.title}</h3>
                      <span className="px-3 py-1 rounded-full text-xs font-medium bg-white/50">
                        {alert.severity === 'critical' ? 'Critique' : alert.severity === 'warning' ? 'Attention' : 'Info'}
                      </span>
                    </div>
                    <p className="mb-4">{alert.message}</p>
                    <div className="flex items-center gap-6 text-sm">
                      <div>
                        <span className="font-medium">Métrique :</span> {alert.metric}
                      </div>
                      <div>
                        <span className="font-medium">Valeur actuelle :</span> {alert.currentValue.toFixed(1)}%
                      </div>
                      <div>
                        <span className="font-medium">Seuil :</span> {alert.threshold}%
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}
    </div>
  );
}
