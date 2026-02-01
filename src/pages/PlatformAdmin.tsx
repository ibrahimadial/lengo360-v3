import { useState, useEffect } from 'react';
import {
  LayoutDashboard, Building2, Users, DollarSign, Settings,
  CreditCard, MessageSquare, Activity, Menu, X, LogOut, Bell, Wallet, BarChart3, Bot, Clock, Trash2, ChevronDown, ChevronRight, Send, BookOpen, Globe, Network, Calendar, HeadphonesIcon, Package, Shield, Cloud
} from 'lucide-react';
import { supabase } from '../lib/supabase';
import { usePersistedState } from '../hooks/usePersistedState';
import PlatformDashboard from '../components/platform/PlatformDashboard';
import CompaniesManager from '../components/platform/CompaniesManager';
import DeletedCompaniesManager from '../components/platform/DeletedCompaniesManager';
import UsersManager from '../components/platform/UsersManager';
import SubscriptionsManager from '../components/platform/SubscriptionsManager';
import InvoicesManager from '../components/platform/InvoicesManager';
import SupportTicketsManager from '../components/platform/SupportTicketsManager';
import ActivityLogsViewer from '../components/platform/ActivityLogsViewer';
import AnalyticsManager from '../components/platform/AnalyticsManager';
import YiriIA from '../components/platform/YiriIA';
import PlatformSettingsManager from '../components/platform/PlatformSettingsManager';
import FinanceManager from '../components/platform/FinanceManager';
import CommunicationManager from '../components/platform/CommunicationManager';
import BlogManager from '../components/platform/BlogManager';
import NewsletterManager from '../components/platform/NewsletterManager';
import CountriesManager from '../components/platform/CountriesManager';
import NetworkPacksManager from '../components/platform/NetworkPacksManager';
import AITokenPacksManager from '../components/platform/AITokenPacksManager';
import PrivateEventsManager from '../components/platform/PrivateEventsManager';
import VIPSupportManager from '../components/platform/VIPSupportManager';
import AccountManagerProfile from '../components/platform/AccountManagerProfile';
import PortalNotificationBell from '../components/platform/PortalNotificationBell';
import CompanyModulesManager from '../components/platform/CompanyModulesManager';
import IntegrationsSettingsManager from '../components/platform/IntegrationsSettingsManager';
import IntegrationRequestsManager from '../components/platform/IntegrationRequestsManager';
import WalletSettingsManager from '../components/platform/WalletSettingsManager';
import AntivirusManager from '../components/platform/AntivirusManager';
import AdministrativeDocumentsManager from '../components/platform/AdministrativeDocumentsManager';
import PartnerLawFirmsManager from '../components/platform/PartnerLawFirmsManager';
import TipsAdviceAdminManager from '../components/platform/TipsAdviceAdminManager';
import SEOManager from '../components/platform/SEOManager';
import PCloudSettingsManager from '../components/platform/PCloudSettingsManager';

type MenuItem = 'dashboard' | 'companies' | 'deleted-companies' | 'users' | 'subscriptions' | 'network-packs' | 'ai-token-packs' | 'invoices' | 'finance' | 'support' | 'activity' | 'analytics' | 'yiri-ia' | 'communication' | 'campagne' | 'blog' | 'newsletter' | 'countries' | 'private-events' | 'vip-support' | 'account-manager' | 'company-modules' | 'integrations' | 'integration-requests' | 'wallet-settings' | 'antivirus' | 'admin-documents' | 'partner-law-firms' | 'tips-advice' | 'seo' | 'pcloud-storage' | 'settings';

interface PortalAdmin {
  id: string;
  username: string;
  email: string;
  full_name: string;
  role: string;
  permissions: string[];
}

