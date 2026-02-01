import { useState, useEffect } from 'react';
import { Users, TrendingUp, CheckSquare, FileText, Calendar, BarChart3, Home, MessageCircle, Zap } from 'lucide-react';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import CRMDashboard from '../components/crm/CRMDashboard';
import ContactsManager from '../components/crm/ContactsManager';
import OpportunitiesManager from '../components/crm/OpportunitiesManager';
import InteractionsManager from '../components/crm/InteractionsManager';
import TasksManager from '../components/crm/TasksManager';
import DocumentsManager from '../components/crm/DocumentsManager';
import CalendarView from '../components/crm/CalendarView';
import WhatsAppMessaging from '../components/crm/WhatsAppMessaging';
import IntegrationsManager from '../components/crm/IntegrationsManager';

export default function CRM() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('dashboard');
  const [canAccessIntegrations, setCanAccessIntegrations] = useState(false);

  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/crm');
      return;
    }
  }, []);

  useEffect(() => {
    checkIntegrationsAccess();
  }, [user]);

  useEffect(() => {
    const urlParams = new URLSearchParams(window.location.search);
    const tab = urlParams.get('tab');
    if (tab) {
      setActiveTab(tab);
    }
  }, []);

  const checkIntegrationsAccess = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id, role_name')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: role } = await supabase
        .from('roles')
        .select('name')
        .eq('company_id', profile.company_id)
        .eq('id', profile.role_name)
        .maybeSingle();

      const allowedRoles = ['Super Admin', 'Administrateur', 'DG', 'Directeur Général'];
      const hasAccess = role && allowedRoles.includes(role.name);

      setCanAccessIntegrations(hasAccess || false);
    } catch (error) {
      setCanAccessIntegrations(false);
    }
  };

  const allTabs = [
    { id: 'dashboard', label: 'Tableau de Bord', icon: Home, badge: null, restricted: false },
    { id: 'contacts', label: 'Contacts', icon: Users, badge: null, restricted: false },
    { id: 'opportunities', label: 'Opportunités', icon: TrendingUp, badge: null, restricted: false },
    { id: 'whatsapp', label: 'WhatsApp', icon: MessageCircle, badge: null, restricted: false },
    { id: 'interactions', label: 'Interactions', icon: BarChart3, badge: null, restricted: false },
    { id: 'tasks', label: 'Tâches', icon: CheckSquare, badge: null, restricted: false },
    { id: 'documents', label: 'Documents', icon: FileText, badge: null, restricted: false },
    { id: 'calendar', label: 'Calendrier', icon: Calendar, badge: null, restricted: false },
    { id: 'integrations', label: 'Intégrations', icon: Zap, badge: null, restricted: true }
  ];

  const tabs = allTabs.filter(tab => !tab.restricted || (tab.restricted && canAccessIntegrations));

  const renderContent = () => {
    switch (activeTab) {
      case 'dashboard':
        return <CRMDashboard />;
      case 'contacts':
        return <ContactsManager />;
      case 'opportunities':
        return <OpportunitiesManager />;
      case 'whatsapp':
        return <WhatsAppMessaging />;
      case 'interactions':
        return <InteractionsManager />;
      case 'tasks':
        return <TasksManager />;
      case 'documents':
        return <DocumentsManager />;
      case 'calendar':
        return <CalendarView />;
      case 'integrations':
        return canAccessIntegrations ? <IntegrationsManager /> : <CRMDashboard />;
      default:
        return <CRMDashboard />;
    }
  };

  return (
    <div className="min-h-screen bg-gray-50">
      <div className="bg-gradient-to-r from-lengo-orange to-amber-500 text-white py-6 px-4 shadow-lg">
        <div className="max-w-7xl mx-auto">
          <h1 className="text-3xl font-bold mb-2">CRM - Gestion de la Relation Client</h1>
          <p className="text-white/90">Gérez vos contacts, opportunités et activités commerciales</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-6">
        <div className="bg-white rounded-xl border border-gray-200 shadow-sm mb-6">
          <div className="flex overflow-x-auto">
            {tabs.map((tab) => {
              const Icon = tab.icon;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`flex items-center gap-2 px-6 py-4 font-medium border-b-2 transition-colors whitespace-nowrap relative ${
                    activeTab === tab.id
                      ? 'border-lengo-orange text-lengo-orange'
                      : 'border-transparent text-gray-600 hover:text-gray-900'
                  }`}
                >
                  <Icon size={20} />
                  {tab.label}
                  {tab.badge && (
                    <span className="ml-2 px-2 py-0.5 text-xs font-semibold bg-green-500 text-white rounded-full">
                      {tab.badge}
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        </div>

        <div className="animate-fadeIn">
          {renderContent()}
        </div>
      </div>
    </div>
  );
}
