import { useState, useEffect } from 'react';
import { Link, Mail, MessageSquare, Calendar, Database, Zap, Check, AlertCircle, Settings, Loader, BookOpen, Workflow, ArrowUpDown } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import WhatsAppConfigModal from './WhatsAppConfigModal';
import CalendarConfigModal from './CalendarConfigModal';
import IntegrationRequestModal from './IntegrationRequestModal';

interface Integration {
  id: string;
  name: string;
  description: string;
  icon: any;
  color: string;
  status: string;
  features: string[];
  is_beta?: boolean;
}

export default function IntegrationsManager() {
  const { user } = useAuth();
  const [activeIntegrations, setActiveIntegrations] = useState<string[]>([]);
  const [showWhatsAppConfig, setShowWhatsAppConfig] = useState(false);
  const [showCalendarConfig, setShowCalendarConfig] = useState(false);
  const [showRequestModal, setShowRequestModal] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [integrations, setIntegrations] = useState<Integration[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadCompanyAndIntegrations();
    loadPlatformIntegrations();
  }, [user]);

  const loadCompanyAndIntegrations = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .single();

      if (!profile?.company_id) return;

      setCompanyId(profile.company_id);

      const { data: settings } = await supabase
        .from('crm_integration_settings')
        .select('integration_type, is_active')
        .eq('company_id', profile.company_id);

      if (settings) {
        const active = settings
          .filter(s => s.is_active)
          .map(s => s.integration_type);
        setActiveIntegrations(active);
      }
    } catch (error) {
    }
  };

  const loadPlatformIntegrations = async () => {
    setLoading(true);
    try {
      const { data, error } = await supabase
        .from('platform_integrations')
        .select('*')
        .order('sort_order');

      if (error) throw error;

      if (data) {
        const iconMap: { [key: string]: any } = {
          'Mail': Mail,
          'MessageSquare': MessageSquare,
          'Calendar': Calendar,
          'Database': Database,
          'Zap': Zap,
          'Link': Link,
          'BookOpen': BookOpen,
          'Workflow': Workflow,
          'ArrowUpDown': ArrowUpDown
        };

        const mappedIntegrations = data.map(integration => ({
          id: integration.integration_type,
          name: integration.name,
          description: integration.description || '',
          icon: iconMap[integration.icon_name || 'Link'] || Link,
          color: integration.color || 'bg-gray-500',
          status: integration.integration_type === 'database' ? 'active' :
                  integration.is_available ? 'available' : 'coming_soon',
          features: Array.isArray(integration.features) ? integration.features : [],
          is_beta: integration.is_beta
        }));

        setIntegrations(mappedIntegrations);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const toggleIntegration = async (id: string) => {
    if (id === 'whatsapp') {
      if (activeIntegrations.includes(id)) {
        await deactivateIntegration(id);
      } else {
        setShowWhatsAppConfig(true);
      }
    } else if (id === 'calendar') {
      if (activeIntegrations.includes(id)) {
        await deactivateIntegration(id);
      } else {
        setShowCalendarConfig(true);
      }
    } else {
      if (activeIntegrations.includes(id)) {
        setActiveIntegrations(activeIntegrations.filter(i => i !== id));
      } else {
        setActiveIntegrations([...activeIntegrations, id]);
      }
    }
  };

  const deactivateIntegration = async (type: string) => {
    if (!companyId) return;

    try {
      const { error } = await supabase
        .from('crm_integration_settings')
        .update({ is_active: false })
        .eq('company_id', companyId)
        .eq('integration_type', type);

      if (!error) {
        setActiveIntegrations(activeIntegrations.filter(i => i !== type));
      }
    } catch (error) {
    }
  };

  const handleWhatsAppConfigSuccess = () => {
    loadCompanyAndIntegrations();
  };

  const handleCalendarConfigSuccess = () => {
    loadCompanyAndIntegrations();
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return (
          <span className="px-3 py-1 bg-green-100 text-green-700 text-sm font-medium rounded-full flex items-center gap-1">
            <Check size={14} />
            Actif
          </span>
        );
      case 'available':
        return (
          <span className="px-3 py-1 bg-blue-100 text-blue-700 text-sm font-medium rounded-full">
            Disponible
          </span>
        );
      case 'coming_soon':
        return (
          <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm font-medium rounded-full">
            Bientôt disponible
          </span>
        );
      default:
        return null;
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Intégrations</h2>
        <p className="text-gray-600 mt-1">Connectez votre CRM avec vos outils favoris</p>
      </div>

      <div className="bg-blue-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-blue-600 rounded-lg flex items-center justify-center flex-shrink-0">
            <Zap size={24} className="text-white" />
          </div>
          <div>
            <h3 className="text-lg font-bold text-gray-900 mb-2">Automatisez votre CRM</h3>
            <p className="text-gray-700 mb-4">
              Connectez Lengo 360 CRM à vos applications préférées pour automatiser vos processus
              et gagner du temps. Plus d'intégrations arrivent bientôt !
            </p>
            <div className="flex gap-3">
              <span className="px-3 py-1 bg-white text-blue-700 text-sm font-medium rounded-lg">
                {activeIntegrations.length} intégrations actives
              </span>
              <span className="px-3 py-1 bg-white text-gray-700 text-sm font-medium rounded-lg">
                {integrations.filter(i => i.status === 'available').length} disponibles
              </span>
            </div>
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-12">
          <Loader size={32} className="animate-spin text-blue-600" />
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {integrations.map((integration) => {
            const Icon = integration.icon;
            const isActive = activeIntegrations.includes(integration.id) || integration.status === 'active';
            const isAvailable = integration.status !== 'coming_soon';

            return (
              <div
                key={integration.id}
                className={`bg-white rounded-xl border-2 p-6 transition-all ${
                  isActive
                    ? 'border-blue-500 shadow-lg'
                    : 'border-gray-200 hover:border-gray-300 hover:shadow-md'
                }`}
              >
                <div className="flex items-start justify-between mb-4">
                  <div className={`w-12 h-12 ${integration.color} rounded-lg flex items-center justify-center`}>
                    <Icon size={24} className="text-white" />
                  </div>
                  <div className="flex flex-col gap-1 items-end">
                    {getStatusBadge(integration.status)}
                    {integration.is_beta && (
                      <span className="px-2 py-0.5 bg-yellow-100 text-yellow-700 text-xs font-medium rounded-full">
                        Bêta
                      </span>
                    )}
                  </div>
                </div>

              <h3 className="text-lg font-bold text-gray-900 mb-2">{integration.name}</h3>
              <p className="text-sm text-gray-600 mb-4">{integration.description}</p>

              <div className="space-y-2 mb-4">
                {integration.features.map((feature, idx) => (
                  <div key={idx} className="flex items-start gap-2 text-sm text-gray-700">
                    <Check size={16} className="text-green-500 mt-0.5 flex-shrink-0" />
                    <span>{feature}</span>
                  </div>
                ))}
              </div>

              {isAvailable ? (
                <button
                  onClick={() => toggleIntegration(integration.id)}
                  disabled={integration.status === 'active'}
                  className={`w-full py-2 rounded-lg font-medium transition-colors ${
                    isActive
                      ? 'bg-blue-600 text-white hover:bg-blue-700'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  } ${integration.status === 'active' ? 'cursor-not-allowed opacity-75' : ''}`}
                >
                  {integration.status === 'active' ? (
                    'Activé par défaut'
                  ) : isActive ? (
                    'Désactiver'
                  ) : (
                    'Activer'
                  )}
                </button>
              ) : (
                <button
                  disabled
                  className="w-full py-2 bg-gray-100 text-gray-500 rounded-lg font-medium cursor-not-allowed"
                >
                  Bientôt disponible
                </button>
              )}
            </div>
          );
        })}
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-start gap-4">
          <div className="w-12 h-12 bg-gray-100 rounded-lg flex items-center justify-center flex-shrink-0">
            <Settings size={24} className="text-gray-600" />
          </div>
          <div className="flex-1">
            <h3 className="text-lg font-bold text-gray-900 mb-2">Configuration des Intégrations</h3>
            <p className="text-gray-600 mb-4">
              Pour configurer une intégration, activez-la puis suivez les instructions de connexion.
              Certaines intégrations nécessitent des clés API ou des authentifications tierces.
            </p>
            <div className="space-y-3">
              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <AlertCircle size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Sécurité des données</p>
                  <p className="text-sm text-gray-600">
                    Toutes les intégrations utilisent des connexions sécurisées et respectent les normes
                    de protection des données.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3 p-3 bg-gray-50 rounded-lg">
                <AlertCircle size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
                <div>
                  <p className="text-sm font-medium text-gray-900 mb-1">Support technique</p>
                  <p className="text-sm text-gray-600">
                    Notre équipe est disponible pour vous aider à configurer vos intégrations.
                    Contactez le support via le chat ou par email.
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl p-6 text-white">
          <div className="flex items-start justify-between mb-2">
            <h3 className="text-xl font-bold">API Lengo 360</h3>
            <span className="px-3 py-1 bg-white/20 text-white text-sm font-medium rounded-full">
              À venir
            </span>
          </div>
          <p className="text-white/90 mb-4">
            Développez vos propres intégrations avec notre API REST complète et bien documentée.
          </p>
          <button
            disabled
            className="px-4 py-2 bg-white/20 text-white rounded-lg font-medium cursor-not-allowed"
          >
            Documentation bientôt disponible
          </button>
        </div>

        <div className="bg-gradient-to-br from-green-500 to-green-600 rounded-xl p-6 text-white">
          <h3 className="text-xl font-bold mb-2">Demander une Intégration</h3>
          <p className="text-white/90 mb-4">
            Vous avez besoin d'une intégration spécifique ? Faites-nous part de votre demande.
          </p>
          <button
            onClick={() => setShowRequestModal(true)}
            className="px-4 py-2 bg-white text-green-600 rounded-lg font-medium hover:bg-green-50 transition-colors"
          >
            Soumettre une demande
          </button>
        </div>
      </div>

      {showWhatsAppConfig && (
        <WhatsAppConfigModal
          onClose={() => setShowWhatsAppConfig(false)}
          onSuccess={handleWhatsAppConfigSuccess}
        />
      )}

      {showCalendarConfig && (
        <CalendarConfigModal
          onClose={() => setShowCalendarConfig(false)}
          onSuccess={handleCalendarConfigSuccess}
        />
      )}

      {showRequestModal && (
        <IntegrationRequestModal
          onClose={() => setShowRequestModal(false)}
          onSuccess={() => {
            setShowRequestModal(false);
          }}
        />
      )}
    </div>
  );
}
