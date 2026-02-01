import { useEffect, useState } from 'react';
import { AuthProvider, useAuth } from './contexts/AuthContext';
import { NotificationProvider } from './contexts/NotificationContext';
import ProtectedRoute from './components/ProtectedRoute';
import MaintenanceMode from './components/MaintenanceMode';
import CloudflareTurnstile from './components/security/CloudflareTurnstile';
import Widgets from './components/landing/Widgets';
import { useTurnstileVerification } from './hooks/useTurnstileVerification';
import { usePlatformFavicon } from './hooks/usePlatformFavicon';
import { getRedirectUrlForUser } from './utils/redirectionHelper';
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import DashboardApp from './pages/DashboardApp';
import About from './pages/About';
import Blog from './pages/Blog';
import BlogDetail from './pages/BlogDetail';
import Contact from './pages/Contact';
import Services from './pages/Services';
import Tarifs from './pages/Tarifs';
import ForgotPassword from './pages/ForgotPassword';
import ResetPassword from './pages/ResetPassword';
import Profile from './pages/Profile';
import PublicQuote from './pages/PublicQuote';
import PublicInvoice from './pages/PublicInvoice';
import PayInvoice from './pages/PayInvoice';
import Workspace from './pages/Workspace';
import PlatformAdmin from './pages/PlatformAdmin';
import PortalLogin from './pages/PortalLogin';
import PaymentSuccess from './pages/PaymentSuccess';
import PaymentFailure from './pages/PaymentFailure';
import PaymentCallback from './pages/PaymentCallback';
import Payment from './pages/Payment';
import Cart from './pages/Cart';
import MySubscription from './pages/MySubscription';
import MyInvoices from './pages/MyInvoices';
import LegalNotice from './pages/LegalNotice';
import PrivacyPolicy from './pages/PrivacyPolicy';
import VerifyReceipt from './pages/VerifyReceipt';
import PublicCard from './pages/PublicCard';

