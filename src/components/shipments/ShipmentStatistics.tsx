import { useState, useEffect } from 'react';
import { Package, Truck, CheckCircle, Clock, TrendingUp, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface ShipmentStats {
  totalShipments: number;
  pendingShipments: number;
  inTransitShipments: number;
  deliveredShipments: number;
  totalShippingCost: number;
  averageDeliveryTime: number;
  topCustomers: Array<{
    name: string;
    shipmentCount: number;
    totalCost: number;
  }>;
  monthlyShipments: Array<{
    month: string;
    count: number;
  }>;
  carrierStats: Array<{
    carrier: string;
    count: number;
  }>;
}

export default function ShipmentStatistics() {
  const { currency } = useCompanyCurrency();
  const [stats, setStats] = useState<ShipmentStats>({
    totalShipments: 0,
    pendingShipments: 0,
    inTransitShipments: 0,
    deliveredShipments: 0,
    totalShippingCost: 0,
    averageDeliveryTime: 0,
    topCustomers: [],
    monthlyShipments: [],
    carrierStats: []
  });
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchStatistics();
  }, []);

  const fetchStatistics = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: shipments, error } = await supabase
        .from('shipments')
        .select('*, customers(company_name)')
        .eq('company_id', profile.company_id);

      if (error) throw error;

      if (!shipments) {
        setLoading(false);
        return;
      }

      const pending = shipments.filter(s => s.status === 'pending').length;
      const inTransit = shipments.filter(s => s.status === 'in_transit').length;
      const delivered = shipments.filter(s => s.status === 'delivered').length;

      const totalCost = shipments.reduce((sum, s) => sum + (s.shipping_cost || 0), 0);

      const deliveredWithDates = shipments.filter(s =>
        s.status === 'delivered' && s.shipment_date && s.actual_delivery_date
      );

      let avgDeliveryTime = 0;
      if (deliveredWithDates.length > 0) {
        const totalDays = deliveredWithDates.reduce((sum, s) => {
          const shipDate = new Date(s.shipment_date);
          const deliveryDate = new Date(s.actual_delivery_date);
          const days = Math.floor((deliveryDate.getTime() - shipDate.getTime()) / (1000 * 60 * 60 * 24));
          return sum + days;
        }, 0);
        avgDeliveryTime = totalDays / deliveredWithDates.length;
      }

      const customerMap = new Map<string, { name: string; shipmentCount: number; totalCost: number }>();
      shipments.forEach(shipment => {
        const customerId = shipment.customer_id;
        const customerName = shipment.customers?.company_name || 'Sans nom';
        const existing = customerMap.get(customerId);

        if (existing) {
          existing.shipmentCount += 1;
          existing.totalCost += shipment.shipping_cost || 0;
        } else {
          customerMap.set(customerId, {
            name: customerName,
            shipmentCount: 1,
            totalCost: shipment.shipping_cost || 0
          });
        }
      });

      const topCustomers = Array.from(customerMap.values())
        .sort((a, b) => b.shipmentCount - a.shipmentCount)
        .slice(0, 5);

      const monthMap = new Map<string, number>();
      shipments.forEach(shipment => {
        const date = new Date(shipment.shipment_date);
        const monthKey = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;
        monthMap.set(monthKey, (monthMap.get(monthKey) || 0) + 1);
      });

      const monthlyShipments = Array.from(monthMap.entries())
        .map(([month, count]) => ({ month, count }))
        .sort((a, b) => a.month.localeCompare(b.month))
        .slice(-6);

      const carrierMap = new Map<string, number>();
      shipments.forEach(shipment => {
        if (shipment.carrier) {
          carrierMap.set(shipment.carrier, (carrierMap.get(shipment.carrier) || 0) + 1);
        }
      });

      const carrierStats = Array.from(carrierMap.entries())
        .map(([carrier, count]) => ({ carrier, count }))
        .sort((a, b) => b.count - a.count);

      setStats({
        totalShipments: shipments.length,
        pendingShipments: pending,
        inTransitShipments: inTransit,
        deliveredShipments: delivered,
        totalShippingCost: totalCost,
        averageDeliveryTime: avgDeliveryTime,
        topCustomers,
        monthlyShipments,
        carrierStats
      });
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const formatMonth = (monthStr: string) => {
    const [year, month] = monthStr.split('-');
    const date = new Date(parseInt(year), parseInt(month) - 1);
    return date.toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' });
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement des statistiques...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Statistiques d'Expédition</h2>
        <p className="text-gray-600 mt-1">Analyse de vos livraisons et expéditions</p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Package className="text-blue-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Total Expéditions</p>
            <p className="text-3xl font-bold text-gray-900">{stats.totalShipments}</p>
            <p className="text-xs text-gray-500 mt-2">Toutes catégories</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <Clock className="text-orange-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">En Attente</p>
            <p className="text-3xl font-bold text-gray-900">{stats.pendingShipments}</p>
            <p className="text-xs text-gray-500 mt-2">À traiter</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-purple-100 rounded-lg flex items-center justify-center">
              <Truck className="text-purple-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">En Transit</p>
            <p className="text-3xl font-bold text-gray-900">{stats.inTransitShipments}</p>
            <p className="text-xs text-gray-500 mt-2">En cours de livraison</p>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-600" size={24} />
            </div>
          </div>
          <div>
            <p className="text-sm text-gray-600 mb-1">Livrés</p>
            <p className="text-3xl font-bold text-gray-900">{stats.deliveredShipments}</p>
            <p className="text-xs text-gray-500 mt-2">Complétés</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Coût Total</h3>
            <TrendingUp className="text-green-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {(stats.totalShippingCost / 1000000).toFixed(2)}M {currency}
          </p>
          <p className="text-sm text-gray-500 mt-2">
            {stats.totalShippingCost.toLocaleString('fr-FR')} {currency}
          </p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-gray-900">Délai Moyen</h3>
            <Clock className="text-blue-600" size={20} />
          </div>
          <p className="text-3xl font-bold text-gray-900">
            {stats.averageDeliveryTime.toFixed(1)} jours
          </p>
          <p className="text-sm text-gray-500 mt-2">
            Temps de livraison moyen
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={20} />
            Top 5 Clients (par nombre d'expéditions)
          </h3>
          {stats.topCustomers.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucune expédition enregistrée</p>
            </div>
          ) : (
            <div className="space-y-4">
              {stats.topCustomers.map((customer, index) => (
                <div key={index} className="flex items-center justify-between pb-3 border-b border-gray-100 last:border-0">
                  <div className="flex-1">
                    <p className="font-medium text-gray-900">{customer.name}</p>
                    <p className="text-xs text-gray-500">
                      {customer.shipmentCount} expédition{customer.shipmentCount > 1 ? 's' : ''}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-semibold text-blue-600">
                      {customer.totalCost.toLocaleString('fr-FR')} {currency}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Truck className="text-blue-600" size={20} />
            Expéditions par Transporteur
          </h3>
          {stats.carrierStats.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucun transporteur défini</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.carrierStats.map((carrier, index) => {
                const percentage = (carrier.count / stats.totalShipments) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        {carrier.carrier}
                      </span>
                      <span className="text-sm text-gray-600">
                        {carrier.count} expédition{carrier.count > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-blue-600 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6 lg:col-span-2">
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <TrendingUp className="text-blue-600" size={20} />
            Évolution des Expéditions (6 derniers mois)
          </h3>
          {stats.monthlyShipments.length === 0 ? (
            <div className="text-center py-8 text-gray-500">
              <AlertCircle className="mx-auto mb-2" size={48} />
              <p>Aucune donnée disponible</p>
            </div>
          ) : (
            <div className="space-y-3">
              {stats.monthlyShipments.map((item, index) => {
                const maxCount = Math.max(...stats.monthlyShipments.map(m => m.count));
                const percentage = (item.count / maxCount) * 100;
                return (
                  <div key={index}>
                    <div className="flex items-center justify-between mb-1">
                      <span className="text-sm font-medium text-gray-700">
                        {formatMonth(item.month)}
                      </span>
                      <span className="text-sm text-gray-600">
                        {item.count} expédition{item.count > 1 ? 's' : ''}
                      </span>
                    </div>
                    <div className="w-full bg-gray-200 rounded-full h-2">
                      <div
                        className="bg-green-600 h-2 rounded-full transition-all"
                        style={{ width: `${percentage}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
