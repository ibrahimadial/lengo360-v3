import { useState, useEffect } from 'react';
import {
  LayoutDashboard, ShoppingCart, Users, FileText, DollarSign,
  Package, FolderKanban, Network, Briefcase, Mail, UserCog, Settings,
  ChevronDown, ChevronRight, Menu, X, LogOut, MapPin, Scale, Handshake,
  TrendingUp, TrendingDown, AlertCircle, Clock, CheckCircle, Truck, HeadphonesIcon, Upload, Bot, Sparkles, Moon, Sun, UserCheck
} from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { usePermissions } from '../hooks/usePermissions';
import { formatCurrency } from '../utils/formatCurrency';
import { formatLargeNumber, formatLargeCurrency } from '../utils/formatNumber';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import { usePageNavigation } from '../hooks/useNavigate';
import NotificationBell from '../components/notifications/NotificationBell';
import TrialCountdown from '../components/notifications/TrialCountdown';
import TrialExpiredBanner, { TrialCountdownBanner } from '../components/network/TrialExpiredBanner';
import TrialExpiredModal from '../components/network/TrialExpiredModal';
import { useSubscription } from '../hooks/useSubscription';
import { useDarkMode } from '../hooks/useDarkMode';
import SessionManager from '../components/security/SessionManager';
import ReconnectModal from '../components/security/ReconnectModal';
import DuplicateSessionModal from '../components/security/DuplicateSessionModal';
import ChangePasswordModal from '../components/auth/ChangePasswordModal';
import FlashInfo from '../components/common/FlashInfo';
import ClientManager from '../components/clients/ClientManager';
import ProspectManager from '../components/prospects/ProspectManager';
import SupplierManager from '../components/suppliers/SupplierManager';
import QuoteManager from '../components/quotes/QuoteManager';
import QuoteStatistics from '../components/quotes/QuoteStatistics';
import OrderManager from '../components/orders/OrderManager';
import InvoiceManager from '../components/invoices/InvoiceManager';
import SupplierInvoiceManager from '../components/suppliers/SupplierInvoiceManager';
import PaymentManager from '../components/payments/PaymentManager';
import PaymentStatistics from '../components/payments/PaymentStatistics';
import AccountingDashboard from '../components/accounting/AccountingDashboard';
import ChartOfAccountsManager from '../components/accounting/ChartOfAccountsManager';
import JournalEntries from '../components/accounting/JournalEntries';
import GeneralLedger from '../components/accounting/GeneralLedger';
import TrialBalance from '../components/accounting/TrialBalance';
import LocalBank from '../components/accounting/LocalBank';
import CashRegister from '../components/accounting/CashRegister';
import WireTransfer from '../components/accounting/WireTransfer';
import InternalTransfer from '../components/accounting/InternalTransfer';
import DepositSlips from '../components/accounting/DepositSlips';
import DailyExpenses from '../components/accounting/DailyExpenses';
import TaxCharges from '../components/accounting/TaxCharges';
import VATManager from '../components/accounting/VATManager';
import MiscPayments from '../components/accounting/MiscPayments';
import FinancialStatements from '../components/accounting/FinancialStatements';
import AdvancedAnalytics from '../components/accounting/AdvancedAnalytics';
import DecisionSupport from '../components/accounting/DecisionSupport';
import IntelligentAutomation from '../components/accounting/IntelligentAutomation';
import ProductManager from '../components/products/ProductManager';
import CategoryManager from '../components/products/CategoryManager';
import ServiceStatistics from '../components/products/ServiceStatistics';
import ProductStatistics from '../components/products/ProductStatistics';
import WarehouseManager from '../components/stock/WarehouseManager';
import StockMovements from '../components/stock/StockMovements';
import RestockManager from '../components/stock/RestockManager';
import StockStatistics from '../components/stock/StockStatistics';
import ShipmentManager from '../components/shipments/ShipmentManager';
import ShipmentStatistics from '../components/shipments/ShipmentStatistics';
import ProjectManager from '../components/projects/ProjectManager';
import TodoManager from '../components/projects/TodoManager';
import ProjectCalendar from '../components/projects/ProjectCalendar';
import ProjectReports from '../components/projects/ProjectReports';
import CompanyDirectory from '../components/network/CompanyDirectory';
import ConnectionManager from '../components/network/ConnectionManager';
import MessagingSystem from '../components/network/MessagingSystem';
import BusinessOpportunities from '../components/network/BusinessOpportunities';
import SubscriptionManager from '../components/network/SubscriptionManager';
import NetworkAnalytics from '../components/network/NetworkAnalytics';
import PrivateEvents from '../components/network/PrivateEvents';
import PremiumDirectory from '../components/network/PremiumDirectory';
import VIPSupport from '../components/network/VIPSupport';
import YiriAIAssistant from '../components/network/YiriAIAssistant';
import YiriAIChat from '../components/network/YiriAIChat';
import CRMDashboard from '../components/crm/CRMDashboard';
import ContactsManager from '../components/crm/ContactsManager';
import OpportunitiesManager from '../components/crm/OpportunitiesManager';
import InteractionsManager from '../components/crm/InteractionsManager';
import CRMTasksManager from '../components/crm/TasksManager';
import DocumentsManager from '../components/crm/DocumentsManager';
import CalendarView from '../components/crm/CalendarView';
import ReportsAnalytics from '../components/crm/ReportsAnalytics';
import IntegrationsManager from '../components/crm/IntegrationsManager';
import WhatsAppMessaging from '../components/crm/WhatsAppMessaging';
import ContractsManager from '../components/legal/ContractsManager';
import DisputesManager from '../components/legal/DisputesManager';
import LegalFeesManager from '../components/legal/LegalFeesManager';
import LawFirmsManager from '../components/legal/LawFirmsManager';
import ConsultantsManager from '../components/legal/ConsultantsManager';
import PartnershipsManager from '../components/partnerships/PartnershipsManager';
import ResourcesManager from '../components/resources/ResourcesManager';
import HRManager from '../components/hr/HRManager';
import HREmployeeView from '../components/hr/HREmployeeView';
import SkillsManager from '../components/hr/SkillsManager';
import TimeTrackingManager from '../components/hr/TimeTrackingManager';
import DepartmentManagement from '../components/hr/DepartmentManagement';
import EmployeeDocumentsManager from '../components/hr/EmployeeDocumentsManager';
import AssignmentsManager from '../components/hr/AssignmentsManager';
import HRDocumentsManager from '../components/hr/HRDocumentsManager';
import LeaveRequestsManager from '../components/hr/LeaveRequestsManager';
import ExpenseReportsManager from '../components/hr/ExpenseReportsManager';
import RecruitmentManager from '../components/hr/RecruitmentManager';
import PayrollManager from '../components/hr/PayrollManager';
import Workspace from './Workspace';
import SMSManager from '../components/promotion/SMSManager';
import EmailingManager from '../components/promotion/EmailingManager';
import NotePro from '../components/promotion/NotePro';
import GeneralSettings from '../components/settings/GeneralSettings';
import PusherSettings from '../components/settings/PusherSettings';
import InvoiceReminderSettings from '../components/settings/InvoiceReminderSettings';
import AITokensManager from '../components/network/AITokensManager';
import UsersAndRolesManager from '../components/users/UsersAndRolesManager';
import SupportManager from '../components/support/SupportManager';
import StatisticsDashboard from '../components/statistics/StatisticsDashboard';
import POSManager from '../components/pos/POSManager';
import DataImportManager from '../components/import/DataImportManager';
import { useCompanyModules } from '../hooks/useCompanyModules';
import { useCompanyCurrency } from '../hooks/useCompanyCurrency';
import EmployeeDashboard from '../components/dashboard/EmployeeDashboard';
import PersonalTasksManager from '../components/dashboard/PersonalTasksManager';

interface MenuItem {
  id: string;
  label: string;
  icon?: any;
  subItems?: SubMenuItem[];
  isSection?: boolean;
}

interface SubMenuItem {
  id: string;
  label: string;
  description?: string;
  subItems?: string[];
}

interface Customer {
  id: string;
  name: string;
  company_name: string | null;
  type: string;
  third_party_nature: string;
  status: string;
  created_at: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  customer_id: string;
  issue_date: string;
  due_date: string;
  total_amount: number;
  status: string;
  customers: {
    name: string;
    company_name: string | null;
    type: string;
  };
}