function Router() {
  const [currentPath, setCurrentPath] = useState(window.location.pathname);
  const { user, loading } = useAuth();
  const [redirectingFromLogin, setRedirectingFromLogin] = useState(false);

  useEffect(() => {
    const handleLocationChange = () => {
      setCurrentPath(window.location.pathname);
    };

    window.addEventListener('popstate', handleLocationChange);
    return () => window.removeEventListener('popstate', handleLocationChange);
  }, []);

  useEffect(() => {
    const hostname = window.location.hostname;
    const isAppDomain = hostname === 'app.lengo360.com';
    const isPortalDomain = hostname === 'portal.lengo360.com';

    if (currentPath === '/' && isAppDomain) {
      window.location.replace('/login');
      return;
    } else if (currentPath === '/' && isPortalDomain) {
      window.location.replace('/portal-login');
      return;
    }
  }, [currentPath]);

  // Gérer la redirection intelligente depuis /login quand l'utilisateur est connecté
  useEffect(() => {
    const handleLoginRedirect = async () => {
      if (currentPath === '/login' && user && !loading) {
        const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
        if (!checking2FA && !redirectingFromLogin) {
          setRedirectingFromLogin(true);
          try {
            const redirectUrl = await getRedirectUrlForUser(user.id);
            window.location.replace(redirectUrl);
          } catch (error) {
            console.error('Erreur lors de la redirection:', error);
            window.location.replace('/dashboard');
          }
        }
      }
    };

    handleLoginRedirect();
  }, [currentPath, user, loading, redirectingFromLogin]);

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <span className="text-white font-bold text-2xl">L</span>
          </div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (currentPath === '/portal/login' || currentPath === '/portal-login') {
    return <PortalLogin />;
  }

  if (currentPath.startsWith('/portal')) {
    return <PlatformAdmin />;
  }

  if (currentPath.startsWith('/dashboard')) {
    if (!user) {
      window.location.replace('/login');
      return null;
    }
    return (
      <ProtectedRoute>
        <DashboardApp />
      </ProtectedRoute>
    );
  }

  if (currentPath === '/profile') {
    if (!user) {
      window.location.replace('/login');
      return null;
    }
    return (
      <ProtectedRoute>
        <Profile />
      </ProtectedRoute>
    );
  }

  if (currentPath === '/workspace') {
    if (!user) {
      window.location.replace('/login');
      return null;
    }
    return (
      <ProtectedRoute>
        <Workspace />
      </ProtectedRoute>
    );
  }

  if (currentPath === '/login') {
    // La redirection est gérée par le useEffect ci-dessus
    return <Login />;
  }

  if (currentPath === '/register') {
    // Don't redirect if user just registered - let Register component handle redirect to payment
    return <Register />;
  }

  if (currentPath === '/forgot-password') {
    return <ForgotPassword />;
  }

  if (currentPath === '/reset-password') {
    return <ResetPassword />;
  }

  if (currentPath === '/about') {
    return <About />;
  }

  if (currentPath === '/blog') {
    return <Blog />;
  }

  if (currentPath.startsWith('/blog/')) {
    return <BlogDetail />;
  }

  if (currentPath === '/contact') {
    return <Contact />;
  }

  if (currentPath === '/services') {
    return <Services />;
  }

  if (currentPath === '/tarifs') {
    return <Tarifs />;
  }

  if (currentPath.startsWith('/quote/')) {
    return <PublicQuote />;
  }

  if (currentPath.startsWith('/pay-invoice/')) {
    return <PayInvoice />;
  }

  if (currentPath.startsWith('/invoice/')) {
    return <PublicInvoice />;
  }

  if (currentPath.startsWith('/verify-receipt/')) {
    return <VerifyReceipt />;
  }

  if (currentPath.startsWith('/card/')) {
    return <PublicCard />;
  }

  if (currentPath === '/payment') {
    return <Payment />;
  }

  if (currentPath === '/panier' || currentPath === '/cart') {
    return <Cart />;
  }

  if (currentPath === '/payment-callback') {
    return <PaymentCallback />;
  }

  if (currentPath === '/payment-success') {
    return <PaymentSuccess />;
  }

  if (currentPath === '/payment-failure') {
    return <PaymentFailure />;
  }

  if (currentPath === '/payment/success') {
    return <PaymentSuccess />;
  }

  if (currentPath === '/payment/failure') {
    return <PaymentFailure />;
  }

  if (currentPath === '/my-subscription') {
    if (!user) {
      window.location.href = '/login';
      return null;
    }
    return (
      <ProtectedRoute>
        <MySubscription />
      </ProtectedRoute>
    );
  }

  if (currentPath === '/my-invoices') {
    if (!user) {
      window.location.href = '/login';
      return null;
    }
    return (
      <ProtectedRoute>
        <MyInvoices />
      </ProtectedRoute>
    );
  }

  if (currentPath === '/legal-notice' || currentPath === '/mentions-legales') {
    return <LegalNotice />;
  }

  if (currentPath === '/privacy-policy' || currentPath === '/politique-confidentialite') {
    return <PrivacyPolicy />;
  }

  const hostname = window.location.hostname;
  const isAppDomain = hostname === 'app.lengo360.com';
  const isPortalDomain = hostname === 'portal.lengo360.com';

  if (currentPath === '/' && (isAppDomain || isPortalDomain)) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <span className="text-white font-bold text-2xl">L</span>
          </div>
          <p className="text-gray-600">Redirection...</p>
        </div>
      </div>
    );
  }

  return <Landing />;
}

function AppWithTurnstile() {
  const { needsVerification, isLoading, handleVerified } = useTurnstileVerification();

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-100 flex items-center justify-center">
        <div className="text-center">
          <div className="w-16 h-16 bg-primary rounded-full animate-pulse mx-auto mb-4 flex items-center justify-center">
            <span className="text-white font-bold text-2xl">L</span>
          </div>
          <p className="text-gray-600">Chargement...</p>
        </div>
      </div>
    );
  }

  if (needsVerification) {
    return <CloudflareTurnstile onVerified={handleVerified} />;
  }

  return <Router />;
}

function App() {
  // Apply custom favicon from platform settings
  usePlatformFavicon();

  // Load Tidio and Axeptio widgets ONLY on main domain (not app. or portal.)
  const hostname = window.location.hostname;
  const isMainDomain = hostname === 'lengo360.com' ||
                       hostname === 'www.lengo360.com' ||
                       hostname === 'localhost' ||
                       hostname.startsWith('192.168.') ||
                       hostname.startsWith('127.0.0.');

  return (
    <AuthProvider>
      <NotificationProvider>
        {isMainDomain && <Widgets />}
        <MaintenanceMode>
          <AppWithTurnstile />
        </MaintenanceMode>
      </NotificationProvider>
    </AuthProvider>
  );
}

export default App;
