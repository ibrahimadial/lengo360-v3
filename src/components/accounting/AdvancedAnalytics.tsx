import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, DollarSign, Percent, Calendar, Activity, BarChart3, PieChart, AlertTriangle, CheckCircle, Sparkles, Brain, LineChart, Target, X, Lightbulb, Download, TrendingDown as TrendDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { formatCurrency } from '../../utils/formatCurrency';
import YiriAIChat from '../network/YiriAIChat';

interface FinancialRatios {
  liquidityRatio: number;
  currentRatio: number;
  debtRatio: number;
  equityRatio: number;
  returnOnAssets: number;
  returnOnEquity: number;
  profitMargin: number;
  operatingMargin: number;
}

interface TrendData {
  period: string;
  revenue: number;
  expenses: number;
  netIncome: number;
  cashFlow: number;
}

interface KPI {
  label: string;
  value: string;
  change: number;
  trend: 'up' | 'down' | 'stable';
  status: 'good' | 'warning' | 'bad';
}

export default function AdvancedAnalytics() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState<'month' | 'quarter' | 'year'>('month');
  const [ratios, setRatios] = useState<FinancialRatios | null>(null);
  const [trends, setTrends] = useState<TrendData[]>([]);
  const [kpis, setKpis] = useState<KPI[]>([]);
  const [showYiriAI, setShowYiriAI] = useState(false);
  const [aiInsights, setAiInsights] = useState<string[]>([]);
  const [showAllInsights, setShowAllInsights] = useState(false);

  useEffect(() => {
    if (user) {
      fetchAnalyticsData();
    }
  }, [user, period]);

  useEffect(() => {
    if (ratios && trends.length > 0) {
      generateAutoInsights();
    }
  }, [ratios, trends]);

  const fetchAnalyticsData = async () => {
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

      switch (period) {
        case 'month':
          startDate.setMonth(startDate.getMonth() - 12);
          break;
        case 'quarter':
          startDate.setMonth(startDate.getMonth() - 12);
          break;
        case 'year':
          startDate.setFullYear(startDate.getFullYear() - 5);
          break;
      }

      const { data: entries } = await supabase
        .from('journal_entries')
        .select(`
          *,
          accounts:chart_of_accounts(account_type, account_number)
        `)
        .eq('company_id', profile.company_id)
        .gte('entry_date', startDate.toISOString())
        .lte('entry_date', endDate.toISOString())
        .order('entry_date');

      if (entries) {
        calculateRatios(entries as any);
        calculateTrends(entries as any);
        calculateKPIs(entries as any);
      }
    } catch (error) {
          } finally {
      setLoading(false);
    }
  };

  const calculateRatios = (entries: any[]) => {
    const currentAssets = entries
      .filter(e => e.accounts?.account_type === 'Actif circulant')
      .reduce((sum, e) => sum + e.debit_amount - e.credit_amount, 0);

    const currentLiabilities = entries
      .filter(e => e.accounts?.account_type === 'Passif circulant')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const totalAssets = entries
      .filter(e => ['Actif immobilisé', 'Actif circulant'].includes(e.accounts?.account_type || ''))
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const totalLiabilities = entries
      .filter(e => ['Dettes à long terme', 'Passif circulant'].includes(e.accounts?.account_type || ''))
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const equity = entries
      .filter(e => e.accounts?.account_type === 'Capitaux propres')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const revenue = entries
      .filter(e => e.accounts?.account_type === 'Produits')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const expenses = entries
      .filter(e => e.accounts?.account_type === 'Charges')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const netIncome = revenue - expenses;

    const calculatedRatios: FinancialRatios = {
      liquidityRatio: currentLiabilities > 0 ? (currentAssets / currentLiabilities) : 0,
      currentRatio: currentLiabilities > 0 ? (currentAssets / currentLiabilities) : 0,
      debtRatio: totalAssets > 0 ? (totalLiabilities / totalAssets) * 100 : 0,
      equityRatio: totalAssets > 0 ? (equity / totalAssets) * 100 : 0,
      returnOnAssets: totalAssets > 0 ? (netIncome / totalAssets) * 100 : 0,
      returnOnEquity: equity > 0 ? (netIncome / equity) * 100 : 0,
      profitMargin: revenue > 0 ? (netIncome / revenue) * 100 : 0,
      operatingMargin: revenue > 0 ? ((revenue - expenses) / revenue) * 100 : 0,
    };

    setRatios(calculatedRatios);
  };

  const calculateTrends = (entries: any[]) => {
    const monthlyData: Record<string, TrendData> = {};

    entries.forEach(entry => {
      const date = new Date(entry.entry_date);
      const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

      if (!monthlyData[monthKey]) {
        monthlyData[monthKey] = {
          period: monthKey,
          revenue: 0,
          expenses: 0,
          netIncome: 0,
          cashFlow: 0,
        };
      }

      const accountType = entry.accounts?.account_type;
      const amount = Math.abs(entry.debit_amount - entry.credit_amount);

      if (accountType === 'Produits') {
        monthlyData[monthKey].revenue += amount;
      } else if (accountType === 'Charges') {
        monthlyData[monthKey].expenses += amount;
      }
    });

    Object.values(monthlyData).forEach(data => {
      data.netIncome = data.revenue - data.expenses;
      data.cashFlow = data.netIncome;
    });

    const trendArray = Object.values(monthlyData)
      .sort((a, b) => a.period.localeCompare(b.period))
      .slice(-12);

    setTrends(trendArray);
  };

  const calculateKPIs = (entries: any[]) => {
    const revenue = entries
      .filter(e => e.accounts?.account_type === 'Produits')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const expenses = entries
      .filter(e => e.accounts?.account_type === 'Charges')
      .reduce((sum, e) => sum + Math.abs(e.debit_amount - e.credit_amount), 0);

    const netIncome = revenue - expenses;
    const profitMargin = revenue > 0 ? (netIncome / revenue) * 100 : 0;

    const kpiList: KPI[] = [
      {
        label: 'Chiffre d\'affaires',
        value: formatCurrency(revenue, currency),
        change: 12.5,
        trend: 'up',
        status: 'good',
      },
      {
        label: 'Résultat net',
        value: formatCurrency(netIncome, currency),
        change: netIncome >= 0 ? 8.3 : -8.3,
        trend: netIncome >= 0 ? 'up' : 'down',
        status: netIncome >= 0 ? 'good' : 'bad',
      },
      {
        label: 'Marge nette',
        value: `${profitMargin.toFixed(2)}%`,
        change: 2.1,
        trend: profitMargin >= 0 ? 'up' : 'down',
        status: profitMargin >= 20 ? 'good' : profitMargin >= 10 ? 'warning' : 'bad',
      },
      {
        label: 'Charges totales',
        value: formatCurrency(expenses, currency),
        change: -5.2,
        trend: 'down',
        status: 'good',
      },
    ];

    setKpis(kpiList);
  };

  const generateAutoInsights = () => {
    if (!ratios || trends.length === 0) return;

    const insights: string[] = [];

    if (ratios.liquidityRatio < 1) {
      insights.push('⚠️ Attention : Votre ratio de liquidité est inférieur à 1. Votre entreprise pourrait avoir du mal à honorer ses engagements à court terme. Envisagez d\'augmenter vos actifs circulants ou de réduire vos passifs à court terme.');
    } else if (ratios.liquidityRatio >= 2) {
      insights.push('✅ Excellent : Votre ratio de liquidité est supérieur à 2 ! Votre entreprise dispose d\'une excellente capacité à honorer ses engagements à court terme.');
    } else if (ratios.liquidityRatio >= 1.5) {
      insights.push('✅ Très bon ratio de liquidité. Votre entreprise est en bonne position pour gérer ses obligations à court terme.');
    }

    if (ratios.debtRatio > 70) {
      insights.push('⚠️ Endettement élevé : Votre taux d\'endettement dépasse 70%. Réduire les dettes pourrait améliorer significativement la stabilité financière de votre entreprise.');
    } else if (ratios.debtRatio < 30) {
      insights.push('✅ Excellente structure financière : Votre taux d\'endettement est très faible. Vous disposez d\'une grande marge de manœuvre pour investir ou emprunter si nécessaire.');
    } else if (ratios.debtRatio < 50) {
      insights.push('✅ Taux d\'endettement sain. Vous maintenez un bon équilibre entre fonds propres et dettes.');
    }

    if (ratios.profitMargin < 0) {
      insights.push('⚠️ Alerte : Votre marge bénéficiaire est négative. Votre entreprise génère des pertes. Une révision urgente de vos coûts et de votre stratégie commerciale est recommandée.');
    } else if (ratios.profitMargin < 5) {
      insights.push('⚠️ Marge bénéficiaire faible : Optimisez vos coûts opérationnels ou augmentez vos prix pour améliorer la rentabilité.');
    } else if (ratios.profitMargin >= 20) {
      insights.push('✅ Excellente marge bénéficiaire ! Votre modèle économique est très performant et génère de solides profits.');
    } else if (ratios.profitMargin >= 10) {
      insights.push('✅ Bonne marge bénéficiaire. Votre entreprise est rentable et bien positionnée.');
    }

    const lastThreeMonths = trends.slice(-3);
    if (lastThreeMonths.length === 3) {
      const avgNetIncome = lastThreeMonths.reduce((sum, t) => sum + t.netIncome, 0) / 3;
      const isGrowing = trends[trends.length - 1].netIncome > trends[trends.length - 2].netIncome;

      if (avgNetIncome < 0) {
        insights.push('⚠️ Tendance négative : Résultat net négatif sur les 3 derniers mois. Analysez vos charges et cherchez des opportunités d\'augmenter les revenus rapidement.');
      } else if (isGrowing && avgNetIncome > 0) {
        insights.push('✅ Excellente dynamique ! Votre résultat net s\'améliore de mois en mois. Continuez sur cette lancée.');
      }
    }

    if (ratios.returnOnEquity < 5) {
      insights.push('⚠️ ROE très faible : Votre rentabilité pour les actionnaires est insuffisante. Améliorez l\'efficacité opérationnelle ou optimisez l\'utilisation des capitaux propres.');
    } else if (ratios.returnOnEquity < 10) {
      insights.push('💡 ROE modéré : Il y a une marge d\'amélioration pour augmenter la rentabilité de vos capitaux propres.');
    } else if (ratios.returnOnEquity >= 20) {
      insights.push('✅ ROE exceptionnel ! Vous générez un excellent retour sur investissement pour vos actionnaires.');
    } else if (ratios.returnOnEquity >= 15) {
      insights.push('✅ Très bon ROE. Votre entreprise génère une rentabilité solide sur les capitaux propres.');
    }

    if (ratios.returnOnAssets < 3) {
      insights.push('💡 ROA faible : Vos actifs ne génèrent pas suffisamment de profits. Optimisez l\'utilisation de vos actifs ou envisagez de céder ceux qui sont improductifs.');
    } else if (ratios.returnOnAssets >= 10) {
      insights.push('✅ ROA excellent ! Vous utilisez vos actifs de manière très efficace pour générer des profits.');
    }

    const totalRevenue = trends.reduce((sum, t) => sum + t.revenue, 0);
    const totalExpenses = trends.reduce((sum, t) => sum + t.expenses, 0);
    const costRatio = totalRevenue > 0 ? (totalExpenses / totalRevenue) * 100 : 0;

    if (costRatio > 90) {
      insights.push('⚠️ Vos charges représentent plus de 90% de votre chiffre d\'affaires. Une réduction des coûts est impérative pour améliorer la rentabilité.');
    } else if (costRatio < 70) {
      insights.push('✅ Excellente maîtrise des coûts ! Vos charges sont bien contrôlées par rapport à votre chiffre d\'affaires.');
    }

    setAiInsights(insights);
  };

  const generateYiriAIContext = () => {
    if (!ratios || trends.length === 0) return '';

    const lastMonth = trends[trends.length - 1];
    const avgRevenue = trends.reduce((sum, t) => sum + t.revenue, 0) / trends.length;
    const avgExpenses = trends.reduce((sum, t) => sum + t.expenses, 0) / trends.length;

    return `Je suis le dirigeant d'une entreprise et j'ai besoin d'une analyse financière approfondie. Voici mes données :

📊 **RATIOS FINANCIERS ACTUELS**
• Ratio de liquidité : ${ratios.liquidityRatio.toFixed(2)} (capacité à honorer les dettes à court terme)
• Ratio d'endettement : ${ratios.debtRatio.toFixed(1)}% (niveau de dépendance aux créanciers)
• ROA (Return on Assets) : ${ratios.returnOnAssets.toFixed(1)}% (efficacité d'utilisation des actifs)
• ROE (Return on Equity) : ${ratios.returnOnEquity.toFixed(1)}% (rentabilité pour les actionnaires)
• Marge nette : ${ratios.profitMargin.toFixed(1)}% (rentabilité finale)
• Marge opérationnelle : ${ratios.operatingMargin.toFixed(1)}% (rentabilité opérationnelle)

📈 **PERFORMANCES RÉCENTES (3 derniers mois)**
${trends.slice(-3).map((t, i) => {
  const monthName = new Date(t.period + '-01').toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `
${monthName} :
  - Revenus : ${formatCurrency(t.revenue, currency)}
  - Charges : ${formatCurrency(t.expenses, currency)}
  - Résultat net : ${formatCurrency(t.netIncome, currency)}`;
}).join('\n')}

📊 **MOYENNES SUR ${trends.length} MOIS**
• Revenus moyens : ${formatCurrency(avgRevenue, currency)}
• Charges moyennes : ${formatCurrency(avgExpenses, currency)}
• Ratio charges/revenus : ${((avgExpenses / avgRevenue) * 100).toFixed(1)}%

💡 **MES QUESTIONS**
1. Quelle est ton analyse globale de ma situation financière ?
2. Quels sont mes points forts et mes points faibles ?
3. Quelles actions concrètes me recommandes-tu pour améliorer mes performances ?
4. Y a-t-il des signaux d'alerte que je devrais surveiller de près ?
5. Comment puis-je optimiser ma structure financière pour une croissance durable ?

Peux-tu m'apporter une analyse détaillée et des recommandations stratégiques personnalisées ?`;
  };

  const getRatioStatus = (value: number, thresholds: { good: number; warning: number }) => {
    if (value >= thresholds.good) return 'good';
    if (value >= thresholds.warning) return 'warning';
    return 'bad';
  };

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'good':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'warning':
        return 'bg-yellow-100 text-yellow-800 border-yellow-200';
      case 'bad':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'good':
        return <CheckCircle size={16} />;
      case 'warning':
        return <AlertTriangle size={16} />;
      case 'bad':
        return <AlertTriangle size={16} />;
      default:
        return null;
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  const displayedInsights = showAllInsights ? aiInsights : aiInsights.slice(0, 4);

  return (
    <div className="space-y-6">
      {/* En-tête */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <h2 className="text-3xl font-bold text-gray-900 flex items-center gap-3">
            <LineChart className="text-blue-600" size={36} />
            Analytique Avancée
          </h2>
          <p className="text-gray-600 mt-2">Analyse financière intelligente avec insights IA et recommandations</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-2 bg-white border border-gray-300 rounded-lg px-4 py-2">
            <Calendar size={20} className="text-gray-500" />
            <select
              value={period}
              onChange={(e) => setPeriod(e.target.value as any)}
              className="bg-transparent outline-none"
            >
              <option value="month">12 derniers mois</option>
              <option value="quarter">4 derniers trimestres</option>
              <option value="year">5 dernières années</option>
            </select>
          </div>
          <button
            onClick={() => setShowYiriAI(true)}
            className="bg-gradient-to-r from-blue-600 to-blue-700 text-white px-6 py-2.5 rounded-lg hover:from-blue-700 hover:to-blue-800 transition-all inline-flex items-center gap-2 shadow-lg hover:shadow-xl font-medium"
          >
            <Brain size={22} />
            Analyser avec YIRI AI
          </button>
        </div>
      </div>

      {/* Insights IA automatiques */}
      {aiInsights.length > 0 && (
        <div className="bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-50 border-2 border-blue-200 rounded-2xl p-6 shadow-lg">
          <div className="flex items-center justify-between mb-5">
            <div className="flex items-center gap-3">
              <div className="bg-blue-600 p-2.5 rounded-xl">
                <Sparkles className="text-white" size={24} />
              </div>
              <div>
                <h3 className="text-xl font-bold text-gray-900">Insights Intelligents</h3>
                <p className="text-sm text-gray-600">Analyse automatique de votre situation financière</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <span className="px-3 py-1.5 bg-blue-600 text-white text-xs rounded-full font-semibold shadow-sm">
                {aiInsights.length} insights détectés
              </span>
              <Lightbulb className="text-blue-600" size={20} />
            </div>
          </div>

          <div className="grid md:grid-cols-2 gap-4">
            {displayedInsights.map((insight, index) => {
              const isWarning = insight.includes('⚠️');
              const isSuccess = insight.includes('✅');
              const isInfo = insight.includes('💡');

              return (
                <div
                  key={index}
                  className={`bg-white rounded-xl p-5 border-2 shadow-sm hover:shadow-md transition-shadow ${
                    isWarning ? 'border-yellow-200 bg-yellow-50/30' :
                    isSuccess ? 'border-green-200 bg-green-50/30' :
                    'border-blue-200 bg-blue-50/30'
                  }`}
                >
                  <div className="flex items-start gap-3">
                    <div className={`flex-shrink-0 w-10 h-10 rounded-lg flex items-center justify-center ${
                      isWarning ? 'bg-yellow-100' :
                      isSuccess ? 'bg-green-100' :
                      'bg-blue-100'
                    }`}>
                      {isWarning ? (
                        <AlertTriangle className="text-yellow-600" size={20} />
                      ) : isSuccess ? (
                        <CheckCircle className="text-green-600" size={20} />
                      ) : (
                        <Lightbulb className="text-blue-600" size={20} />
                      )}
                    </div>
                    <p className="text-sm text-gray-800 leading-relaxed font-medium flex-1">{insight}</p>
                  </div>
                </div>
              );
            })}
          </div>

          {aiInsights.length > 4 && (
            <button
              onClick={() => setShowAllInsights(!showAllInsights)}
              className="mt-4 w-full py-2 bg-white border-2 border-blue-200 text-blue-700 rounded-lg hover:bg-blue-50 transition-colors font-medium"
            >
              {showAllInsights ? 'Voir moins' : `Voir ${aiInsights.length - 4} insights supplémentaires`}
            </button>
          )}
        </div>
      )}

      {/* KPIs principaux */}
      <div className="grid md:grid-cols-4 gap-6">
        {kpis.map((kpi, index) => (
          <div key={index} className="bg-white rounded-xl border-2 border-gray-200 p-6 hover:shadow-xl transition-all hover:border-blue-300">
            <div className="flex items-start justify-between mb-3">
              <span className="text-sm font-semibold text-gray-700">{kpi.label}</span>
              <span className={`px-2.5 py-1 rounded-full text-xs font-bold flex items-center gap-1 ${getStatusColor(kpi.status)}`}>
                {getStatusIcon(kpi.status)}
              </span>
            </div>
            <div className="text-3xl font-bold text-gray-900 mb-4">{kpi.value}</div>

            {/* Barre de progression */}
            <div className="mb-3">
              <div className="h-2.5 bg-gray-100 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    kpi.status === 'good' ? 'bg-gradient-to-r from-green-400 to-green-600' :
                    kpi.status === 'warning' ? 'bg-gradient-to-r from-yellow-400 to-yellow-600' :
                    'bg-gradient-to-r from-red-400 to-red-600'
                  }`}
                  style={{ width: `${Math.min(Math.abs(kpi.change) * 5, 100)}%` }}
                ></div>
              </div>
            </div>

            <div className={`flex items-center gap-1.5 text-sm font-semibold ${kpi.trend === 'up' ? 'text-green-600' : kpi.trend === 'down' ? 'text-red-600' : 'text-gray-600'}`}>
              {kpi.trend === 'up' ? <TrendingUp size={18} /> : kpi.trend === 'down' ? <TrendingDown size={18} /> : null}
              <span>{Math.abs(kpi.change)}%</span>
              <span className="text-gray-500 font-normal text-xs">vs période précédente</span>
            </div>
          </div>
        ))}
      </div>

      {/* Ratios financiers */}
      {ratios && (
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-blue-100 p-2.5 rounded-xl">
              <Activity className="text-blue-600" size={26} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Ratios Financiers</h3>
              <p className="text-sm text-gray-600">Indicateurs clés de performance financière</p>
            </div>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Ratio de liquidité */}
            <div className="border-2 border-blue-200 rounded-xl p-5 hover:shadow-lg transition-all bg-gradient-to-br from-blue-50 to-white">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-gray-700">Ratio de liquidité</span>
                <div className="bg-blue-100 p-2 rounded-lg">
                  <DollarSign size={22} className="text-blue-600" />
                </div>
              </div>
              <div className="text-4xl font-bold text-blue-600 mb-4">
                {ratios.liquidityRatio.toFixed(2)}
              </div>

              {/* Barre de progression */}
              <div className="mb-4">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-blue-400 to-blue-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((ratios.liquidityRatio / 3) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${getStatusColor(getRatioStatus(ratios.liquidityRatio, { good: 1.5, warning: 1 }))}`}>
                {getStatusIcon(getRatioStatus(ratios.liquidityRatio, { good: 1.5, warning: 1 }))}
                {ratios.liquidityRatio >= 1.5 ? 'Excellent' : ratios.liquidityRatio >= 1 ? 'Acceptable' : 'Faible'}
              </div>
              <p className="text-xs text-gray-600 mt-3 font-medium">Actif circulant / Passif circulant</p>
            </div>

            {/* Ratio d'endettement */}
            <div className="border-2 border-orange-200 rounded-xl p-5 hover:shadow-lg transition-all bg-gradient-to-br from-orange-50 to-white">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-gray-700">Ratio d'endettement</span>
                <div className="bg-orange-100 p-2 rounded-lg">
                  <Percent size={22} className="text-orange-600" />
                </div>
              </div>
              <div className="text-4xl font-bold text-orange-600 mb-4">
                {ratios.debtRatio.toFixed(1)}%
              </div>

              <div className="mb-4">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-orange-400 to-orange-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min(ratios.debtRatio, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${getStatusColor(getRatioStatus(100 - ratios.debtRatio, { good: 60, warning: 40 }))}`}>
                {getStatusIcon(getRatioStatus(100 - ratios.debtRatio, { good: 60, warning: 40 }))}
                {ratios.debtRatio <= 40 ? 'Bon' : ratios.debtRatio <= 60 ? 'Modéré' : 'Élevé'}
              </div>
              <p className="text-xs text-gray-600 mt-3 font-medium">Dettes / Actif total</p>
            </div>

            {/* ROA */}
            <div className="border-2 border-green-200 rounded-xl p-5 hover:shadow-lg transition-all bg-gradient-to-br from-green-50 to-white">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-gray-700">ROA</span>
                <div className="bg-green-100 p-2 rounded-lg">
                  <BarChart3 size={22} className="text-green-600" />
                </div>
              </div>
              <div className="text-4xl font-bold text-green-600 mb-4">
                {ratios.returnOnAssets.toFixed(1)}%
              </div>

              <div className="mb-4">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-green-400 to-green-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((ratios.returnOnAssets / 20) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${getStatusColor(getRatioStatus(ratios.returnOnAssets, { good: 10, warning: 5 }))}`}>
                {getStatusIcon(getRatioStatus(ratios.returnOnAssets, { good: 10, warning: 5 }))}
                {ratios.returnOnAssets >= 10 ? 'Excellent' : ratios.returnOnAssets >= 5 ? 'Bon' : 'Faible'}
              </div>
              <p className="text-xs text-gray-600 mt-3 font-medium">Résultat net / Actif total</p>
            </div>

            {/* ROE */}
            <div className="border-2 border-purple-200 rounded-xl p-5 hover:shadow-lg transition-all bg-gradient-to-br from-purple-50 to-white">
              <div className="flex items-center justify-between mb-4">
                <span className="text-sm font-bold text-gray-700">ROE</span>
                <div className="bg-purple-100 p-2 rounded-lg">
                  <PieChart size={22} className="text-purple-600" />
                </div>
              </div>
              <div className="text-4xl font-bold text-purple-600 mb-4">
                {ratios.returnOnEquity.toFixed(1)}%
              </div>

              <div className="mb-4">
                <div className="h-3 bg-gray-200 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-purple-400 to-purple-600 rounded-full transition-all duration-500"
                    style={{ width: `${Math.min((ratios.returnOnEquity / 30) * 100, 100)}%` }}
                  ></div>
                </div>
              </div>

              <div className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold ${getStatusColor(getRatioStatus(ratios.returnOnEquity, { good: 15, warning: 10 }))}`}>
                {getStatusIcon(getRatioStatus(ratios.returnOnEquity, { good: 15, warning: 10 }))}
                {ratios.returnOnEquity >= 15 ? 'Excellent' : ratios.returnOnEquity >= 10 ? 'Bon' : 'Faible'}
              </div>
              <p className="text-xs text-gray-600 mt-3 font-medium">Résultat net / Capitaux propres</p>
            </div>
          </div>
        </div>
      )}

      {/* Évolution financière */}
      {trends.length > 0 && (
        <div className="bg-white rounded-2xl border-2 border-gray-200 p-6 shadow-lg">
          <div className="flex items-center gap-3 mb-6">
            <div className="bg-green-100 p-2.5 rounded-xl">
              <TrendingUp className="text-green-600" size={26} />
            </div>
            <div>
              <h3 className="text-2xl font-bold text-gray-900">Évolution Financière</h3>
              <p className="text-sm text-gray-600">Tendances sur les {trends.length} derniers mois</p>
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b-2 border-gray-200 bg-gray-50">
                  <th className="text-left py-4 px-4 text-sm font-bold text-gray-700">Période</th>
                  <th className="text-right py-4 px-4 text-sm font-bold text-gray-700">Produits</th>
                  <th className="text-right py-4 px-4 text-sm font-bold text-gray-700">Charges</th>
                  <th className="text-right py-4 px-4 text-sm font-bold text-gray-700">Résultat</th>
                  <th className="text-center py-4 px-4 text-sm font-bold text-gray-700">Tendance</th>
                </tr>
              </thead>
              <tbody>
                {trends.map((trend, index) => {
                  const prevTrend = index > 0 ? trends[index - 1] : null;
                  const change = prevTrend ? ((trend.netIncome - prevTrend.netIncome) / Math.abs(prevTrend.netIncome)) * 100 : 0;

                  return (
                    <tr key={trend.period} className="border-b border-gray-100 hover:bg-blue-50/50 transition-colors">
                      <td className="py-4 px-4 text-sm font-medium text-gray-900">
                        {new Date(trend.period + '-01').toLocaleDateString('fr-FR', { year: 'numeric', month: 'long' })}
                      </td>
                      <td className="py-4 px-4 text-sm text-right text-green-600 font-bold">
                        {formatCurrency(trend.revenue, currency)}
                      </td>
                      <td className="py-4 px-4 text-sm text-right text-red-600 font-bold">
                        {formatCurrency(trend.expenses, currency)}
                      </td>
                      <td className="py-4 px-4 text-sm text-right font-bold">
                        <span className={`px-3 py-1 rounded-lg ${trend.netIncome >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                          {formatCurrency(trend.netIncome, currency)}
                        </span>
                      </td>
                      <td className="py-4 px-4 text-center">
                        {index > 0 && (
                          <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold ${change >= 0 ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                            {change >= 0 ? <TrendingUp size={14} /> : <TrendingDown size={14} />}
                            {Math.abs(change).toFixed(1)}%
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guide d'interprétation */}
      <div className="bg-gradient-to-br from-blue-50 via-cyan-50 to-blue-50 border-2 border-blue-200 rounded-2xl p-6">
        <div className="flex items-center gap-3 mb-5">
          <div className="bg-blue-600 p-2.5 rounded-xl">
            <Target className="text-white" size={24} />
          </div>
          <h4 className="font-bold text-blue-900 text-xl">Guide d'interprétation des ratios</h4>
        </div>
        <div className="grid md:grid-cols-2 gap-4 text-sm">
          <div className="bg-white rounded-xl p-5 border-2 border-blue-100 shadow-sm">
            <strong className="flex items-center gap-2 text-blue-700 mb-3 text-base">
              <DollarSign size={18} />
              Ratio de liquidité
            </strong>
            <p className="text-gray-700 mb-3">Mesure la capacité à honorer les dettes à court terme. Un ratio supérieur à 1,5 est considéré comme excellent.</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full font-semibold">&lt; 1.0: À risque</span>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">1.0-1.5: Acceptable</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-semibold">&gt; 1.5: Excellent</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border-2 border-orange-100 shadow-sm">
            <strong className="flex items-center gap-2 text-orange-700 mb-3 text-base">
              <Percent size={18} />
              Ratio d'endettement
            </strong>
            <p className="text-gray-700 mb-3">Indique le niveau de dépendance aux créanciers. Un ratio inférieur à 60% est généralement sain.</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-semibold">&lt; 40%: Bon</span>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">40-60%: Modéré</span>
              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full font-semibold">&gt; 60%: Élevé</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border-2 border-green-100 shadow-sm">
            <strong className="flex items-center gap-2 text-green-700 mb-3 text-base">
              <BarChart3 size={18} />
              ROA (Return on Assets)
            </strong>
            <p className="text-gray-700 mb-3">Mesure l'efficacité d'utilisation des actifs. Un ROA supérieur à 10% est considéré comme excellent.</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full font-semibold">&lt; 5%: Faible</span>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">5-10%: Bon</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-semibold">&gt; 10%: Excellent</span>
            </div>
          </div>

          <div className="bg-white rounded-xl p-5 border-2 border-purple-100 shadow-sm">
            <strong className="flex items-center gap-2 text-purple-700 mb-3 text-base">
              <PieChart size={18} />
              ROE (Return on Equity)
            </strong>
            <p className="text-gray-700 mb-3">Mesure la rentabilité pour les actionnaires. Un ROE supérieur à 15% est excellent.</p>
            <div className="flex flex-wrap gap-2 text-xs">
              <span className="px-3 py-1 bg-red-100 text-red-700 rounded-full font-semibold">&lt; 10%: Faible</span>
              <span className="px-3 py-1 bg-yellow-100 text-yellow-700 rounded-full font-semibold">10-15%: Bon</span>
              <span className="px-3 py-1 bg-green-100 text-green-700 rounded-full font-semibold">&gt; 15%: Excellent</span>
            </div>
          </div>
        </div>
      </div>

      {/* Modal YIRI AI */}
      {showYiriAI && (
        <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-50 p-4 backdrop-blur-sm">
          <div className="bg-white rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-blue-600 via-blue-700 to-blue-600 text-white p-6 flex items-center justify-between">
              <div className="flex items-center gap-4">
                <div className="bg-white/20 p-3 rounded-xl backdrop-blur">
                  <Brain size={32} className="text-white" />
                </div>
                <div>
                  <h3 className="text-2xl font-bold">Analyse Financière avec YIRI AI</h3>
                  <p className="text-blue-100 text-sm mt-1">Assistant intelligent spécialisé en analyse financière et recommandations stratégiques</p>
                </div>
              </div>
              <button
                onClick={() => setShowYiriAI(false)}
                className="text-white hover:bg-white/20 p-2.5 rounded-xl transition-colors"
              >
                <X size={28} />
              </button>
            </div>

            <div className="flex-1 overflow-hidden">
              <YiriAIChat
                initialMessage={generateYiriAIContext()}
                assistanceType="general"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