export default function DashboardApp() {
  const { currency, loading: currencyLoading } = useCompanyCurrency();
  const { permissions, canAccessModule, isAdmin, isSuperAdmin, roleName, loading: permissionsLoading, permissionsUpdated, reloadPermissions } = usePermissions();
  const { subscription } = useSubscription();
  const { hasPOS, hasProducts, hasServices, loading: modulesLoading } = useCompanyModules();
  const { isDarkModeFeatureEnabled, userDarkMode, toggleDarkMode } = useDarkMode();
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [expandedMenus, setExpandedMenus] = useState<string[]>([]);
  const [expandedSubMenus, setExpandedSubMenus] = useState<string[]>([]);
  const { currentPage: selectedItem, navigate: navigateToNewPage } = usePageNavigation('dashboard');
  const [ipAddress, setIpAddress] = useState<string | null>(null);
  const [countryCode, setCountryCode] = useState<string | null>(null);
  const [showQuickActions, setShowQuickActions] = useState(false);
  const [recentCustomers, setRecentCustomers] = useState<Customer[]>([]);
  const [recentInvoices, setRecentInvoices] = useState<Invoice[]>([]);
  const [activeClientsCount, setActiveClientsCount] = useState(0);
  const [showActivityModal, setShowActivityModal] = useState(false);
  const [activityModalType, setActivityModalType] = useState<'unpaid' | 'pending_quotes' | 'partial' | 'orders' | null>(null);
  const [currentPlan, setCurrentPlan] = useState<string>('Chargement...');
  const [currentMonthRevenue, setCurrentMonthRevenue] = useState(0);
  const [lastMonthRevenue, setLastMonthRevenue] = useState(0);
  const [revenueGrowth, setRevenueGrowth] = useState(0);
  const [showReconnectModal, setShowReconnectModal] = useState(false);
  const [showDuplicateSessionModal, setShowDuplicateSessionModal] = useState(false);
  const [duplicateBrowserInfo, setDuplicateBrowserInfo] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [companyName, setCompanyName] = useState<string>('');
  const [monthlySalesCount, setMonthlySalesCount] = useState(0);
  const [activeProjectsCount, setActiveProjectsCount] = useState(0);
  const [unpaidInvoicesCount, setUnpaidInvoicesCount] = useState(0);
  const [pendingQuotesCount, setPendingQuotesCount] = useState(0);
  const [partialInvoicesCount, setPartialInvoicesCount] = useState(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [modalData, setModalData] = useState<any[]>([]);
  const [loadingModalData, setLoadingModalData] = useState(false);
  const [hasUnreadVIPMessages, setHasUnreadVIPMessages] = useState(false);
  const [platformLogo, setPlatformLogo] = useState<string | null>(null);
  const [logoLoaded, setLogoLoaded] = useState(false);
  const [showChangePasswordModal, setShowChangePasswordModal] = useState(false);
  const [mustChangePassword, setMustChangePassword] = useState(false);
  const [showYiriAIChat, setShowYiriAIChat] = useState(false);
  const [sidebarColor, setSidebarColor] = useState<string>('#2362B0');
  const [sidebarBgColor, setSidebarBgColor] = useState<string>('#FFFFFF');
  const { signOut, user } = useAuth();

  // Fonction pour déterminer si le texte doit être clair ou foncé en fonction du fond
  const getTextColor = (bgColor: string): string => {
    const hex = bgColor.replace('#', '');
    const r = parseInt(hex.substring(0, 2), 16);
    const g = parseInt(hex.substring(2, 4), 16);
    const b = parseInt(hex.substring(4, 6), 16);
    const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
    return luminance > 0.5 ? '#1F2937' : '#FFFFFF';
  };

  const textColor = getTextColor(sidebarBgColor);

  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/dashboard');
      return;
    }
  }, []);

  useEffect(() => {
    const checkPasswordChange = async () => {
      if (!user) return;

      try {
        const { data } = await supabase
          .from('profiles')
          .select('force_password_change')
          .eq('id', user.id)
          .maybeSingle();

        if (data?.force_password_change) {
          setShowChangePasswordModal(true);
          setMustChangePassword(true);
        }
      } catch (error) {
      }
    };

    checkPasswordChange();
  }, [user]);

  useEffect(() => {
    const loadPlatformLogo = async () => {
      try {
        const { data } = await supabase
          .from('platform_settings')
          .select('platform_logo_url')
          .maybeSingle();

        if (data?.platform_logo_url) {
          // Précharger l'image avant de l'afficher
          const img = new Image();
          img.onload = () => {
            setPlatformLogo(data.platform_logo_url);
            setLogoLoaded(true);
          };
          img.onerror = () => {
            // Si l'image ne charge pas, afficher le fallback
            setLogoLoaded(true);
          };
          img.src = data.platform_logo_url;
        } else {
          setLogoLoaded(true);
        }
      } catch (error) {
        setLogoLoaded(true);
      }
    };
    loadPlatformLogo();
  }, []);

  useEffect(() => {
    const loadSidebarColors = async () => {
      try {
        const { data } = await supabase
          .from('platform_settings')
          .select('sidebar_color, sidebar_bg_color')
          .maybeSingle();

        if (data?.sidebar_color) {
          setSidebarColor(data.sidebar_color);
        }
        if (data?.sidebar_bg_color) {
          setSidebarBgColor(data.sidebar_bg_color);
        }
      } catch (error) {
      }
    };
    loadSidebarColors();

    const channel = supabase
      .channel('platform_settings_changes')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'platform_settings'
        },
        (payload) => {
          if (payload.new.sidebar_color) {
            setSidebarColor(payload.new.sidebar_color);
          }
          if (payload.new.sidebar_bg_color) {
            setSidebarBgColor(payload.new.sidebar_bg_color);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  useEffect(() => {
    const fetchLocationAndIP = async () => {
      try {
        const { data: platformSettings } = await supabase
          .from('platform_settings')
          .select('ipapi_enabled, ipapi_api_key, ipapi_plan')
          .maybeSingle();

        if (!platformSettings?.ipapi_enabled) {
          return;
        }

        const apiKey = platformSettings.ipapi_api_key;
        const ipapiUrl = apiKey && platformSettings.ipapi_plan !== 'free'
          ? `https://ipapi.co/json/?key=${apiKey}`
          : 'https://ipapi.co/json/';

        const response = await fetch(ipapiUrl, {
          headers: {
            'Accept': 'application/json',
          },
        });

        if (!response.ok) {
          try {
            const fallbackResponse = await fetch('https://api.ipify.org?format=json');
            if (fallbackResponse.ok) {
              const fallbackData = await fallbackResponse.json();
              if (fallbackData.ip) {
                setIpAddress(fallbackData.ip);
              }
            }
          } catch (fallbackError) {
          }
          return;
        }

        const data = await response.json();

        if (data.ip) {
          setIpAddress(data.ip);
        }

        if (data.country_code) {
          setCountryCode(data.country_code);
        }
      } catch (error) {
        try {
          const fallbackResponse = await fetch('https://api.ipify.org?format=json');
          if (fallbackResponse.ok) {
            const fallbackData = await fallbackResponse.json();
            if (fallbackData.ip) {
              setIpAddress(fallbackData.ip);
            }
          }
        } catch (fallbackError) {
        }
      }
    };

    fetchLocationAndIP();
  }, []);

  useEffect(() => {
    const fetchUserEmail = async () => {
      if (!user) return;
      try {
        const { data } = await supabase.auth.getUser();
        if (data.user?.email) {
          setUserEmail(data.user.email);
        }
      } catch (error) {
      }
    };
    fetchUserEmail();
  }, [user]);

  useEffect(() => {
    // Ne pas afficher le modal si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    const sessionExpired = localStorage.getItem('session_expired');
    if (sessionExpired === 'true' && user) {
      setShowReconnectModal(true);
    }
  }, [user]);

  const handleInactiveSession = () => {
    // Ne pas afficher le modal si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    localStorage.setItem('session_expired', 'true');
    setShowReconnectModal(true);
  };

  const handleDuplicateSession = (browserInfo: string) => {
    // Ne pas afficher le modal si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    localStorage.setItem('duplicate_session', 'true');
    setDuplicateBrowserInfo(browserInfo);
    setShowDuplicateSessionModal(true);
  };

  const handleReconnectSuccess = () => {
    localStorage.removeItem('session_expired');
    setShowReconnectModal(false);
    window.location.reload();
  };

  const handleReconnectCancel = async () => {
    localStorage.removeItem('session_expired');
    await signOut();
    window.location.replace('/login');
  };

  const handleDuplicateSessionDisconnect = async () => {
    localStorage.removeItem('duplicate_session');
    await signOut();
    window.location.replace('/login');
  };

  const handleRetryDuplicateSession = async (): Promise<boolean> => {
    if (!user?.id) return false;

    try {
      const browserFingerprint = generateBrowserFingerprint();
      const sessionToken = `${user.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const { data: duplicateCheck, error } = await supabase
        .rpc('check_duplicate_session', {
          p_user_id: user.id,
          p_session_token: sessionToken,
          p_browser_fingerprint: browserFingerprint
        });

      if (error) {
        return false;
      }

      if (!duplicateCheck || duplicateCheck.length === 0 || !duplicateCheck[0].has_duplicate) {
        const { error: upsertError } = await supabase.rpc('upsert_user_session', {
          p_user_id: user.id,
          p_session_token: sessionToken,
          p_browser_fingerprint: browserFingerprint,
          p_ip_address: null
        });

        if (upsertError) {
          return false;
        }

        localStorage.removeItem('duplicate_session');
        setShowDuplicateSessionModal(false);

        setTimeout(() => {
          window.location.reload();
        }, 500);

        return true;
      }

      return false;
    } catch (error) {
      return false;
    }
  };

  function generateBrowserFingerprint(): string {
    const nav = navigator;
    const screen = window.screen;

    const fingerprint = [
      nav.userAgent,
      nav.language,
      screen.colorDepth,
      screen.width,
      screen.height,
      new Date().getTimezoneOffset(),
      !!window.sessionStorage,
      !!window.localStorage,
    ].join('|');

    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(36);
  }

  useEffect(() => {
    const fetchCurrentPlan = async () => {
      if (!user) return;

      try {
        const { data: profile } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', user.id)
          .single();

        if (!profile?.company_id) {
          setCurrentPlan('Aucun Plan');
          return;
        }

        const { data: company } = await supabase
          .from('companies')
          .select('name')
          .eq('id', profile.company_id)
          .single();

        if (company?.name) {
          setCompanyName(company.name);
        }

        const { data: subscription } = await supabase
          .from('company_subscriptions')
          .select(`
            status,
            subscription_plans(name)
          `)
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (subscription && subscription.subscription_plans) {
          setCurrentPlan(subscription.subscription_plans.name);
        } else {
          setCurrentPlan('Aucun Plan');
        }
      } catch (error) {
        setCurrentPlan('Erreur');
      }
    };

    fetchCurrentPlan();
  }, [user]);


  // Validation et debug de selectedItem
  useEffect(() => {
                                        
    if (!selectedItem || selectedItem.trim() === '') {
            navigateToNewPage('dashboard');
      return;
    }
  }, [selectedItem, permissionsLoading, modulesLoading, isAdmin, isSuperAdmin, roleName]);


  useEffect(() => {
    const fetchDashboardData = async () => {
      if (!user) return;

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: customersData } = await supabase
          .from('customers')
          .select('id, name, company_name, type, third_party_nature, status, created_at')
          .eq('company_id', profileData.company_id)
          .neq('name', 'Lengo360 Platform')
          .order('created_at', { ascending: false })
          .limit(5);

        if (customersData) {
          setRecentCustomers(customersData);
        }

        const { data: invoicesData } = await supabase
          .from('invoices')
          .select(`
            id,
            invoice_number,
            customer_id,
            issue_date,
            due_date,
            total_amount,
            status,
            customers (
              name,
              company_name,
              type
            )
          `)
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .order('issue_date', { ascending: false })
          .limit(5);

        if (invoicesData) {
          setRecentInvoices(invoicesData);
        }

        const { count } = await supabase
          .from('customers')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .eq('status', 'client')
          .neq('name', 'Lengo360 Platform');

        if (count !== null) {
          setActiveClientsCount(count);
        }

        const now = new Date();
        const currentMonthStart = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
        const lastMonthStart = new Date(now.getFullYear(), now.getMonth() - 1, 1).toISOString();
        const lastMonthEnd = new Date(now.getFullYear(), now.getMonth(), 0, 23, 59, 59).toISOString();

        const { data: currentMonthInvoices } = await supabase
          .from('invoices')
          .select('total_amount')
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('issue_date', currentMonthStart)
          .in('status', ['sent', 'paid', 'partially_paid']);

        const currentRevenue = currentMonthInvoices?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0;
        setCurrentMonthRevenue(currentRevenue);

        const { data: lastMonthInvoices } = await supabase
          .from('invoices')
          .select('total_amount')
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('issue_date', lastMonthStart)
          .lte('issue_date', lastMonthEnd)
          .in('status', ['sent', 'paid', 'partially_paid']);

        const lastRevenue = lastMonthInvoices?.reduce((sum, inv) => sum + (inv.total_amount || 0), 0) || 0;
        setLastMonthRevenue(lastRevenue);

        // Calcul de la croissance
        let growth = 0;
        if (lastRevenue > 0) {
          // Cas normal : on calcule le pourcentage de croissance
          growth = ((currentRevenue - lastRevenue) / lastRevenue) * 100;
        } else if (currentRevenue > 0) {
          // Si pas de revenus le mois dernier mais des revenus ce mois-ci : 100% de croissance
          growth = 100;
        }
        // Sinon les deux sont à 0, donc growth reste à 0
        setRevenueGrowth(growth);

        const { count: salesCount } = await supabase
          .from('invoices')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .gte('issue_date', currentMonthStart)
          .in('status', ['sent', 'paid', 'partially_paid']);

        if (salesCount !== null) {
          setMonthlySalesCount(salesCount);
        }

        const { count: projectsCount } = await supabase
          .from('projects')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .in('status', ['en_cours', 'planifie']);

        if (projectsCount !== null) {
          setActiveProjectsCount(projectsCount);
        }

        const { data: unpaidInvoices } = await supabase
          .from('invoices')
          .select('total_amount, amount_paid')
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .in('status', ['sent', 'validated', 'partially_paid']);

        const unpaidCount = unpaidInvoices?.filter(inv => {
          const paid = inv.amount_paid || 0;
          const total = inv.total_amount || 0;
          return paid < total;
        }).length || 0;

        setUnpaidInvoicesCount(unpaidCount);

        const { count: quotesCount } = await supabase
          .from('quotes')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .eq('status', 'sent');

        if (quotesCount !== null) {
          setPendingQuotesCount(quotesCount);
        }

        const { data: allInvoices } = await supabase
          .from('invoices')
          .select('id, total_amount, status')
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .in('status', ['sent', 'partially_paid', 'paid']);

        let partialCount = 0;

        if (allInvoices && allInvoices.length > 0) {
          const invoiceIds = allInvoices.map(inv => inv.id);

          const { data: allPayments } = await supabase
            .from('payments')
            .select('invoice_id, amount')
            .in('invoice_id', invoiceIds);

          const paymentsByInvoice = (allPayments || []).reduce((acc, payment) => {
            if (!acc[payment.invoice_id]) {
              acc[payment.invoice_id] = 0;
            }
            acc[payment.invoice_id] += Number(payment.amount || 0);
            return acc;
          }, {} as Record<string, number>);

          for (const invoice of allInvoices) {
            const totalPaid = paymentsByInvoice[invoice.id] || 0;
            const totalAmount = Number(invoice.total_amount || 0);

            if (totalPaid > 0 && totalPaid < totalAmount) {
              partialCount++;
            }
          }
        }

        setPartialInvoicesCount(partialCount);

        const { count: ordersCount } = await supabase
          .from('orders')
          .select('*', { count: 'exact', head: true })
          .eq('company_id', profileData.company_id)
          .in('status', ['pending', 'confirmed', 'processing']);

        if (ordersCount !== null) {
          setActiveOrdersCount(ordersCount);
        }
      }
    };

    fetchDashboardData();
  }, [user]);

  useEffect(() => {
    const checkUnreadVIPMessages = async () => {
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: hasNimbaPack } = await supabase
        .from('company_network_packs')
        .select('id, network_packs!inner(slug)')
        .eq('company_id', profile.company_id)
        .eq('network_packs.slug', 'nimba-verified')
        .eq('status', 'active')
        .maybeSingle();

      if (!hasNimbaPack) {
        setHasUnreadVIPMessages(false);
        return;
      }

      const { data: unreadMessages } = await supabase
        .from('vip_ticket_messages')
        .select(`
          id,
          vip_support_tickets!inner(company_id)
        `)
        .eq('vip_support_tickets.company_id', profile.company_id)
        .eq('is_admin_message', true)
        .limit(1);

      setHasUnreadVIPMessages(unreadMessages && unreadMessages.length > 0);
    };

    checkUnreadVIPMessages();

    const messagesChannel = supabase
      .channel('vip-messages-updates')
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
  }, [user]);

  const menuItems: MenuItem[] = [
    {
      id: 'dashboard',
      label: 'Tableau de bord',
      icon: LayoutDashboard
    },
    {
      id: 'mes-taches',
      label: 'Notes & Actions',
      icon: CheckCircle
    },
    {
      id: 'section-gestion',
      label: 'Gestion opérationnelle',
      isSection: true
    },
    {
      id: 'vente',
      label: 'Vente',
      icon: ShoppingCart,
      subItems: [
        {
          id: 'tiers',
          label: 'Tiers',
          subItems: ['Client', 'Prospect', 'Fournisseur']
        },
        {
          id: 'devis',
          label: 'Devis',
          subItems: ['Mes Devis', 'Statistiques']
        },
        {
          id: 'commandes',
          label: 'Commandes',
          subItems: ['Commande Client', 'Commande Fournisseur']
        }
      ]
    },
    ...(hasPOS() ? [{
      id: 'pos',
      label: 'Point de Vente (POS)',
      icon: ShoppingCart,
      subItems: []
    }] : []),
    ...((hasServices() || hasProducts()) ? [{
      id: 'produits-services',
      label: 'Produits & Services',
      icon: Package,
      subItems: [
        ...(hasServices() ? [{
          id: 'services',
          label: 'Services',
          subItems: ['Liste des services', 'Statistiques', 'Catégorie des services']
        }] : []),
        ...(hasProducts() ? [{
          id: 'produits',
          label: 'Produits',
          subItems: ['Liste des produits', 'Catégorie des produits', 'Statistiques des Produits']
        }] : []),
        ...(hasProducts() ? [{
          id: 'stock',
          label: 'Gestion de Stock',
          subItems: ['Liste des entrepôts', 'Mouvements', 'Réapprovisionnement', 'Statistiques de la gestion de stock']
        }] : []),
        ...(hasProducts() ? [{
          id: 'expedition',
          label: 'Expedition',
          subItems: ['Liste des expeditions', 'Statistiques d\'Expedition']
        }] : [])
      ]
    }] : []),
    {
      id: 'projets',
      label: 'Gestion de Projet',
      icon: FolderKanban,
      subItems: [
        {
          id: 'projets-list',
          label: 'Projets',
          subItems: ['Liste des projets']
        },
        {
          id: 'todo',
          label: 'TO DO LIST',
          subItems: []
        },
        {
          id: 'calendrier',
          label: 'Calendrier',
          subItems: []
        },
        {
          id: 'rapport',
          label: 'Rapport',
          subItems: []
        }
      ]
    },
    {
      id: 'crm',
      label: 'CRM',
      icon: Users,
      subItems: [
        {
          id: 'contacts',
          label: 'Gestion des Contacts',
          subItems: []
        },
        {
          id: 'interactions',
          label: 'Gestion des Interactions',
          subItems: []
        },
        {
          id: 'crm-opportunites',
          label: 'Gestion des Opportunités',
          subItems: []
        },
        {
          id: 'taches',
          label: 'Gestion des Tâches',
          subItems: []
        },
        {
          id: 'documents',
          label: 'Gestion des Documents',
          subItems: []
        },
        {
          id: 'rapports',
          label: 'Rapports et Analyses',
          subItems: []
        },
        {
          id: 'integrations',
          label: 'Intégrations',
          subItems: []
        },
        {
          id: 'whatsapp',
          label: 'WhatsApp',
          subItems: []
        },
        {
          id: 'calendrier-crm',
          label: 'Calendrier',
          subItems: []
        }
      ]
    },
    {
      id: 'communication',
      label: 'Communication',
      icon: Mail,
      subItems: [
        'SMS Marketing',
        'Emailing',
        'Note Pro'
      ]
    },
    {
      id: 'section-finance',
      label: 'Finance & Administration',
      isSection: true
    },
    {
      id: 'finance',
      label: 'Finance / Facturation',
      icon: DollarSign,
      subItems: [
        {
          id: 'factures',
          label: 'Factures',
          subItems: ['Factures Clients']
        },
        {
          id: 'factures-fournisseurs',
          label: 'Factures fournisseurs',
          subItems: ['Liste des factures']
        },
        {
          id: 'reglements',
          label: 'Règlements',
          subItems: ['Règlements client', 'Statistiques Règlements']
        },
        {
          id: 'comptabilite',
          label: 'Comptabilité',
          subItems: ['Tableau de bord Compta', 'Plan comptable', 'Écritures comptables', 'Grand livre', 'Balance', 'Banque Locale', 'Caisse Interne', 'Virement Interne', 'Paiement par virement', 'Bordereaux de remise', 'Dépenses / jour', 'Charges fiscales', 'États financiers', 'Analytique avancée', 'Aide à la décision', 'Automatisation intelligente', 'TVA', 'Paiement divers']
        },
        {
          id: 'statistique',
          label: 'Statistique',
          subItems: []
        }
      ]
    },
    {
      id: 'juridique',
      label: 'Juridique',
      icon: Scale,
      subItems: [
        {
          id: 'contrats',
          label: 'Gestion des contrats',
          subItems: ['Contrats en cours', 'Frais juridique', 'Cabinet', 'Consultant']
        },
        {
          id: 'litiges',
          label: 'Litiges',
          subItems: ['En cours', 'Frais de litige']
        }
      ]
    },
    {
      id: 'ressources',
      label: 'Ressources',
      icon: FileText
    },
    {
      id: 'rh',
      label: 'Ressources Humaines',
      icon: UserCog,
      subItems: [
        {
          id: 'salaries',
          label: 'Salariés',
          subItems: []
        },
        {
          id: 'competences',
          label: 'Gestion des compétences',
          subItems: []
        },
        {
          id: 'departements',
          label: 'Gestion des départements',
          subItems: []
        },
        {
          id: 'temps',
          label: 'Gestion de temps',
          subItems: []
        },
        {
          id: 'conges',
          label: 'Demande de congés',
          subItems: []
        },
        {
          id: 'notes-frais',
          label: 'Note de Frais',
          subItems: []
        },
        {
          id: 'recruitment',
          label: 'Recruitment',
          subItems: []
        },
        {
          id: 'paie',
          label: 'Paie',
          subItems: []
        },
        {
          id: 'dossiers-contrats',
          label: 'Dossiers & Contrats',
          subItems: []
        },
        {
          id: 'affectations',
          label: 'Affectations',
          subItems: []
        },
        {
          id: 'documents-admin',
          label: 'Documents Administratifs',
          subItems: []
        }
      ]
    },
    {
      id: 'section-partenariats',
      label: 'Partenariats & Réseau',
      isSection: true
    },
    {
      id: 'partenariats',
      label: 'Gestion des partenariats',
      icon: Handshake,
      subItems: []
    },
    {
      id: 'network',
      label: 'Mon Réseau',
      icon: Network,
      subItems: [
        {
          id: 'entreprises-membres',
          label: 'Entreprises membres',
          subItems: []
        },
        {
          id: 'annuaire-premium',
          label: 'Annuaire Premium',
          subItems: []
        },
        {
          id: 'mise-en-relation',
          label: 'Système de mise en relation',
          subItems: []
        },
        {
          id: 'messagerie',
          label: 'Messagerie',
          subItems: []
        },
        {
          id: 'opportunites',
          label: 'Opportunités d\'affaires',
          subItems: []
        },
        {
          id: 'analytics',
          label: 'Business Intelligence',
          subItems: []
        },
        {
          id: 'evenements-prives',
          label: 'Événements Privés',
          subItems: []
        },
        {
          id: 'support-vip',
          label: 'Support VIP',
          subItems: []
        },
        {
          id: 'abonnements',
          label: 'Pack Network',
          subItems: []
        }
      ]
    },
    {
      id: 'section-collaboration',
      label: 'Collaboration & Système',
      isSection: true
    },
    {
      id: 'workspace',
      label: 'Lengo 360 Workspace',
      icon: Briefcase,
      subItems: []
    },
    {
      id: 'utilisateurs',
      label: 'Utilisateurs',
      icon: UserCog,
      subItems: []
    },
    {
      id: 'parametres',
      label: 'Paramètres',
      icon: Settings,
      subItems: [
        'Paramètres généraux',
        'Notifications (Pusher)',
        'Relances de factures',
        'Tokens AI',
        'Import de données'
      ]
    },
    {
      id: 'support',
      label: 'Support',
      icon: HeadphonesIcon,
      subItems: []
    }
  ];

  const getModuleNameForMenuItem = (itemId: string): string | null => {
    const moduleMap: { [key: string]: string } = {
      'dashboard': 'dashboard',
      'Client': 'clients',
      'Prospect': 'prospects',
      'Fournisseur': 'suppliers',
      'devis': 'quotes',
      'Mes Devis': 'quotes',
      'Statistiques': 'quotes',
      'commandes': 'orders',
      'Commande Client': 'orders',
      'Commande Fournisseur': 'suppliers',
      'Factures Clients': 'invoices',
      'factures-fournisseurs': 'suppliers',
      'reglements': 'payments',
      'comptabilite': 'accounting',
      'produits': 'products',
      'services': 'products',
      'stock': 'stock',
      'expeditions': 'shipments',
      'expedition': 'shipments',
      'projets': 'projects',
      'reseau': 'network',
      'network': 'network',
      'crm': 'crm',
      'contacts': 'crm',
      'interactions': 'crm',
      'crm-opportunites': 'crm',
      'emails-crm': 'crm',
      'taches': 'crm',
      'documents': 'crm',
      'rapports': 'crm',
      'integrations': 'crm',
      'whatsapp': 'crm',
      'calendrier-crm': 'crm',
      'rh': 'hr',
      'juridique': 'legal',
      'partenariats': 'partnerships',
      'ressources': 'resources',
      'promotion': 'promotion',
      'communication': 'promotion',
      'workspace': 'workplace',
      'utilisateurs': 'users',
      'parametres': 'settings',
      'support': 'settings',
      'pos': 'pos',
      'finance': 'invoices'
    };
    return moduleMap[itemId] || null;
  };

  const filterMenuItemsByPermissions = (items: MenuItem[]): MenuItem[] => {
    if (permissionsLoading) return items;

    return items.filter((item, index) => {
      if (item.isSection) {
        // Admin et super admin voient toutes les sections
        if (isSuperAdmin || isAdmin) {
          return true;
        }
        // Pour les autres, vérifier si la section a au moins un module accessible
        // en vérifiant les items qui suivent jusqu'à la prochaine section
        let nextSectionIndex = items.length;
        for (let i = index + 1; i < items.length; i++) {
          if (items[i].isSection) {
            nextSectionIndex = i;
            break;
          }
        }

        // Vérifier si au moins un item dans cette section est accessible
        for (let i = index + 1; i < nextSectionIndex; i++) {
          const sectionItem = items[i];

          // Support et Mes Tâches toujours accessibles
          if (sectionItem.id === 'support' || sectionItem.id === 'mes-taches') {
            return true;
          }

          // Vérifier si ce menu a des subItems
          if (sectionItem.subItems && sectionItem.subItems.length > 0) {
            // Parcourir les subItems pour voir si au moins un est accessible
            const hasAccessibleSubItem = sectionItem.subItems.some((subItem: any) => {
              if (typeof subItem === 'string') {
                const moduleName = getModuleNameForMenuItem(subItem);
                return moduleName && canAccessModule(moduleName);
              } else {
                // C'est un objet avec potentiellement des subItems imbriqués
                if (subItem.subItems && subItem.subItems.length > 0) {
                  return subItem.subItems.some((subSubItem: string) => {
                    const moduleName = getModuleNameForMenuItem(subSubItem);
                    return moduleName && canAccessModule(moduleName);
                  });
                }
                const moduleName = getModuleNameForMenuItem(subItem.id);
                return moduleName && canAccessModule(moduleName);
              }
            });
            if (hasAccessibleSubItem) {
              return true;
            }
          } else {
            // Pas de subItems, vérifier directement le module
            const moduleName = getModuleNameForMenuItem(sectionItem.id);
            if (moduleName && canAccessModule(moduleName)) {
              return true;
            }
          }
        }

        // Aucun module accessible dans cette section, on la cache
        return false;
      }

      // Super admin et admin ont accès à tous les modules
      if (isSuperAdmin || isAdmin) {
        return true;
      }

      // Module dashboard : toujours accessible (soit dashboard complet, soit dashboard employé)
      if (item.id === 'dashboard') {
        return true;
      }

      // Module Mes Tâches : toujours accessible pour tous les employés
      if (item.id === 'mes-taches') {
        return true;
      }

      // Module support : toujours accessible
      if (item.id === 'support') {
        return true;
      }

      // Module utilisateurs : uniquement pour les administrateurs
      if (item.id === 'utilisateurs') {
        return false;
      }

      // Module RH : accès limité pour les non-admins (uniquement "Mon espace RH")
      if (item.id === 'rh') {
        return true;
      }

      // Vérifier si ce menu a des subItems
      if (item.subItems && item.subItems.length > 0) {
        // Si le menu a des sous-items, vérifier si au moins un est accessible
        return item.subItems.some((subItem: any) => {
          if (typeof subItem === 'string') {
            const moduleName = getModuleNameForMenuItem(subItem);
            return moduleName && canAccessModule(moduleName);
          } else {
            // Vérifier les sous-sous-items
            if (subItem.subItems && subItem.subItems.length > 0) {
              return subItem.subItems.some((subSubItem: string) => {
                const moduleName = getModuleNameForMenuItem(subSubItem);
                return moduleName && canAccessModule(moduleName);
              });
            }
            const moduleName = getModuleNameForMenuItem(subItem.id);
            return moduleName && canAccessModule(moduleName);
          }
        });
      }

      // Sinon vérifier directement le module
      const moduleName = getModuleNameForMenuItem(item.id);
      if (!moduleName) return false;

      return canAccessModule(moduleName);
    }).map(item => {
      if (item.id === 'rh' && item.subItems && item.subItems.length > 0) {
        if (!isAdmin && !isSuperAdmin) {
          return {
            ...item,
            subItems: [
              {
                id: 'mon-espace-rh',
                label: 'Mon espace RH',
                subItems: []
              }
            ]
          };
        }
      }

      if (item.subItems && item.subItems.length > 0) {
        const filteredSubItems = item.subItems.filter(subItem => {
          if (typeof subItem === 'string') {
            if (subItem === 'Paramètres généraux' || subItem === 'Tokens AI' || subItem === 'Import de données') {
              return true;
            }
            const moduleName = getModuleNameForMenuItem(subItem);
            return !moduleName || canAccessModule(moduleName);
          } else {
            if (subItem.id === 'Paramètres généraux' || subItem.id === 'Tokens AI') {
              return true;
            }
            // Si subItem a des subItems imbriqués, vérifier si au moins un est accessible
            if (subItem.subItems && subItem.subItems.length > 0) {
              const hasAccessibleSubSubItem = subItem.subItems.some((subSubItem: string) => {
                const moduleName = getModuleNameForMenuItem(subSubItem);
                return moduleName && canAccessModule(moduleName);
              });
              if (hasAccessibleSubSubItem) {
                return true;
              }
            }
            const moduleName = getModuleNameForMenuItem(subItem.id);
            return !moduleName || canAccessModule(moduleName);
          }
        }).map(subItem => {
          // Filtrer aussi les sous-sous-items
          if (typeof subItem !== 'string' && subItem.subItems && subItem.subItems.length > 0) {
            const filteredSubSubItems = subItem.subItems.filter((subSubItem: string) => {
              const moduleName = getModuleNameForMenuItem(subSubItem);
              return !moduleName || canAccessModule(moduleName);
            });
            return { ...subItem, subItems: filteredSubSubItems };
          }
          return subItem;
        });
        return { ...item, subItems: filteredSubItems };
      }
      return item;
    });
  };

  const filterMenuByBusinessType = (items: MenuItem[]): MenuItem[] => {
    return items.map(item => {
      if (item.id === 'produits-services' && item.subItems) {
        const filteredSubItems = item.subItems.filter(subItem => {
          if (subItem.id === 'services') return hasServices;
          if (subItem.id === 'produits') return hasProducts;
          if (subItem.id === 'stock') return hasProducts;
          if (subItem.id === 'expedition') return hasProducts;
          return true;
        });

        if (filteredSubItems.length === 0) {
          return { ...item, subItems: [] };
        }

        return { ...item, subItems: filteredSubItems };
      }
      return item;
    }).filter(item => {
      if (item.id === 'produits-services') {
        return item.subItems && item.subItems.length > 0;
      }
      return true;
    });
  };

  const menuWithBusinessType = filterMenuByBusinessType(menuItems);
  const filteredMenuItems = filterMenuItemsByPermissions(menuWithBusinessType);

  const toggleMenu = (menuId: string) => {
    setExpandedMenus(prev =>
      prev.includes(menuId)
        ? prev.filter(id => id !== menuId)
        : [...prev, menuId]
    );
  };

  const toggleSubMenu = (subMenuId: string) => {
    setExpandedSubMenus(prev =>
      prev.includes(subMenuId)
        ? prev.filter(id => id !== subMenuId)
        : [...prev, subMenuId]
    );
  };

  const handleSignOut = async () => {
    await signOut();
    window.location.replace('/login');
  };

  const openActivityModal = async (type: 'unpaid' | 'pending_quotes' | 'partial' | 'orders') => {
    setActivityModalType(type);
    setShowActivityModal(true);
    setLoadingModalData(true);
    setModalData([]);

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      let data = null;

      if (type === 'unpaid') {
        const { data: invoices } = await supabase
          .from('invoices')
          .select(`
            id,
            invoice_number,
            issue_date,
            due_date,
            total_amount,
            amount_due,
            currency,
            customers (
              name,
              company_name,
              type
            )
          `)
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .in('status', ['sent', 'validated', 'partially_paid'])
          .order('due_date', { ascending: true })
          .limit(5);

        if (invoices && invoices.length > 0) {
          const invoiceIds = invoices.map(inv => inv.id);

          const { data: allPayments } = await supabase
            .from('payments')
            .select('invoice_id, amount')
            .in('invoice_id', invoiceIds);

          const paymentsByInvoice = (allPayments || []).reduce((acc, payment) => {
            if (!acc[payment.invoice_id]) {
              acc[payment.invoice_id] = 0;
            }
            acc[payment.invoice_id] += Number(payment.amount || 0);
            return acc;
          }, {} as Record<string, number>);

          // Filtrer les factures réellement impayées (montant payé < montant total) et limiter à 5
          data = invoices
            .filter(inv => {
              const paid = paymentsByInvoice[inv.id] || 0;
              const total = Number(inv.total_amount || 0);
              return paid < total;
            })
            .slice(0, 5);
        } else {
          data = [];
        }
      } else if (type === 'pending_quotes') {
        const { data: quotes } = await supabase
          .from('quotes')
          .select(`
            id,
            quote_number,
            issue_date,
            valid_until,
            total_amount,
            currency,
            customers (
              name,
              company_name,
              type
            )
          `)
          .eq('company_id', profileData.company_id)
          .eq('status', 'sent')
          .order('issue_date', { ascending: false })
          .limit(5);

        data = quotes;
      } else if (type === 'partial') {
        const { data: invoices } = await supabase
          .from('invoices')
          .select(`
            id,
            invoice_number,
            issue_date,
            due_date,
            total_amount,
            currency,
            customers (
              name,
              company_name,
              type
            )
          `)
          .eq('company_id', profileData.company_id)
          .not('invoice_number', 'like', 'INV-SUB-%')
          .in('status', ['sent', 'partially_paid', 'paid'])
          .order('due_date', { ascending: true });

        if (invoices && invoices.length > 0) {
          const invoiceIds = invoices.map(inv => inv.id);

          const { data: allPayments } = await supabase
            .from('payments')
            .select('invoice_id, amount')
            .in('invoice_id', invoiceIds);

          const paymentsByInvoice = (allPayments || []).reduce((acc, payment) => {
            if (!acc[payment.invoice_id]) {
              acc[payment.invoice_id] = 0;
            }
            acc[payment.invoice_id] += Number(payment.amount || 0);
            return acc;
          }, {} as Record<string, number>);

          // Filtrer les factures partiellement payées et ajouter les montants
          const partialInvoices = invoices
            .filter(inv => {
              const paid = paymentsByInvoice[inv.id] || 0;
              const total = Number(inv.total_amount || 0);
              return paid > 0 && paid < total;
            })
            .map(inv => ({
              ...inv,
              amount_paid: paymentsByInvoice[inv.id] || 0,
              amount_remaining: Number(inv.total_amount || 0) - (paymentsByInvoice[inv.id] || 0)
            }));

          // Limiter aux 4 dernières factures
          data = partialInvoices.slice(0, 4);
        } else {
          data = [];
        }
      } else if (type === 'orders') {
        const { data: orders, error: ordersError } = await supabase
          .from('orders')
          .select(`
            id,
            order_number,
            order_date,
            total_amount,
            status,
            currency,
            customers!orders_customer_id_fkey (
              name,
              company_name,
              type
            )
          `)
          .eq('company_id', profileData.company_id)
          .in('status', ['pending', 'confirmed', 'processing'])
          .order('order_date', { ascending: false })
          .limit(5);

        if (ordersError) {
        }
        data = orders;
      }

      setModalData(data || []);
    } catch (error) {
    } finally {
      setLoadingModalData(false);
    }
  };

  const closeActivityModal = () => {
    setShowActivityModal(false);
    setActivityModalType(null);
    setModalData([]);
  };

  const getModalTitle = () => {
    switch (activityModalType) {
      case 'unpaid':
        return '5 dernières factures impayées';
      case 'pending_quotes':
        return '5 derniers devis en attente';
      case 'partial':
        return '4 dernières factures partiellement payées';
      case 'orders':
        return '5 dernières commandes en cours';
      default:
        return '';
    }
  };

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 18) {
      return 'Bonjour';
    } else {
      return 'Bonsoir';
    }
  };

  const getWelcomeMessage = () => {
    if (companyName) {
      return (
        <>
          {getGreeting()} <span className="font-bold">{companyName}</span>, Bienvenue sur votre plateforme de gestion d'entreprise
        </>
      );
    }
    return "Bienvenue sur votre plateforme de gestion d'entreprise";
  };

  const getModalEmptyMessage = () => {
    switch (activityModalType) {
      case 'unpaid':
        return 'Aucune facture impayée';
      case 'pending_quotes':
        return 'Aucun devis en attente';
      case 'partial':
        return 'Aucune facture partiellement payée';
      case 'orders':
        return 'Aucune commande en cours';
      default:
        return '';
    }
  };

  // Afficher un indicateur de chargement pendant l'initialisation
  if (permissionsLoading || modulesLoading) {
    return (
      <div className="flex items-center justify-center h-screen bg-gray-50">
        <div className="text-center">
          <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
          <p className="text-gray-600 font-medium">Chargement de votre espace...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col h-screen bg-gray-50 overflow-hidden">
      {/* Flash Info - Topbar fixe en haut */}
      <FlashInfo />

      {/* Notification de changement de permissions */}
      {permissionsUpdated && (
        <div className="fixed top-20 right-6 z-[9999] animate-slide-in-right">
          <div className="bg-gradient-to-r from-blue-500 to-blue-600 text-white px-6 py-4 rounded-lg shadow-2xl flex items-center gap-3 max-w-md border border-blue-400">
            <div className="flex-shrink-0">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center">
                <AlertCircle className="w-6 h-6" />
              </div>
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-sm mb-1">Permissions mises à jour</h4>
              <p className="text-xs text-blue-50">
                Vos accès ont été modifiés. Les changements sont appliqués automatiquement.
              </p>
            </div>
            <button
              onClick={() => window.location.reload()}
              className="flex-shrink-0 px-3 py-1.5 bg-white/20 hover:bg-white/30 rounded text-xs font-medium transition-colors"
            >
              Actualiser
            </button>
          </div>
        </div>
      )}

      <SessionManager
        onInactive={handleInactiveSession}
        onDuplicateSession={handleDuplicateSession}
      />

      {showReconnectModal && (
        <ReconnectModal
          userEmail={userEmail}
          onSuccess={handleReconnectSuccess}
          onCancel={handleReconnectCancel}
        />
      )}

      {showDuplicateSessionModal && (
        <DuplicateSessionModal
          browserInfo={duplicateBrowserInfo}
          onDisconnect={handleDuplicateSessionDisconnect}
          onRetry={handleRetryDuplicateSession}
        />
      )}

      {showChangePasswordModal && (
        <ChangePasswordModal
          onClose={() => setShowChangePasswordModal(false)}
          onSuccess={() => {
            setShowChangePasswordModal(false);
            setMustChangePassword(false);
            window.location.reload();
          }}
          isRequired={mustChangePassword}
        />
      )}

      <TrialExpiredModal isOpen={subscription.isTrialExpired} />
      <TrialExpiredBanner />
      <TrialCountdownBanner />

      <div className="flex flex-1 overflow-hidden">
        {/* Mobile Overlay */}
        {sidebarOpen && (
          <div
            className="fixed inset-0 bg-black bg-opacity-50 z-40 lg:hidden"
            onClick={() => setSidebarOpen(false)}
          />
        )}

      <aside
        className={`${
          sidebarOpen ? 'w-72' : 'w-20'
        } ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
        } fixed lg:static inset-y-0 left-0 z-50 border-r border-gray-200 transition-all duration-300 flex flex-col`}
        style={{ backgroundColor: sidebarBgColor }}
      >
        <div className="h-16 flex items-center justify-between px-6 border-b border-gray-200">
          <div className={`flex items-center gap-3 ${!sidebarOpen ? 'lg:justify-center lg:w-full' : ''}`}>
            {!logoLoaded ? (
              // Skeleton pendant le chargement
              <div className="flex items-center gap-3">
                <div className={`${sidebarOpen ? 'w-10 h-10' : 'w-8 h-8'} bg-gray-200 rounded-xl animate-pulse`}></div>
                {sidebarOpen && (
                  <div className="h-6 w-24 bg-gray-200 rounded animate-pulse"></div>
                )}
              </div>
            ) : platformLogo ? (
              <img
                src={platformLogo}
                alt="Logo"
                className={`${sidebarOpen ? 'h-10' : 'h-8'} object-contain transition-all duration-300`}
              />
            ) : (
              <>
                <div
                  className="w-10 h-10 rounded-xl flex items-center justify-center"
                  style={{
                    background: `linear-gradient(to bottom right, ${sidebarColor}, ${sidebarColor}CC)`
                  }}
                >
                  <span className="text-white font-black text-lg">L</span>
                </div>
                {sidebarOpen && (
                  <div>
                    <h1 className="text-lg font-black" style={{ color: textColor }}>Lengo 360</h1>
                  </div>
                )}
              </>
            )}
          </div>
        </div>

        <nav className={`flex-1 overflow-y-auto py-6 ${sidebarOpen ? 'px-4' : 'px-2'}`}>
          {filteredMenuItems.map((item) => (
            <div key={item.id} className={item.isSection ? "mt-6 mb-2" : "mb-2"}>
              {item.isSection ? (
                sidebarOpen && (
                  <div className="px-4 py-2.5 mx-2 rounded-lg bg-gradient-to-r from-blue-50 to-indigo-50 border border-blue-100">
                    <h3 className="text-xs font-bold text-blue-700 uppercase tracking-wider">{item.label}</h3>
                  </div>
                )
              ) : (
                <button
                  onClick={() => {
                    if (item.subItems && item.subItems.length > 0) {
                      toggleMenu(item.id);
                    } else {
                      navigateToNewPage(item.id);
                    }
                  }}
                  title={!sidebarOpen ? item.label : ''}
                  className={`w-full flex items-center ${sidebarOpen ? 'justify-between px-4' : 'justify-center px-2'} py-2.5 rounded-lg transition-all`}
                  style={
                    selectedItem === item.id && (!item.subItems || item.subItems.length === 0)
                      ? { backgroundColor: sidebarColor, color: '#FFFFFF' }
                      : item.subItems && item.subItems.length > 0 && (
                        (Array.isArray(item.subItems) && item.subItems.some(sub => {
                          if (typeof sub === 'string') return selectedItem === sub;
                          return selectedItem === sub.label || (sub.subItems && sub.subItems.some(subSub => selectedItem === subSub));
                        }))
                      ) ? {
                          backgroundColor: textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                          color: sidebarColor
                        } : { color: textColor }
                  }
                  onMouseEnter={(e) => {
                    if (selectedItem !== item.id) {
                      e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
                    }
                  }}
                  onMouseLeave={(e) => {
                    if (selectedItem !== item.id) {
                      e.currentTarget.style.backgroundColor = 'transparent';
                    }
                  }}
                >
                  <div className={`flex items-center ${sidebarOpen ? 'gap-3' : ''}`}>
                    {item.icon && <item.icon size={20} />}
                    {sidebarOpen && <span className="font-semibold text-sm">{item.label}</span>}
                  </div>
                  {sidebarOpen && item.subItems && item.subItems.length > 0 && (
                    expandedMenus.includes(item.id) ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )
                  )}
                </button>
              )}

              {sidebarOpen && !item.isSection && item.subItems && expandedMenus.includes(item.id) && (
                <div className="ml-4 mt-2 space-y-1">
                  {item.subItems.map((subItem, subIdx) => {
                    if (typeof subItem === 'string') {
                      return (
                        <button
                          key={subIdx}
                          onClick={() => navigateToNewPage(subItem)}
                          className={`w-full text-left px-4 py-2 rounded-lg text-sm transition-all ${
                            selectedItem === subItem
                              ? 'font-semibold'
                              : ''
                          }`}
                          style={selectedItem === subItem ? {
                            backgroundColor: `${sidebarColor}1A`,
                            color: sidebarColor
                          } : { color: textColor }}
                          onMouseEnter={(e) => {
                            if (selectedItem !== subItem) {
                              e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (selectedItem !== subItem) {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }
                          }}
                        >
                          {subItem}
                        </button>
                      );
                    }
                    return (
                      <div key={subItem.id}>
                        <button
                          onClick={() => {
                            if (subItem.subItems && subItem.subItems.length > 0) {
                              toggleSubMenu(subItem.id);
                            } else {
                              navigateToNewPage(subItem.label);
                            }
                          }}
                          className={`w-full flex items-center justify-between px-4 py-2 rounded-lg text-sm transition-all ${
                            selectedItem === subItem.label || (subItem.subItems && subItem.subItems.some(subSubItem => selectedItem === subSubItem))
                              ? 'font-semibold'
                              : ''
                          }`}
                          style={
                            selectedItem === subItem.label || (subItem.subItems && subItem.subItems.some(subSubItem => selectedItem === subSubItem))
                              ? {
                                backgroundColor: `${sidebarColor}1A`,
                                color: sidebarColor
                              }
                              : { color: textColor }
                          }
                          onMouseEnter={(e) => {
                            if (selectedItem !== subItem.label) {
                              e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)';
                            }
                          }}
                          onMouseLeave={(e) => {
                            if (selectedItem !== subItem.label) {
                              e.currentTarget.style.backgroundColor = 'transparent';
                            }
                          }}
                        >
                          <div className="flex flex-col">
                            <div className="flex items-center gap-2">
                              <span>{subItem.label}</span>
                              {subItem.label === 'Support VIP' && (
                                <span className="relative flex h-2 w-2">
                                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${hasUnreadVIPMessages ? 'bg-red-400' : 'bg-green-400'} opacity-75`}></span>
                                  <span className={`relative inline-flex rounded-full h-2 w-2 ${hasUnreadVIPMessages ? 'bg-red-500' : 'bg-green-500'}`}></span>
                                </span>
                              )}
                            </div>
                            {subItem.description && (
                              <span className="text-xs text-gray-500 font-normal">{subItem.description}</span>
                            )}
                          </div>
                          {subItem.subItems && subItem.subItems.length > 0 && (
                            expandedSubMenus.includes(subItem.id) ? (
                              <ChevronDown size={14} />
                            ) : (
                              <ChevronRight size={14} />
                            )
                          )}
                        </button>
                        {subItem.subItems && subItem.subItems.length > 0 && expandedSubMenus.includes(subItem.id) && (
                          <div className="ml-4 mt-1 space-y-1">
                            {subItem.subItems.map((subSubItem, idx) => {
                              const itemId = subSubItem;
                              return (
                                <button
                                  key={idx}
                                  onClick={() => navigateToNewPage(itemId)}
                                  className={`w-full text-left px-4 py-1.5 rounded-lg text-xs transition-all ${
                                    selectedItem === itemId
                                      ? 'font-medium'
                                      : ''
                                  }`}
                                  style={selectedItem === itemId ? {
                                    backgroundColor: `${sidebarColor}0D`,
                                    color: sidebarColor
                                  } : { color: textColor, opacity: 0.7 }}
                                  onMouseEnter={(e) => {
                                    if (selectedItem !== itemId) {
                                      e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.03)';
                                      e.currentTarget.style.opacity = '1';
                                    }
                                  }}
                                  onMouseLeave={(e) => {
                                    if (selectedItem !== itemId) {
                                      e.currentTarget.style.backgroundColor = 'transparent';
                                      e.currentTarget.style.opacity = '0.7';
                                    }
                                  }}
                                >
                                  • {subSubItem}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ))}
        </nav>

        <div className={`border-t border-gray-200 ${sidebarOpen ? 'p-4' : 'p-2'}`}>
          {sidebarOpen ? (
            <>
              <div className="flex items-center gap-3 mb-3">
                <div className="w-10 h-10 rounded-full flex items-center justify-center" style={{ backgroundColor: sidebarColor }}>
                  <span className="text-white font-bold text-sm">
                    {user?.email?.[0].toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold truncate" style={{ color: textColor }}>
                    {user?.email}
                  </p>
                  <p className="text-xs" style={{ color: textColor, opacity: 0.6 }}>Compte entreprise</p>
                </div>
              </div>
              <div className="space-y-2">
                <a
                  href="/profile"
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
                  style={{
                    backgroundColor: `${sidebarColor}1A`,
                    color: sidebarColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = `${sidebarColor}33`;
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = `${sidebarColor}1A`;
                  }}
                >
                  <Settings size={16} />
                  Mon profil
                </a>
                <button
                  onClick={handleSignOut}
                  className="w-full flex items-center justify-center gap-2 px-4 py-2 rounded-lg transition-colors text-sm font-medium"
                  style={{
                    backgroundColor: textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                    color: textColor
                  }}
                  onMouseEnter={(e) => {
                    e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)';
                  }}
                  onMouseLeave={(e) => {
                    e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
                  }}
                >
                  <LogOut size={16} />
                  Déconnexion
                </button>
              </div>
            </>
          ) : (
            <div className="flex flex-col items-center gap-2">
              <a
                href="/profile"
                title="Mon profil"
                className="w-10 h-10 rounded-lg transition-colors flex items-center justify-center"
                style={{
                  backgroundColor: `${sidebarColor}1A`,
                  color: sidebarColor
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = `${sidebarColor}33`;
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = `${sidebarColor}1A`;
                }}
              >
                <Settings size={20} />
              </a>
              <button
                onClick={handleSignOut}
                title="Déconnexion"
                className="w-10 h-10 rounded-lg transition-colors flex items-center justify-center"
                style={{
                  backgroundColor: textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)',
                  color: textColor
                }}
                onMouseEnter={(e) => {
                  e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.2)' : 'rgba(0,0,0,0.1)';
                }}
                onMouseLeave={(e) => {
                  e.currentTarget.style.backgroundColor = textColor === '#FFFFFF' ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.05)';
                }}
              >
                <LogOut size={20} />
              </button>
            </div>
          )}
        </div>
      </aside>

      <div className="flex-1 flex flex-col overflow-hidden w-full">
        <header className="h-16 bg-white border-b border-gray-200 flex items-center justify-between px-4 lg:px-6">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors lg:hidden"
            >
              <Menu size={24} />
            </button>

            <button
              onClick={() => setSidebarOpen(!sidebarOpen)}
              className="hidden lg:block p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              {sidebarOpen ? <X size={24} /> : <Menu size={24} />}
            </button>

            {companyName && (
              <div className="hidden md:flex items-center px-3 py-1.5 bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg">
                <span className="text-sm font-semibold text-gray-800">{companyName}</span>
              </div>
            )}

            <div className="relative hidden md:block">
              <button
                onClick={() => setShowQuickActions(!showQuickActions)}
                className="flex items-center gap-2 px-4 py-2 bg-primary text-white rounded-lg hover:bg-primary/90 transition-all shadow-sm hover:shadow-md"
              >
                <Sparkles size={18} />
                <span className="text-sm font-semibold">Démarrage rapide</span>
                <ChevronDown size={16} className={`transition-transform ${showQuickActions ? 'rotate-180' : ''}`} />
              </button>

              {showQuickActions && (
                <>
                  <div
                    className="fixed inset-0 z-40"
                    onClick={() => setShowQuickActions(false)}
                  />
                  <div className="absolute top-full mt-2 left-0 bg-white rounded-xl shadow-2xl border border-gray-200 p-3 w-80 z-50 animate-in fade-in slide-in-from-top-2">
                    <div className="space-y-2">
                      <button
                        onClick={() => {
                          navigateToNewPage('Client');
                          setShowQuickActions(false);
                          setTimeout(() => {
                            const addButton = document.querySelector('[title="Ajouter un client"]') as HTMLButtonElement;
                            if (addButton) addButton.click();
                          }, 100);
                        }}
                        className="w-full p-3 border-2 border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left flex items-center gap-3"
                      >
                        <Users className="text-primary" size={20} />
                        <div>
                          <h4 className="font-bold text-dark text-sm">Ajouter un client</h4>
                          <p className="text-xs text-gray-600">Créez un client ou prospect</p>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          navigateToNewPage('Mes Devis');
                          setShowQuickActions(false);
                          setTimeout(() => {
                            const addButton = document.querySelector('[title="Créer un devis"]') as HTMLButtonElement;
                            if (addButton) addButton.click();
                          }, 100);
                        }}
                        className="w-full p-3 border-2 border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left flex items-center gap-3"
                      >
                        <FileText className="text-primary" size={20} />
                        <div>
                          <h4 className="font-bold text-dark text-sm">Créer un devis</h4>
                          <p className="text-xs text-gray-600">Générez un nouveau devis</p>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          navigateToNewPage('Liste des projets');
                          setShowQuickActions(false);
                          setTimeout(() => {
                            const addButton = document.querySelector('[title="Créer un projet"]') as HTMLButtonElement;
                            if (addButton) addButton.click();
                          }, 100);
                        }}
                        className="w-full p-3 border-2 border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left flex items-center gap-3"
                      >
                        <FolderKanban className="text-primary" size={20} />
                        <div>
                          <h4 className="font-bold text-dark text-sm">Nouveau projet</h4>
                          <p className="text-xs text-gray-600">Lancez un nouveau projet</p>
                        </div>
                      </button>

                      <button
                        onClick={() => {
                          navigateToNewPage('Yiri AI');
                          setShowQuickActions(false);
                        }}
                        className="w-full p-3 border-2 border-gray-200 rounded-lg hover:border-primary hover:bg-primary/5 transition-all text-left flex items-center gap-3"
                      >
                        <Sparkles className="text-primary" size={20} />
                        <div>
                          <h4 className="font-bold text-dark text-sm">Yiri AI</h4>
                          <p className="text-xs text-gray-600">Assistant intelligent IA</p>
                        </div>
                      </button>
                    </div>
                  </div>
                </>
              )}
            </div>
          </div>

          <div className="flex items-center gap-2 lg:gap-3">
            <TrialCountdown />
            <NotificationBell />

            {isDarkModeFeatureEnabled && (
              <button
                onClick={toggleDarkMode}
                className="relative p-2 text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors"
                title={userDarkMode ? "Désactiver le mode sombre" : "Activer le mode sombre"}
              >
                {userDarkMode ? (
                  <Sun size={20} />
                ) : (
                  <Moon size={20} />
                )}
              </button>
            )}

            {ipAddress && (
              <div className="flex items-center gap-1.5 px-2.5 py-1.5 bg-gray-100 rounded-lg text-xs md:text-sm text-gray-600">
                {countryCode && (
                  <img
                    src={`https://flagcdn.com/16x12/${countryCode.toLowerCase()}.png`}
                    srcSet={`https://flagcdn.com/32x24/${countryCode.toLowerCase()}.png 2x,
                             https://flagcdn.com/48x36/${countryCode.toLowerCase()}.png 3x`}
                    width="16"
                    height="12"
                    alt={countryCode}
                    className="rounded-sm flex-shrink-0"
                  />
                )}
                <MapPin size={14} className="hidden sm:inline flex-shrink-0" />
                <span className="font-medium">{ipAddress}</span>
              </div>
            )}
            <div className="hidden sm:block px-3 py-1.5 bg-secondary/10 text-secondary rounded-lg text-xs md:text-sm font-semibold">
              {currentPlan}
            </div>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto p-4 md:p-6 lg:p-8">
          <div className="max-w-7xl mx-auto">
            {(() => {
                                                                                    return null;
            })()}
            {selectedItem === 'mes-taches' ? (
              <PersonalTasksManager />
            ) : selectedItem === 'Client' ? (
              <ClientManager />
            ) : selectedItem === 'Prospect' ? (
              <ProspectManager />
            ) : selectedItem === 'Fournisseur' ? (
              <SupplierManager />
            ) : selectedItem === 'Nouveau devis' ? (
              <QuoteManager />
            ) : selectedItem === 'Mes Devis' ? (
              <QuoteManager />
            ) : selectedItem === 'Statistiques' && expandedSubMenus.includes('services') ? (
              <ServiceStatistics />
            ) : selectedItem === 'Statistiques' && expandedSubMenus.includes('devis') ? (
              <QuoteStatistics />
            ) : selectedItem === 'Commande Client' ? (
              <OrderManager orderType="internal" />
            ) : selectedItem === 'Commande Fournisseur' ? (
              <OrderManager orderType="supplier" />
            ) : selectedItem === 'pos' ? (
              <POSManager />
            ) : selectedItem === 'Factures Clients' ? (
              <InvoiceManager statusFilter="all" />
            ) : selectedItem === 'Liste des factures' ? (
              <SupplierInvoiceManager initialView="list" />
            ) : selectedItem === 'Règlements client' ? (
              <PaymentManager />
            ) : selectedItem === 'Statistiques Règlements' ? (
              <PaymentStatistics />
            ) : selectedItem === 'Tableau de bord Compta' ? (
              <AccountingDashboard />
            ) : selectedItem === 'Plan comptable' ? (
              <ChartOfAccountsManager />
            ) : selectedItem === 'Écritures comptables' ? (
              <JournalEntries />
            ) : selectedItem === 'Grand livre' ? (
              <GeneralLedger />
            ) : selectedItem === 'Balance' ? (
              <TrialBalance />
            ) : selectedItem === 'Banque Locale' ? (
              <LocalBank />
            ) : selectedItem === 'Caisse Interne' ? (
              <CashRegister />
            ) : selectedItem === 'Virement Interne' ? (
              <InternalTransfer />
            ) : selectedItem === 'Paiement par virement' ? (
              <WireTransfer />
            ) : selectedItem === 'Bordereaux de remise' ? (
              <DepositSlips />
            ) : selectedItem === 'Dépenses / jour' ? (
              <DailyExpenses />
            ) : selectedItem === 'Charges fiscales' ? (
              <TaxCharges />
            ) : selectedItem === 'États financiers' ? (
              <FinancialStatements />
            ) : selectedItem === 'Analytique avancée' ? (
              <AdvancedAnalytics />
            ) : selectedItem === 'Aide à la décision' ? (
              <DecisionSupport />
            ) : selectedItem === 'Automatisation intelligente' ? (
              <IntelligentAutomation />
            ) : selectedItem === 'TVA' ? (
              <VATManager />
            ) : selectedItem === 'Paiement divers' ? (
              <MiscPayments />
            ) : selectedItem === 'Liste des produits' ? (
              <ProductManager view="products" />
            ) : selectedItem === 'Liste des services' ? (
              <ProductManager view="services" />
            ) : selectedItem === 'Catégorie des services' ? (
              <CategoryManager type="service" />
            ) : selectedItem === 'Catégorie des produits' ? (
              <CategoryManager type="product" />
            ) : selectedItem === 'Statistiques des Produits' ? (
              <ProductStatistics />
            ) : selectedItem === 'Liste des entrepôts' ? (
              <WarehouseManager />
            ) : selectedItem === 'Mouvements' ? (
              <StockMovements />
            ) : selectedItem === 'Réapprovisionnement' ? (
              <RestockManager />
            ) : selectedItem === 'Statistiques de la gestion de stock' ? (
              <StockStatistics />
            ) : selectedItem === 'Liste des expeditions' ? (
              <ShipmentManager />
            ) : selectedItem === 'Statistiques d\'Expedition' ? (
              <ShipmentStatistics />
            ) : selectedItem === 'Liste des projets' ? (
              <ProjectManager />
            ) : selectedItem === 'TO DO LIST' ? (
              <TodoManager />
            ) : selectedItem === 'Calendrier' ? (
              <ProjectCalendar />
            ) : selectedItem === 'Rapport' ? (
              <ProjectReports />
            ) : selectedItem === 'Entreprises membres' ? (
              <CompanyDirectory />
            ) : selectedItem === 'Annuaire Premium' ? (
              <PremiumDirectory />
            ) : selectedItem === 'Système de mise en relation' ? (
              <ConnectionManager />
            ) : selectedItem === 'Messagerie' ? (
              <MessagingSystem />
            ) : selectedItem === 'Opportunités d\'affaires' ? (
              <BusinessOpportunities />
            ) : selectedItem === 'Business Intelligence' ? (
              <NetworkAnalytics />
            ) : selectedItem === 'Événements Privés' ? (
              <PrivateEvents />
            ) : selectedItem === 'Support VIP' ? (
              <VIPSupport />
            ) : selectedItem === 'Yiri AI' ? (
              <YiriAIAssistant />
            ) : selectedItem === 'Pack Network' ? (
              <SubscriptionManager />
            ) : selectedItem === 'Gestion des Contacts' ? (
              <ContactsManager />
            ) : selectedItem === 'Gestion des Interactions' ? (
              <InteractionsManager />
            ) : selectedItem === 'Gestion des Opportunités' ? (
              <OpportunitiesManager />
            ) : selectedItem === 'Gestion des Tâches' ? (
              <CRMTasksManager />
            ) : selectedItem === 'Gestion des Documents' ? (
              <DocumentsManager />
            ) : selectedItem === 'Calendrier' && expandedMenus.includes('crm') ? (
              <CalendarView />
            ) : selectedItem === 'Tableau de Bord CRM' ? (
              <CRMDashboard />
            ) : selectedItem === 'Rapports et Analyses' ? (
              <ReportsAnalytics />
            ) : selectedItem === 'Intégrations' ? (
              <IntegrationsManager />
            ) : selectedItem === 'WhatsApp' ? (
              <WhatsAppMessaging />
            ) : selectedItem === 'Contrats en cours' ? (
              <ContractsManager initialStatus="active" />
            ) : selectedItem === 'Frais juridique' ? (
              <LegalFeesManager feeCategory="contract" />
            ) : selectedItem === 'Cabinet' ? (
              <LawFirmsManager />
            ) : selectedItem === 'Consultant' ? (
              <ConsultantsManager />
            ) : selectedItem === 'En cours' ? (
              <DisputesManager />
            ) : selectedItem === 'Frais de litige' ? (
              <LegalFeesManager feeCategory="litigation" />
            ) : selectedItem === 'partenariats' ? (
              <PartnershipsManager />
            ) : selectedItem === 'ressources' ? (
              <ResourcesManager />
            ) : selectedItem === 'Mon espace RH' ? (
              <HREmployeeView />
            ) : selectedItem === 'Salariés' ? (
              <HRManager />
            ) : selectedItem === 'Gestion des compétences' ? (
              <SkillsManager />
            ) : selectedItem === 'Gestion des départements' ? (
              <DepartmentManagement />
            ) : selectedItem === 'Gestion de temps' ? (
              <TimeTrackingManager />
            ) : selectedItem === 'Demande de congés' ? (
              <LeaveRequestsManager />
            ) : selectedItem === 'Note de Frais' ? (
              <ExpenseReportsManager />
            ) : selectedItem === 'Recruitment' ? (
              <RecruitmentManager />
            ) : selectedItem === 'Paie' ? (
              <PayrollManager />
            ) : selectedItem === 'Dossiers & Contrats' ? (
              <EmployeeDocumentsManager />
            ) : selectedItem === 'Affectations' ? (
              <AssignmentsManager />
            ) : selectedItem === 'Documents Administratifs' ? (
              <HRDocumentsManager />
            ) : selectedItem === 'SMS Marketing' ? (
              <SMSManager />
            ) : selectedItem === 'Emailing' ? (
              <EmailingManager />
            ) : selectedItem === 'Note Pro' ? (
              <NotePro />
            ) : selectedItem === 'Paramètres généraux' ? (
              <GeneralSettings />
            ) : selectedItem === 'Notifications (Pusher)' ? (
              <PusherSettings />
            ) : selectedItem === 'Relances de factures' ? (
              <InvoiceReminderSettings />
            ) : selectedItem === 'Tokens AI' ? (
              <AITokensManager onBack={() => navigateToNewPage('dashboard')} />
            ) : selectedItem === 'support' ? (
              <SupportManager />
            ) : selectedItem === 'utilisateurs' ? (
              <UsersAndRolesManager />
            ) : selectedItem === 'Statistique' ? (
              <StatisticsDashboard />
            ) : selectedItem === 'Import de données' ? (
              <DataImportManager />
            ) : selectedItem === 'workspace' ? (
              <div className="fixed inset-0 bg-white z-50 overflow-auto">
                <div
                  onClick={() => navigateToNewPage('dashboard')}
                  className="fixed top-4 right-4 p-2 hover:bg-gray-100 rounded-lg cursor-pointer z-50 bg-white shadow-lg"
                  title="Fermer le Workspace"
                >
                  <X size={24} />
                </div>
                <div className="h-full pt-4">
                  <Workspace />
                </div>
              </div>
            ) : (
              <>
                {!canAccessModule('dashboard') ? (
                  <EmployeeDashboard />
                ) : (
                  <>
                    <div className="mb-8">
                      <h1 className="text-3xl font-black text-dark mb-2">
                        Tableau de bord
                      </h1>
                      <p className="text-gray-600">
                        {getWelcomeMessage()}
                      </p>
                    </div>

            <div className="grid md:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
              <div className="bg-white rounded-2xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-xl flex items-center justify-center">
                    <ShoppingCart className="text-blue-600" size={24} />
                  </div>
                  <span className="text-2xl font-bold text-dark">{formatLargeNumber(monthlySalesCount)}</span>
                </div>
                <h3 className="text-sm font-semibold text-gray-600">Ventes du mois</h3>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-green-100 rounded-xl flex items-center justify-center">
                    <DollarSign className="text-green-600" size={24} />
                  </div>
                  {currencyLoading || !currency ? (
                    <div className="h-8 w-32 bg-gray-200 animate-pulse rounded"></div>
                  ) : (
                    <span className="text-2xl font-bold text-dark">{formatLargeCurrency(currentMonthRevenue, currency)}</span>
                  )}
                </div>
                <h3 className="text-sm font-semibold text-gray-600">Chiffre d'affaires</h3>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-orange-100 rounded-xl flex items-center justify-center">
                    <Users className="text-orange-600" size={24} />
                  </div>
                  <span className="text-2xl font-bold text-dark">{formatLargeNumber(activeClientsCount)}</span>
                </div>
                <h3 className="text-sm font-semibold text-gray-600">Clients actifs</h3>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-200 hover:shadow-lg transition-shadow">
                <div className="flex items-center justify-between mb-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-xl flex items-center justify-center">
                    <FolderKanban className="text-purple-600" size={24} />
                  </div>
                  <span className="text-2xl font-bold text-dark">{formatLargeNumber(activeProjectsCount)}</span>
                </div>
                <h3 className="text-sm font-semibold text-gray-600">Projets en cours</h3>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6 mb-8">
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                <div className="flex items-center justify-between mb-6">
                  <h2 className="text-lg font-bold text-dark">Évolution du chiffre d'affaires</h2>
                  <select className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-primary/20">
                    <option>Ce mois</option>
                    <option>3 derniers mois</option>
                    <option>6 derniers mois</option>
                    <option>Cette année</option>
                  </select>
                </div>

                <div className="space-y-4">
                  <div className="flex items-center justify-between p-4 bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl">
                    <div>
                      <p className="text-sm text-gray-600 mb-1">Chiffre d'affaires (Ce mois)</p>
                      {currencyLoading || !currency ? (
                        <div className="h-9 w-48 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        <p className="text-3xl font-bold text-dark">
                          {formatLargeCurrency(currentMonthRevenue, currency)}
                        </p>
                      )}
                    </div>
                    <div className={`flex items-center gap-2 ${revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                      {revenueGrowth >= 0 ? <TrendingUp size={24} /> : <TrendingDown size={24} />}
                      <span className="text-xl font-bold">
                        {revenueGrowth >= 0 ? '+' : ''}{revenueGrowth.toFixed(1)}%
                      </span>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Mois dernier</p>
                      {currencyLoading || !currency ? (
                        <div className="h-7 w-28 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        <p className="text-xl font-bold text-dark">
                          {formatLargeCurrency(lastMonthRevenue, currency)}
                        </p>
                      )}
                    </div>
                    <div className="p-4 bg-gray-50 rounded-xl">
                      <p className="text-xs text-gray-500 mb-1">Variation</p>
                      {currencyLoading || !currency ? (
                        <div className="h-7 w-28 bg-gray-200 animate-pulse rounded"></div>
                      ) : (
                        <p className={`text-xl font-bold ${revenueGrowth >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                          {formatLargeCurrency(currentMonthRevenue - lastMonthRevenue, currency)}
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="pt-4 border-t border-gray-100">
                    <div className="flex items-center justify-between text-sm mb-2">
                      <span className="text-gray-600">Progression</span>
                      <span className="font-semibold text-dark">{Math.abs(revenueGrowth).toFixed(1)}%</span>
                    </div>
                    <div className="w-full h-2 bg-gray-200 rounded-full overflow-hidden">
                      <div
                        className={`h-full rounded-full ${revenueGrowth >= 0 ? 'bg-gradient-to-r from-primary to-blue-600' : 'bg-gradient-to-r from-red-500 to-red-600'}`}
                        style={{ width: `${Math.min(Math.abs(revenueGrowth), 100)}%` }}
                      ></div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                <h2 className="text-lg font-bold text-dark mb-6">Activité commerciale</h2>

                <div className="space-y-3">
                  <button
                    onClick={() => openActivityModal('unpaid')}
                    className="w-full flex items-center justify-between p-4 bg-red-50 rounded-xl hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-red-100 rounded-lg flex items-center justify-center">
                        <AlertCircle className="text-red-600" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-dark">Factures impayées</p>
                        <p className="text-xs text-gray-500">À recouvrer</p>
                      </div>
                    </div>
                    <span className="text-2xl font-black text-red-600">{unpaidInvoicesCount}</span>
                  </button>

                  <button
                    onClick={() => openActivityModal('pending_quotes')}
                    className="w-full flex items-center justify-between p-4 bg-orange-50 rounded-xl hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-orange-100 rounded-lg flex items-center justify-center">
                        <Clock className="text-orange-600" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-dark">Devis en attente</p>
                        <p className="text-xs text-gray-500">En cours de validation</p>
                      </div>
                    </div>
                    <span className="text-2xl font-black text-orange-600">{pendingQuotesCount}</span>
                  </button>

                  <button
                    onClick={() => openActivityModal('partial')}
                    className="w-full flex items-center justify-between p-4 bg-yellow-50 rounded-xl hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
                        <DollarSign className="text-yellow-600" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-dark">Factures partiellement payées</p>
                        <p className="text-xs text-gray-500">Acomptes reçus</p>
                      </div>
                    </div>
                    <span className="text-2xl font-black text-yellow-600">{partialInvoicesCount}</span>
                  </button>

                  <button
                    onClick={() => openActivityModal('orders')}
                    className="w-full flex items-center justify-between p-4 bg-blue-50 rounded-xl hover:shadow-md transition-shadow cursor-pointer"
                  >
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                        <Truck className="text-blue-600" size={20} />
                      </div>
                      <div className="text-left">
                        <p className="font-semibold text-dark">Commandes en cours</p>
                        <p className="text-xs text-gray-500">En traitement</p>
                      </div>
                    </div>
                    <span className="text-2xl font-black text-blue-600">{activeOrdersCount}</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid lg:grid-cols-2 gap-6">
              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                <h2 className="text-lg font-bold text-dark mb-6">Les 5 dernières factures</h2>
                <div className="space-y-3">
                  {recentInvoices.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <FileText size={48} className="mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Aucune facture pour le moment</p>
                    </div>
                  ) : (
                    recentInvoices.map((invoice) => (
                      <div key={invoice.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            invoice.status === 'paid' ? 'bg-green-100' :
                            invoice.status === 'sent' ? 'bg-blue-100' :
                            invoice.status === 'pending' ? 'bg-yellow-100' :
                            invoice.status === 'overdue' ? 'bg-red-100' :
                            'bg-gray-100'
                          }`}>
                            <FileText className={
                              invoice.status === 'paid' ? 'text-green-600' :
                              invoice.status === 'sent' ? 'text-blue-600' :
                              invoice.status === 'pending' ? 'text-yellow-600' :
                              invoice.status === 'overdue' ? 'text-red-600' :
                              'text-gray-600'
                            } size={20} />
                          </div>
                          <div>
                            <p className="font-semibold text-dark text-sm">{invoice.invoice_number}</p>
                            <p className="text-xs text-gray-500">
                              {invoice.customers.type === 'company' && invoice.customers.company_name
                                ? invoice.customers.company_name
                                : invoice.customers.name}
                            </p>
                          </div>
                        </div>
                        <div className="text-right">
                          {currencyLoading || !currency ? (
                            <div className="h-5 w-24 bg-gray-200 animate-pulse rounded mb-1"></div>
                          ) : (
                            <p className="font-bold text-dark text-sm">
                              {formatCurrency(invoice.total_amount, currency)}
                            </p>
                          )}
                          <p className="text-xs text-gray-500">
                            {new Date(invoice.issue_date).toLocaleDateString('fr-FR')}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
              </div>

              <div className="bg-white rounded-2xl p-6 border border-gray-200 shadow-sm">
                <h2 className="text-lg font-bold text-dark mb-6">Les 5 derniers tiers créés</h2>
                <div className="space-y-3">
                  {recentCustomers.length === 0 ? (
                    <div className="text-center py-12 text-gray-400">
                      <Users size={48} className="mx-auto mb-3 opacity-30" />
                      <p className="text-sm">Aucun tiers pour le moment</p>
                    </div>
                  ) : (
                    recentCustomers.map((customer) => (
                      <div key={customer.id} className="flex items-center justify-between p-4 bg-gray-50 rounded-xl hover:bg-gray-100 transition-colors">
                        <div className="flex items-center gap-3">
                          <div className={`w-10 h-10 rounded-lg flex items-center justify-center ${
                            customer.status === 'client' ? 'bg-green-100' :
                            customer.status === 'prospect' ? 'bg-blue-100' :
                            'bg-gray-100'
                          }`}>
                            <Users className={
                              customer.status === 'client' ? 'text-green-600' :
                              customer.status === 'prospect' ? 'text-blue-600' :
                              'text-gray-600'
                            } size={20} />
                          </div>
                          <div>
                            <p className="font-semibold text-dark text-sm">
                              {customer.type === 'company' && customer.company_name ? customer.company_name : customer.name}
                            </p>
                            <p className="text-xs text-gray-500">
                              {customer.third_party_nature === 'client' ? 'Client' :
                               customer.third_party_nature === 'supplier' ? 'Fournisseur' :
                               'Client & Fournisseur'}
                            </p>
                          </div>
                        </div>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          customer.status === 'client' ? 'bg-green-100 text-green-800' :
                          customer.status === 'prospect' ? 'bg-blue-100 text-blue-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {customer.status === 'client' ? 'Actif' :
                           customer.status === 'prospect' ? 'Prospect' :
                           'Inactif'}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
                  </>
                )}
              </>
            )}
          </div>
        </main>

        {/* Bouton flottant Yiri AI */}
        <button
          onClick={() => setShowYiriAIChat(true)}
          className="fixed bottom-8 right-8 w-16 h-16 bg-gradient-to-br from-purple-600 to-blue-600 rounded-full shadow-2xl hover:shadow-purple-500/50 hover:scale-110 transition-all flex items-center justify-center group z-[60]"
          title="Yiri AI - Assistant Intelligent"
        >
          <img
            src="/yiri-logo.svg"
            alt="Yiri AI"
            className="w-12 h-12 object-contain group-hover:scale-110 transition-transform"
          />
        </button>

        {/* Fenêtre de chat Yiri AI */}
        {showYiriAIChat && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-end justify-end z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl h-[600px] flex flex-col mr-20 mb-20 animate-slide-up">
              <div className="flex items-center justify-between p-4 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-blue-600 text-white rounded-t-2xl">
                <div className="flex items-center gap-3">
                  <Bot size={24} />
                  <div>
                    <h2 className="text-lg font-bold">Yiri AI</h2>
                    <p className="text-xs text-white/80">Assistant Intelligent</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowYiriAIChat(false)}
                  className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                >
                  <X size={20} />
                </button>
              </div>

              <div className="flex-1 overflow-hidden">
                <YiriAIChat />
              </div>
            </div>
          </div>
        )}

        {showActivityModal && (
          <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
            <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
              <div className="flex items-center justify-between p-6 border-b border-gray-200">
                <h2 className="text-2xl font-bold text-dark">{getModalTitle()}</h2>
                <button
                  onClick={closeActivityModal}
                  className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  <X size={24} className="text-gray-600" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6">
                {loadingModalData ? (
                  <div className="flex items-center justify-center py-12">
                    <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
                  </div>
                ) : modalData.length === 0 ? (
                  <div className="text-center py-12 text-gray-400">
                    <FileText size={64} className="mx-auto mb-4 opacity-30" />
                    <p className="text-lg font-semibold mb-2">{getModalEmptyMessage()}</p>
                  </div>
                ) : activityModalType === 'unpaid' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 italic">
                      Montants exprimés en <span className="font-semibold text-gray-700">{currency}</span>
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° Facture</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Client</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date émission</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Échéance</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant TTC</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant dû</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {modalData.map((item: any) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-semibold text-primary">{item.invoice_number}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {item.customers?.type === 'company' && item.customers?.company_name
                                  ? item.customers.company_name
                                  : item.customers?.name}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.issue_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.due_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                                {parseFloat(item.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-red-600 text-right">
                                {parseFloat(item.amount_due || item.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : activityModalType === 'orders' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 italic">
                      Montants exprimés en <span className="font-semibold text-gray-700">{currency}</span>
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° Commande</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Client</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date commande</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant TTC</th>
                            <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase tracking-wider">Statut</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {modalData.map((item: any) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-semibold text-primary">{item.order_number}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {item.customers?.type === 'company' && item.customers?.company_name
                                  ? item.customers.company_name
                                  : item.customers?.name}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.order_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                                {parseFloat(item.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                              <td className="px-4 py-3 text-center">
                                <span className={`inline-flex px-3 py-1 text-xs font-semibold rounded-full ${
                                  item.status === 'pending' ? 'bg-yellow-100 text-yellow-800' :
                                  item.status === 'confirmed' ? 'bg-green-100 text-green-800' :
                                  item.status === 'processing' ? 'bg-blue-100 text-blue-800' :
                                  'bg-gray-100 text-gray-800'
                                }`}>
                                  {item.status === 'pending' ? 'En attente' :
                                   item.status === 'confirmed' ? 'Confirmée' :
                                   item.status === 'processing' ? 'En traitement' : 'En cours'}
                                </span>
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : activityModalType === 'pending_quotes' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 italic">
                      Montants exprimés en <span className="font-semibold text-gray-700">{currency}</span>
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° Devis</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Client</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date émission</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Valide jusqu'au</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant TTC</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {modalData.map((item: any) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-semibold text-primary">{item.quote_number}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {item.customers?.type === 'company' && item.customers?.company_name
                                  ? item.customers.company_name
                                  : item.customers?.name}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.issue_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.valid_until).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                                {parseFloat(item.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : activityModalType === 'partial' ? (
                  <div className="space-y-4">
                    <p className="text-sm text-gray-500 italic">
                      Montants exprimés en <span className="font-semibold text-gray-700">{currency}</span>
                    </p>
                    <div className="overflow-x-auto">
                      <table className="w-full">
                        <thead className="bg-gray-50 border-b border-gray-200">
                          <tr>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° Facture</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Client</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date émission</th>
                            <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Échéance</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant TTC</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant payé</th>
                            <th className="px-4 py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Reste à payer</th>
                          </tr>
                        </thead>
                        <tbody className="bg-white divide-y divide-gray-200">
                          {modalData.map((item: any) => (
                            <tr key={item.id} className="hover:bg-gray-50 transition-colors">
                              <td className="px-4 py-3 text-sm font-semibold text-primary">{item.invoice_number}</td>
                              <td className="px-4 py-3 text-sm text-gray-900">
                                {item.customers?.type === 'company' && item.customers?.company_name
                                  ? item.customers.company_name
                                  : item.customers?.name}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.issue_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm text-gray-600">
                                {new Date(item.due_date).toLocaleDateString('fr-FR')}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-gray-900 text-right">
                                {parseFloat(item.total_amount).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-green-600 text-right">
                                {parseFloat(item.amount_paid || 0).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                              <td className="px-4 py-3 text-sm font-semibold text-orange-600 text-right">
                                {parseFloat(item.amount_remaining || 0).toLocaleString('fr-FR', { minimumFractionDigits: 0 })}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  </div>
                ) : null}
              </div>

              <div className="border-t border-gray-200 p-6 bg-gray-50">
                <button
                  onClick={closeActivityModal}
                  className="w-full px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold"
                >
                  Fermer
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
    </div>
  );
}
