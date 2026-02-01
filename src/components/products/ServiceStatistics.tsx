import { useState, useEffect } from 'react';
import { TrendingUp, TrendingDown, Package, DollarSign, Award, AlertCircle, Lightbulb, Target, BarChart3, Bug } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import ServiceStatisticsDiagnostic from './ServiceStatisticsDiagnostic';

interface Service {
  id: string;
  name: string;
  code: string | null;
  unit_price: number;
  cost_price: number;
  margin_amount: number;
  margin_percentage: number;
  is_active: boolean;
}

interface ServiceWithSales extends Service {
  total_sales: number;
  sales_count: number;
  total_revenue: number;
  total_profit: number;
}

interface Insight {
  type: 'success' | 'warning' | 'info';
  title: string;
  message: string;
  icon: any;
}

export default function ServiceStatistics() {
  const { currency } = useCompanyCurrency();
  const [services, setServices] = useState<ServiceWithSales[]>([]);
  const [loading, setLoading] = useState(true);
  const [insights, setInsights] = useState<Insight[]>([]);
  const [showDiagnostic, setShowDiagnostic] = useState(false);
  const [stats, setStats] = useState({
    totalServices: 0,
    activeServices: 0,
    totalRevenue: 0,
    averageMargin: 0,
    bestPerformer: null as ServiceWithSales | null,
    worstPerformer: null as ServiceWithSales | null
  });

  useEffect(() => {
    fetchServiceStatistics();
  }, []);

  const fetchServiceStatistics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: servicesData } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('type', 'service');

      if (servicesData) {
        const servicesWithSales = await Promise.all(
          servicesData.map(async (service) => {
            const margin_amount = service.unit_price - service.cost_price;
            const margin_percentage = service.cost_price > 0
              ? (margin_amount / service.cost_price) * 100
              : 0;

            const { data: quoteItems } = await supabase
              .from('quote_items')
              .select(`
                quantity,
                unit_price,
                quotes!inner(status)
              `)
              .eq('product_id', service.id);

            const acceptedSales = quoteItems?.filter(
              (item: any) => item.quotes.status === 'accepted' || item.quotes.status === 'converted'
            ) || [];

            const { data: invoiceItems } = await supabase
              .from('invoice_items')
              .select(`
                quantity,
                unit_price,
                invoices!inner(status)
              `)
              .eq('product_id', service.id);

            const confirmedInvoiceItems = invoiceItems?.filter(
              (item: any) => item.invoices.status !== 'draft' && item.invoices.status !== 'cancelled'
            ) || [];

            const allSales = [...acceptedSales, ...confirmedInvoiceItems];
            const salesCount = allSales.length;
            const totalSales = allSales.reduce((sum: number, item: any) => sum + item.quantity, 0);
            const totalRevenue = allSales.reduce(
              (sum: number, item: any) => sum + (item.quantity * item.unit_price),
              0
            );
            const totalProfit = totalSales * margin_amount;

            return {
              ...service,
              margin_amount,
              margin_percentage,
              sales_count: salesCount,
              total_sales: totalSales,
              total_revenue: totalRevenue,
              total_profit: totalProfit
            };
          })
        );

        servicesWithSales.sort((a, b) => b.total_revenue - a.total_revenue);
        setServices(servicesWithSales);
        calculateStats(servicesData, servicesWithSales);
        generateInsights(servicesWithSales);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const calculateStats = (allServices: Service[], servicesWithSales: ServiceWithSales[]) => {
    const activeServices = allServices.filter(s => s.is_active === true);
    const totalRevenue = servicesWithSales.reduce((sum, s) => sum + s.total_revenue, 0);
    const averageMargin = activeServices.length > 0
      ? activeServices.reduce((sum, s) => sum + s.margin_percentage, 0) / activeServices.length
      : 0;

    const servicesWithRevenue = servicesWithSales.filter(s => s.total_revenue > 0);
    const bestPerformer = servicesWithRevenue.length > 0 ? servicesWithRevenue[0] : null;
    const worstPerformer = servicesWithRevenue.length > 0
      ? servicesWithRevenue[servicesWithRevenue.length - 1]
      : null;

    setStats({
      totalServices: allServices.length,
      activeServices: activeServices.length,
      totalRevenue,
      averageMargin,
      bestPerformer,
      worstPerformer
    });
  };

  const generateInsights = (servicesWithSales: ServiceWithSales[]) => {
    const newInsights: Insight[] = [];

    const servicesWithRevenue = servicesWithSales.filter(s => s.total_revenue > 0);
    const topPerformers = servicesWithRevenue.slice(0, 3);
    const lowPerformers = servicesWithRevenue.filter(s => s.sales_count < 2 && s.status === 'active');
    const highMarginServices = servicesWithSales.filter(s => s.margin_percentage > 50 && s.status === 'active');
    const lowMarginServices = servicesWithSales.filter(s => s.margin_percentage < 20 && s.status === 'active');

    if (topPerformers.length > 0) {
      const topService = topPerformers[0];
      newInsights.push({
        type: 'success',
        title: `🏆 Service vedette : ${topService.name}`,
        message: `Ce service génère ${formatAmount(topService.total_revenue)} ${currency} de revenus avec ${topService.sales_count} ventes. Conseil : Mettez-le en avant dans vos offres commerciales et créez des packages combinant ce service avec d'autres pour maximiser les ventes croisées.`,
        icon: Award
      });
    }

    if (topPerformers.length >= 2) {
      const secondBest = topPerformers[1];
      newInsights.push({
        type: 'info',
        title: `💡 Opportunité de croissance : ${secondBest.name}`,
        message: `Ce service performe bien (${formatAmount(secondBest.total_revenue)} ${currency}). Astuce : Analysez pourquoi il fonctionne et reproduisez cette stratégie sur d'autres services similaires. Considérez des variantes premium de ce service.`,
        icon: Lightbulb
      });
    }

    if (highMarginServices.length > 0) {
      newInsights.push({
        type: 'success',
        title: `💰 Services à forte marge`,
        message: `Vous avez ${highMarginServices.length} service(s) avec une marge supérieure à 50%. Conseil : Ces services sont très rentables. Investissez dans leur promotion et formez votre équipe à les vendre en priorité. Créez des études de cas clients pour faciliter leur vente.`,
        icon: TrendingUp
      });
    }

    if (lowMarginServices.length > 0) {
      newInsights.push({
        type: 'warning',
        title: `⚠️ Attention aux marges faibles`,
        message: `${lowMarginServices.length} service(s) ont une marge inférieure à 20%. Recommandation : Réévaluez vos prix ou optimisez vos coûts. Si ces services sont stratégiques, utilisez-les comme "produits d'appel" pour vendre des services plus rentables.`,
        icon: AlertCircle
      });
    }

    if (lowPerformers.length > 0) {
      newInsights.push({
        type: 'warning',
        title: `📊 Services sous-performants`,
        message: `${lowPerformers.length} service(s) actif(s) ont moins de 2 ventes. Action recommandée : Analysez si le prix est adapté au marché, améliorez la description du service, ou créez des offres promotionnelles limitées dans le temps pour stimuler les ventes.`,
        icon: BarChart3
      });
    }

    const inactiveCount = servicesWithSales.filter(s => s.status === 'inactive').length;
    if (inactiveCount > 0) {
      newInsights.push({
        type: 'info',
        title: `🔄 Services inactifs`,
        message: `Vous avez ${inactiveCount} service(s) inactif(s). Conseil : Réactivez les services qui ont bien performé par le passé, ou archivez définitivement ceux qui ne sont plus pertinents pour garder un catalogue clair.`,
        icon: Package
      });
    }

    if (servicesWithSales.length >= 3) {
      const top3Revenue = servicesWithRevenue.slice(0, 3).reduce((sum, s) => sum + s.total_revenue, 0);
      const totalRevenue = servicesWithRevenue.reduce((sum, s) => sum + s.total_revenue, 0);
      const concentration = totalRevenue > 0 ? (top3Revenue / totalRevenue) * 100 : 0;

      if (concentration > 70) {
        newInsights.push({
          type: 'warning',
          title: `🎯 Diversification recommandée`,
          message: `${concentration.toFixed(0)}% de vos revenus viennent de seulement 3 services. Risque : Si un de ces services baisse, votre chiffre d'affaires sera très impacté. Stratégie : Développez activement 2-3 nouveaux services pour équilibrer votre portefeuille.`,
          icon: Target
        });
      }
    }

    if (servicesWithSales.length < 3) {
      newInsights.push({
        type: 'info',
        title: `🚀 Développez votre offre`,
        message: `Votre catalogue contient peu de services. Opportunité : Identifiez les besoins non couverts de vos clients existants et créez 2-3 nouveaux services complémentaires. Interrogez vos meilleurs clients sur leurs besoins futurs.`,
        icon: Lightbulb
      });
    }

    setInsights(newInsights);
  };

  const formatAmount = (amount: number) => {
    return new Intl.NumberFormat('fr-FR', {
      minimumFractionDigits: 0,
      maximumFractionDigits: 0
    }).format(amount);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement des statistiques...</div>
      </div>
    );
  }

  if (showDiagnostic) {
    return (
      <div className="space-y-6">
        <div className="flex justify-between items-center">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Diagnostic des Statistiques</h2>
            <p className="text-gray-600 mt-1">
              Vérifiez pourquoi vos statistiques sont à zéro
            </p>
          </div>
          <button
            onClick={() => setShowDiagnostic(false)}
            className="px-4 py-2 bg-gray-600 text-white rounded-lg hover:bg-gray-700 transition-colors flex items-center gap-2"
          >
            <BarChart3 size={20} />
            Voir les statistiques
          </button>
        </div>
        <ServiceStatisticsDiagnostic />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Statistiques des Services</h2>
          <p className="text-gray-600 mt-1">
            Analyses détaillées et recommandations personnalisées
          </p>
        </div>
        {stats.totalRevenue === 0 && (
          <button
            onClick={() => setShowDiagnostic(true)}
            className="px-4 py-2 bg-orange-600 text-white rounded-lg hover:bg-orange-700 transition-colors flex items-center gap-2 animate-pulse"
          >
            <Bug size={20} />
            Diagnostic
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Package className="text-blue-600" size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">{stats.activeServices}</h3>
          <p className="text-sm text-gray-600 mt-1">Services actifs</p>
          <p className="text-xs text-gray-500 mt-1">sur {stats.totalServices} total</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <DollarSign className="text-green-600" size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {formatAmount(stats.totalRevenue)}
          </h3>
          <p className="text-sm text-gray-600 mt-1">Revenus générés</p>
          <p className="text-xs text-gray-500 mt-1">depuis le début</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <TrendingUp className="text-orange-600" size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats.averageMargin.toFixed(1)}%
          </h3>
          <p className="text-sm text-gray-600 mt-1">Marge moyenne</p>
          <p className="text-xs text-gray-500 mt-1">tous services confondus</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <Award className="text-purple-600" size={32} />
          </div>
          <h3 className="text-2xl font-bold text-gray-900">
            {stats.bestPerformer ? stats.bestPerformer.sales_count : 0}
          </h3>
          <p className="text-sm text-gray-600 mt-1">Ventes du meilleur</p>
          <p className="text-xs text-gray-500 mt-1 truncate">
            {stats.bestPerformer?.name || 'Aucune vente'}
          </p>
        </div>
      </div>

      <div className="bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border border-blue-200 p-6">
        <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
          <Lightbulb className="text-yellow-600" size={24} />
          Analyses et Recommandations
        </h3>
        <div className="space-y-4">
          {insights.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <BarChart3 className="mx-auto mb-3 text-gray-400" size={48} />
              <p>Pas encore assez de données pour générer des analyses.</p>
              <p className="text-sm mt-2">
                Créez des devis et convertissez-les en ventes pour obtenir des recommandations personnalisées.
              </p>
            </div>
          ) : (
            insights.map((insight, index) => (
              <div
                key={index}
                className={`border-l-4 rounded-lg p-4 ${
                  insight.type === 'success'
                    ? 'bg-green-50 border-green-500'
                    : insight.type === 'warning'
                    ? 'bg-orange-50 border-orange-500'
                    : 'bg-blue-50 border-blue-500'
                }`}
              >
                <h4 className="font-semibold text-gray-900 mb-2">{insight.title}</h4>
                <p className="text-sm text-gray-700 leading-relaxed">{insight.message}</p>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="px-6 py-4 border-b bg-gray-50">
          <h3 className="font-semibold text-gray-900">Classement des Services par Performance</h3>
        </div>

        {services.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <Package className="mx-auto text-gray-400 mb-4" size={64} />
            <p>Aucun service enregistré</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Rang</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Service</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Ventes</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Quantité</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Revenus</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Profit</th>
                  <th className="text-right py-3 px-4 text-sm font-semibold text-gray-700">Marge</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Performance</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-200">
                {services.map((service, index) => {
                  const performance = service.total_revenue > 0
                    ? index === 0
                      ? 'Excellent'
                      : index < 3
                      ? 'Très bien'
                      : index < services.length / 2
                      ? 'Bien'
                      : 'À améliorer'
                    : 'Pas de vente';

                  const performanceColor =
                    performance === 'Excellent'
                      ? 'text-green-600 bg-green-100'
                      : performance === 'Très bien'
                      ? 'text-blue-600 bg-blue-100'
                      : performance === 'Bien'
                      ? 'text-orange-600 bg-orange-100'
                      : 'text-gray-600 bg-gray-100';

                  return (
                    <tr key={service.id} className="hover:bg-gray-50">
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-2">
                          {index === 0 && service.total_revenue > 0 && (
                            <Award className="text-yellow-500" size={18} />
                          )}
                          <span className="text-sm font-semibold text-gray-900">
                            #{index + 1}
                          </span>
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <p className="text-sm font-medium text-gray-900">{service.name}</p>
                        {service.reference && (
                          <p className="text-xs text-gray-500">{service.reference}</p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right text-sm text-gray-900">
                        {service.sales_count}
                      </td>
                      <td className="py-3 px-4 text-right text-sm text-gray-900">
                        {service.total_sales}
                      </td>
                      <td className="py-3 px-4 text-right text-sm font-medium text-gray-900">
                        {formatAmount(service.total_revenue)} {currency}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-sm font-semibold ${
                          service.total_profit > 0 ? 'text-green-600' : 'text-gray-500'
                        }`}>
                          {formatAmount(service.total_profit)} {currency}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <span className={`text-sm font-semibold ${
                          service.margin_percentage >= 30
                            ? 'text-green-600'
                            : service.margin_percentage >= 15
                            ? 'text-orange-600'
                            : 'text-red-600'
                        }`}>
                          {service.margin_percentage.toFixed(1)}%
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${performanceColor}`}
                        >
                          {performance}
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