export default function PlatformAdmin() {
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [selectedMenu, setSelectedMenu] = usePersistedState<MenuItem>('portal_admin_menu', 'dashboard');
  const [admin, setAdmin] = useState<PortalAdmin | null>(null);
  const [loading, setLoading] = useState(true);
  const [sessionTime, setSessionTime] = useState('00:00:00');
  const [loginTime] = useState(Date.now());
  const [companiesMenuOpen, setCompaniesMenuOpen] = usePersistedState<boolean>('portal_companies_menu_open', false);
  const [financeMenuOpen, setFinanceMenuOpen] = usePersistedState<boolean>('portal_finance_menu_open', false);
  const [communicationMenuOpen, setCommunicationMenuOpen] = usePersistedState<boolean>('portal_communication_menu_open', false);
  const [networkMenuOpen, setNetworkMenuOpen] = usePersistedState<boolean>('portal_network_menu_open', false);
  const [integrationsMenuOpen, setIntegrationsMenuOpen] = usePersistedState<boolean>('portal_integrations_menu_open', false);
  const [resourcesMenuOpen, setResourcesMenuOpen] = usePersistedState<boolean>('portal_resources_menu_open', false);
  const [settingsMenuOpen, setSettingsMenuOpen] = usePersistedState<boolean>('portal_settings_menu_open', false);
  const [hasUnreadVIPMessages, setHasUnreadVIPMessages] = useState(false);
  const [platformLogo, setPlatformLogo] = useState<string | null>(null);

  useEffect(() => {
    checkPortalAdmin();
  }, []);

  useEffect(() => {
    const loadPlatformLogo = async () => {
      try {
        const { data } = await supabase
          .from('platform_settings')
          .select('platform_logo_url')
          .maybeSingle();

        if (data?.platform_logo_url) {
          setPlatformLogo(data.platform_logo_url);
        }
      } catch (error) {
      }
    };
    loadPlatformLogo();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const elapsed = Date.now() - loginTime;
      const hours = Math.floor(elapsed / 3600000);
      const minutes = Math.floor((elapsed % 3600000) / 60000);
      const seconds = Math.floor((elapsed % 60000) / 1000);
      setSessionTime(`${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`);
    }, 1000);

    return () => clearInterval(interval);
  }, [loginTime]);

  useEffect(() => {
    const checkUnreadVIPMessages = async () => {
      const { data: unreadMessages } = await supabase
        .from('vip_ticket_messages')
        .select('id')
        .eq('is_admin_message', false)
        .eq('is_read', false)
        .limit(1);

      setHasUnreadVIPMessages(unreadMessages && unreadMessages.length > 0);
    };

    checkUnreadVIPMessages();

    const messagesChannel = supabase
      .channel('portal-vip-messages-updates')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'vip_ticket_messages'
        },
        () => {
          checkUnreadVIPMessages();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(messagesChannel);
    };
  }, []);

  const checkPortalAdmin = async () => {
    const adminData = sessionStorage.getItem('portal_admin');

    if (!adminData) {
      window.location.replace('/portal/login');
      return;
    }

    try {
      const parsedAdmin = JSON.parse(adminData) as PortalAdmin;
      setAdmin(parsedAdmin);
    } catch (error) {
      window.location.replace('/portal/login');
    } finally {
      setLoading(false);
    }
  };

  const handleSignOut = () => {
    sessionStorage.removeItem('portal_admin');
    window.location.replace('/portal/login');
  };

  const menuItems = [
    { id: 'dashboard' as MenuItem, label: 'Tableau de bord', icon: LayoutDashboard },
    { id: 'users' as MenuItem, label: 'Utilisateurs', icon: Users },
    { id: 'countries' as MenuItem, label: 'Pays actifs', icon: Globe },
    { id: 'support' as MenuItem, label: 'Support', icon: MessageSquare },
    { id: 'activity' as MenuItem, label: 'Activité', icon: Activity },
    { id: 'analytics' as MenuItem, label: 'Analyses', icon: BarChart3 },
    { id: 'yiri-ia' as MenuItem, label: 'YIRI IA', icon: Bot },
  ];

  const companiesSubMenu = [
    { id: 'companies' as MenuItem, label: 'Actives' },
    { id: 'deleted-companies' as MenuItem, label: 'Supprimées' },
    { id: 'company-modules' as MenuItem, label: 'Modules' },
  ];

  const financeSubMenu = [
    { id: 'finance' as MenuItem, label: 'Gestion' },
    { id: 'invoices' as MenuItem, label: 'Facturation' },
    { id: 'subscriptions' as MenuItem, label: 'Plans d\'Abonnement' },
    { id: 'network-packs' as MenuItem, label: 'Packs Réseau' },
    { id: 'ai-token-packs' as MenuItem, label: 'Packs Tokens AI' },
  ];

  const communicationSubMenu = [
    { id: 'campagne' as MenuItem, label: 'Campagnes' },
    { id: 'blog' as MenuItem, label: 'Blog' },
    { id: 'newsletter' as MenuItem, label: 'Newsletter' },
  ];

  const networkSubMenu = [
    { id: 'private-events' as MenuItem, label: 'Événements Privés' },
    { id: 'vip-support' as MenuItem, label: 'Support VIP' },
    { id: 'account-manager' as MenuItem, label: 'Gestionnaire de Compte VIP' },
  ];

  const integrationsSubMenu = [
    { id: 'integrations' as MenuItem, label: 'Paramètres' },
    { id: 'integration-requests' as MenuItem, label: 'Demandes des Utilisateurs' },
  ];

  const resourcesSubMenu = [
    { id: 'admin-documents' as MenuItem, label: 'Documents Administratifs' },
    { id: 'partner-law-firms' as MenuItem, label: 'Cabinets Partenaires' },
    { id: 'tips-advice' as MenuItem, label: 'Astuces & Conseils' },
  ];

  const settingsSubMenu = [
    { id: 'settings' as MenuItem, label: 'Plateforme' },
    { id: 'seo' as MenuItem, label: 'SEO & Référencement' },
    { id: 'pcloud-storage' as MenuItem, label: 'Stockage pCloud' },
    { id: 'wallet-settings' as MenuItem, label: 'Apple & Google Wallet' },
    { id: 'antivirus' as MenuItem, label: 'Antivirus (ClamAV)' },
  ];

  const renderContent = () => {
    switch (selectedMenu) {
      case 'dashboard':
        return <PlatformDashboard />;
      case 'companies':
        return <CompaniesManager />;
      case 'deleted-companies':
        return <DeletedCompaniesManager />;
      case 'company-modules':
        return <CompanyModulesManager />;
      case 'users':
        return <UsersManager />;
      case 'subscriptions':
        return <SubscriptionsManager />;
      case 'network-packs':
        return <NetworkPacksManager />;
      case 'ai-token-packs':
        return <AITokenPacksManager />;
      case 'invoices':
        return <InvoicesManager />;
      case 'finance':
        return <FinanceManager />;
      case 'campagne':
        return <CommunicationManager />;
      case 'blog':
        return <BlogManager />;
      case 'newsletter':
        return <NewsletterManager />;
      case 'countries':
        return <CountriesManager />;
      case 'private-events':
        return <PrivateEventsManager />;
      case 'vip-support':
        return <VIPSupportManager />;
      case 'account-manager':
        return <AccountManagerProfile />;
      case 'support':
        return <SupportTicketsManager />;
      case 'activity':
        return <ActivityLogsViewer />;
      case 'analytics':
        return <AnalyticsManager />;
      case 'yiri-ia':
        return <YiriIA />;
      case 'integrations':
        return <IntegrationsSettingsManager />;
      case 'integration-requests':
        return <IntegrationRequestsManager />;
      case 'admin-documents':
        return <AdministrativeDocumentsManager />;
      case 'partner-law-firms':
        return <PartnerLawFirmsManager />;
      case 'tips-advice':
        return <TipsAdviceAdminManager />;
      case 'settings':
        return <PlatformSettingsManager adminRole={admin?.role || ''} />;
      case 'seo':
        return <SEOManager />;
      case 'pcloud-storage':
        return <PCloudSettingsManager />;
      case 'wallet-settings':
        return <WalletSettingsManager />;
      case 'antivirus':
        return <AntivirusManager />;
      default:
        return <PlatformDashboard />;
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-blue-600 border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600">Vérification des permissions...</p>
        </div>
      </div>
    );
  }

  if (!admin) {
    return null;
  }

  return (
    <div className="flex h-screen bg-gray-50">
      <aside
        className={`${
          sidebarOpen ? 'w-64' : 'w-20'
        } bg-gradient-to-b from-gray-900 to-gray-800 text-white transition-all duration-300 flex flex-col`}
      >
        <div className="p-4 flex items-center justify-between border-b border-gray-700">
          {platformLogo ? (
            <img
              src={platformLogo}
              alt="Logo"
              className={`${sidebarOpen ? 'h-10' : 'h-8'} object-contain transition-all duration-300`}
            />
          ) : (
            sidebarOpen && (
              <div>
                <h1 className="text-xl font-black">Portal Admin</h1>
                <p className="text-xs text-gray-400">Lengo 360</p>
              </div>
            )
          )}
          <button
            onClick={() => setSidebarOpen(!sidebarOpen)}
            className="p-2 hover:bg-gray-700 rounded-lg transition-colors"
          >
            {sidebarOpen ? <X size={20} /> : <Menu size={20} />}
          </button>
        </div>

        <nav className="flex-1 p-4 space-y-2 overflow-y-auto">
          <button
            onClick={() => setSelectedMenu('dashboard')}
            className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
              selectedMenu === 'dashboard'
                ? 'bg-blue-600 text-white'
                : 'text-gray-300 hover:bg-gray-700'
            }`}
          >
            <LayoutDashboard size={20} />
            {sidebarOpen && <span className="font-medium">Tableau de bord</span>}
          </button>

          <div className="space-y-1">
            <button
              onClick={() => setCompaniesMenuOpen(!companiesMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'companies' || selectedMenu === 'deleted-companies'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Building2 size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Entreprises</span>
                  {companiesMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {companiesMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {companiesSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setFinanceMenuOpen(!financeMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'finance' || selectedMenu === 'invoices' || selectedMenu === 'subscriptions'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Wallet size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Finances</span>
                  {financeMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {financeMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {financeSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setCommunicationMenuOpen(!communicationMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'campagne' || selectedMenu === 'blog' || selectedMenu === 'newsletter'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Send size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Communication</span>
                  {communicationMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {communicationMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {communicationSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setNetworkMenuOpen(!networkMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'private-events' || selectedMenu === 'vip-support' || selectedMenu === 'account-manager'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Network size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Réseau Lengo</span>
                  {networkMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {networkMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {networkSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium flex-1 text-left">{subItem.label}</span>
                    {subItem.id === 'vip-support' && (
                      <span className="relative flex h-2 w-2">
                        <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${hasUnreadVIPMessages ? 'bg-red-400' : 'bg-green-400'} opacity-75`}></span>
                        <span className={`relative inline-flex rounded-full h-2 w-2 ${hasUnreadVIPMessages ? 'bg-red-500' : 'bg-green-500'}`}></span>
                      </span>
                    )}
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setIntegrationsMenuOpen(!integrationsMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'integrations' || selectedMenu === 'integration-requests'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Package size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Intégrations</span>
                  {integrationsMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {integrationsMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {integrationsSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium flex-1 text-left">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <div className="space-y-1">
            <button
              onClick={() => setResourcesMenuOpen(!resourcesMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'admin-documents'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <BookOpen size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Ressources</span>
                  {resourcesMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {resourcesMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {resourcesSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium flex-1 text-left">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          {menuItems.filter(item => item.id !== 'dashboard').map((item) => (
            <button
              key={item.id}
              onClick={() => setSelectedMenu(item.id)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === item.id
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <item.icon size={20} />
              {sidebarOpen && <span className="font-medium">{item.label}</span>}
            </button>
          ))}

          <div className="space-y-1">
            <button
              onClick={() => setSettingsMenuOpen(!settingsMenuOpen)}
              className={`w-full flex items-center gap-3 px-4 py-3 rounded-lg transition-colors ${
                selectedMenu === 'settings' || selectedMenu === 'wallet-settings' || selectedMenu === 'antivirus'
                  ? 'bg-blue-600 text-white'
                  : 'text-gray-300 hover:bg-gray-700'
              }`}
            >
              <Settings size={20} />
              {sidebarOpen && (
                <>
                  <span className="font-medium flex-1 text-left">Paramètres</span>
                  {settingsMenuOpen ? <ChevronDown size={16} /> : <ChevronRight size={16} />}
                </>
              )}
            </button>

            {settingsMenuOpen && sidebarOpen && (
              <div className="ml-4 space-y-1 border-l-2 border-gray-700 pl-2">
                {settingsSubMenu.map((subItem) => (
                  <button
                    key={subItem.id}
                    onClick={() => setSelectedMenu(subItem.id)}
                    className={`w-full flex items-center gap-2 px-4 py-2 rounded-lg text-sm transition-colors ${
                      selectedMenu === subItem.id
                        ? 'bg-blue-600 text-white'
                        : 'text-gray-300 hover:bg-gray-700'
                    }`}
                  >
                    <span className="font-medium flex-1 text-left">{subItem.label}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </nav>

        <div className="p-4 border-t border-gray-700">
          <div className={`${sidebarOpen ? 'flex items-center gap-3 mb-3' : 'text-center'}`}>
            {sidebarOpen ? (
              <>
                <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold">
                  {admin.full_name[0].toUpperCase()}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate">{admin.full_name}</p>
                  <p className="text-xs text-gray-400">
                    {admin.role === 'super_admin' ? 'Super Admin' :
                     admin.role === 'admin' ? 'Admin' : 'Support'}
                  </p>
                </div>
              </>
            ) : (
              <div className="w-10 h-10 bg-blue-600 rounded-full flex items-center justify-center font-bold mx-auto">
                {admin.full_name[0].toUpperCase()}
              </div>
            )}
          </div>
          <button
            onClick={handleSignOut}
            className="w-full flex items-center justify-center gap-2 px-4 py-2 bg-red-600 hover:bg-red-700 rounded-lg transition-colors"
          >
            <LogOut size={18} />
            {sidebarOpen && <span className="font-semibold">Déconnexion</span>}
          </button>
        </div>
      </aside>

      <main className="flex-1 overflow-y-auto">
        <div className="bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between sticky top-0 z-10">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {selectedMenu === 'companies' || selectedMenu === 'deleted-companies' || selectedMenu === 'company-modules'
                ? `Entreprises - ${companiesSubMenu.find(item => item.id === selectedMenu)?.label}`
                : selectedMenu === 'finance' || selectedMenu === 'invoices' || selectedMenu === 'subscriptions' || selectedMenu === 'network-packs' || selectedMenu === 'ai-token-packs'
                ? `Finances - ${financeSubMenu.find(item => item.id === selectedMenu)?.label}`
                : selectedMenu === 'campagne' || selectedMenu === 'blog' || selectedMenu === 'newsletter'
                ? `Communication - ${communicationSubMenu.find(item => item.id === selectedMenu)?.label}`
                : selectedMenu === 'private-events' || selectedMenu === 'vip-support' || selectedMenu === 'account-manager'
                ? `Réseau Lengo - ${networkSubMenu.find(item => item.id === selectedMenu)?.label}`
                : selectedMenu === 'integrations' || selectedMenu === 'integration-requests'
                ? `Intégrations - ${integrationsSubMenu.find(item => item.id === selectedMenu)?.label}`
                : selectedMenu === 'settings' || selectedMenu === 'wallet-settings' || selectedMenu === 'antivirus'
                ? `Paramètres - ${settingsSubMenu.find(item => item.id === selectedMenu)?.label}`
                : menuItems.find(item => item.id === selectedMenu)?.label}
            </h2>
            <p className="text-sm text-gray-600">Administration de la plateforme Lengo 360</p>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 px-4 py-2 bg-gray-50 rounded-lg border border-gray-200">
              <Clock size={18} className="text-gray-600" />
              <span className="text-sm font-mono font-semibold text-gray-700">{sessionTime}</span>
            </div>
            {admin && <PortalNotificationBell adminId={admin.id} />}
          </div>
        </div>

        <div className="p-6">
          {renderContent()}
        </div>
      </main>
    </div>
  );
}
