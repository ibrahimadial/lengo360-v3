import { useState, useEffect } from 'react';
import { Lock, Check } from 'lucide-react';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';
import { supabase } from '../../lib/supabase';

interface PaywallCardProps {
  title?: string;
  onSubscribe?: () => void;
}

export default function PaywallCard({
  title = "Activez votre accès réseau",
  onSubscribe
}: PaywallCardProps) {
  const { currency } = useCompanyCurrency();
  const [connectPlan, setConnectPlan] = useState<any>(null);
  const [benefits, setBenefits] = useState<string[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadConnectPlan();
  }, []);

  const loadConnectPlan = async () => {
    try {
      // Trouver le plan Connect
      const { data: plans } = await supabase
        .from('subscription_plans')
        .select('*')
        .eq('is_active', true)
        .ilike('name', '%connect%')
        .maybeSingle();

      if (plans) {
        // Charger les modules du plan
        const { data: planModules } = await supabase
          .from('plan_modules')
          .select('module_code, available_modules(module_name)')
          .eq('plan_id', plans.id);

        const modulesArray = (planModules || []).map((pm: any) => pm.available_modules?.module_name || pm.module_code);

        setConnectPlan(plans);
        setBenefits(modulesArray);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="bg-white rounded-xl border-2 border-lengo-orange shadow-lg overflow-hidden max-w-3xl mx-auto p-12">
        <div className="flex items-center justify-center">
          <div className="w-12 h-12 border-4 border-lengo-orange border-t-transparent rounded-full animate-spin"></div>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl border-2 border-lengo-orange shadow-lg overflow-hidden max-w-3xl mx-auto">
      <div className="bg-gradient-to-r from-lengo-orange to-amber-500 p-8 text-white">
        <div className="flex items-center justify-center mb-4">
          <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center">
            <Lock size={32} />
          </div>
        </div>
        <h2 className="text-2xl font-bold text-center mb-2">{title}</h2>
        <p className="text-center text-white/90">
          Passez au plan supérieur pour débloquer la messagerie et la mise en relation
        </p>
      </div>

      <div className="p-8">
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 mb-6">
          <p className="text-sm text-blue-800">
            <strong>Plan actuel :</strong> Vous pouvez consulter l'annuaire mais pas envoyer de messages ni créer de connexions directes.
          </p>
        </div>

        {benefits.length > 0 && (
          <div className="mb-6">
            <h3 className="font-semibold text-gray-900 mb-4 text-lg">🚀 Avec le plan supérieur, profitez de :</h3>
            <div className="space-y-3">
              {benefits.map((benefit, index) => (
                <div key={index} className="flex items-start gap-3">
                  <div className="flex-shrink-0 w-5 h-5 bg-green-100 rounded-full flex items-center justify-center mt-0.5">
                    <Check size={14} className="text-green-600" />
                  </div>
                  <span className="text-gray-700">{benefit}</span>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && connectPlan && (
          <div className="bg-gradient-to-r from-lengo-orange/10 to-amber-50 rounded-lg p-6 mb-6 border-2 border-lengo-orange/20">
            <div className="flex items-baseline gap-2 mb-1">
              <span className="text-4xl font-bold text-lengo-orange">
                {connectPlan.price_monthly?.toLocaleString()}
              </span>
              <span className="text-gray-600 font-medium">{currency} / mois</span>
            </div>
            <p className="text-sm text-gray-600">
              ou {connectPlan.price_yearly?.toLocaleString()} {currency} / an
              {connectPlan.annual_discount_percentage > 0 && ` (économisez ${connectPlan.annual_discount_percentage}%)`}
            </p>
          </div>
        )}

        <button
          onClick={onSubscribe}
          className="w-full bg-lengo-orange hover:bg-amber-600 text-white font-semibold py-4 px-6 rounded-lg transition-colors shadow-md hover:shadow-lg flex items-center justify-center gap-2"
        >
          S'abonner via Lengo Pay
        </button>

        <p className="text-xs text-gray-500 text-center mt-4">
          Paiement sécurisé • Résiliable à tout moment • Support 7j/7
        </p>
      </div>
    </div>
  );
}
