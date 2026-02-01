import { useState, useEffect, useRef } from 'react';
import { Mail, Lock, ArrowRight, Phone, Shield, CheckCircle2, Eye, EyeOff, ChevronDown } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { navigateToApp, getMainUrl, isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import TwoFactorModal from '../components/auth/TwoFactorModal';
import TwoFactorVerifyModal from '../components/auth/TwoFactorVerifyModal';
import ChangePasswordModal from '../components/auth/ChangePasswordModal';
import { useSecureLogin } from '../hooks/useSecureLogin';
import { getRedirectUrlForUser } from '../utils/redirectionHelper';

type LoginMethod = 'email' | 'phone';
type Step = 'credentials' | 'verify-otp' | 'success';

interface Country {
  id: string;
  name: string;
  code: string;
  phone_prefix: string;
  flag: string;
}

// Mapping des drapeaux par code pays
const countryFlags: Record<string, string> = {
  'GN': '🇬🇳',
  'SN': '🇸🇳',
  'CI': '🇨🇮',
  'MA': '🇲🇦',
  'ML': '🇲🇱',
  'BF': '🇧🇫',
  'NE': '🇳🇪',
  'TG': '🇹🇬',
  'BJ': '🇧🇯',
  'GM': '🇬🇲',
};

export default function Login() {
  const [platformLogo, setPlatformLogo] = useState<string>('');
  const [maintenanceMode, setMaintenanceMode] = useState(false);
  const [requireEmailVerification, setRequireEmailVerification] = useState(false);
  const [allowPhoneLogin, setAllowPhoneLogin] = useState(true);
  const [activeCountries, setActiveCountries] = useState<Country[]>([]);
  const [selectedCountry, setSelectedCountry] = useState<Country | null>(null);
  const [showCountryDropdown, setShowCountryDropdown] = useState(false);
  const [dropdownPosition, setDropdownPosition] = useState({ top: 0, left: 0, width: 0 });
  const dropdownRef = useRef<HTMLDivElement>(null);
  const buttonRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/login');
    }
  }, []);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const errorParam = params.get('error');
    if (errorParam === 'company_deleted') {
      setError('Votre entreprise a été supprimée. Veuillez contacter l\'administrateur pour plus d\'informations.');
    }
  }, []);

  useEffect(() => {
    loadPlatformSettings();
    loadActiveCountries();
  }, []);

  // Gérer les clics en dehors du dropdown
  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setShowCountryDropdown(false);
      }
    }

    if (showCountryDropdown) {
      setTimeout(() => {
        document.addEventListener('mousedown', handleClickOutside);
      }, 100);
    }

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [showCountryDropdown]);

  const loadPlatformSettings = async () => {
    try {
      const { data, error } = await supabase
        .from('platform_settings')
        .select('platform_logo_url, maintenance_mode, require_email_verification, allow_phone_login')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        if (data.platform_logo_url) {
          setPlatformLogo(data.platform_logo_url);
        }
        setMaintenanceMode(data.maintenance_mode || false);
        setRequireEmailVerification(data.require_email_verification || false);
        setAllowPhoneLogin(data.allow_phone_login !== false);
      }
    } catch (error) {
    }
  };

  const loadActiveCountries = async () => {
    try {
      const { data, error } = await supabase
        .from('active_countries')
        .select('id, name, code, phone_prefix')
        .eq('is_active', true)
        .order('name');

      if (error) {
        return;
      }

      if (data && data.length > 0) {
        const countriesWithFlags = data.map(country => ({
          ...country,
          flag: countryFlags[country.code] || '🌍',
          phone_prefix: country.phone_prefix || ''
        }));

        setActiveCountries(countriesWithFlags);

        const guinea = countriesWithFlags.find(c => c.code === 'GN');
        if (guinea) {
          setSelectedCountry(guinea);
        } else if (countriesWithFlags.length > 0) {
          setSelectedCountry(countriesWithFlags[0]);
        }
      } else {
      }
    } catch (error) {
    }
  };

  const [loginMethod, setLoginMethod] = useState<LoginMethod>('email');
  const [step, setStep] = useState<Step>('credentials');

  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);

  const [otp, setOtp] = useState('');
  const [generatedOtp, setGeneratedOtp] = useState('');

  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const [userEmail, setUserEmail] = useState('');
  const [show2FA, setShow2FA] = useState(false);
  const [userId, setUserId] = useState('');
  const [mfaType, setMfaType] = useState<'email' | 'totp'>('email');
  const [showChangePassword, setShowChangePassword] = useState(false);
  const [forcePasswordChange, setForcePasswordChange] = useState(false);

  const { signIn } = useAuth();
  const { login: secureLogin } = useSecureLogin();

  // Empêcher la redirection automatique pendant la vérification 2FA
  useEffect(() => {
    if (show2FA) {
      sessionStorage.setItem('checking_2fa', 'true');
    } else {
      sessionStorage.removeItem('checking_2fa');
    }
  }, [show2FA]);

  const formatPhoneWithPrefix = (phoneNumber: string, prefix: string): string => {
    const cleaned = phoneNumber.replace(/\s+/g, '');

    // Si le numéro commence déjà par le préfixe
    if (cleaned.startsWith(prefix)) return cleaned;

    // Si le numéro commence par 00 + code pays
    const prefixDigits = prefix.replace('+', '');
    if (cleaned.startsWith('00' + prefixDigits)) {
      return prefix + cleaned.slice(2 + prefixDigits.length);
    }

    // Si le numéro commence par le code pays sans +
    if (cleaned.startsWith(prefixDigits)) {
      return prefix + cleaned.slice(prefixDigits.length);
    }

    // Sinon, ajouter le préfixe
    return prefix + cleaned;
  };

  const generateOtp = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendOtp = async (destination: string, method: 'email' | 'sms') => {
    const otpCode = generateOtp();
    setGeneratedOtp(otpCode);

    if (method === 'email') {
      alert(`Code de vérification email: ${otpCode}\n(En production, ce code sera envoyé par email à ${destination})`);
    } else {
      alert(`Code de vérification SMS: ${otpCode}\n(En production, ce code sera envoyé par SMS au ${destination})`);
    }

    return otpCode;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (loginMethod === 'phone') {
      if (!phone) {
        setError('Veuillez entrer votre numéro de téléphone');
        return;
      }
      if (!selectedCountry) {
        setError('Veuillez sélectionner un pays');
        return;
      }
    } else {
      if (!email) {
        setError('Veuillez entrer votre email');
        return;
      }
    }

    if (!password) {
      setError('Veuillez entrer votre mot de passe');
      return;
    }

    setLoading(true);
    try {
      let loginEmail = email;

      if (loginMethod === 'phone') {
        if (!selectedCountry) {
          throw new Error('Veuillez sélectionner un pays');
        }

        const formattedPhone = formatPhoneWithPrefix(phone, selectedCountry.phone_prefix);

        // Utiliser la fonction RPC pour chercher l'email dans companies et profiles
        const { data: foundEmail, error: findError } = await supabase
          .rpc('find_email_by_phone', { phone_number: formattedPhone });

        if (findError) {
          throw new Error('Erreur lors de la recherche du compte');
        }

        if (!foundEmail) {
          throw new Error('Aucun compte associé à ce numéro de téléphone');
        }

        loginEmail = foundEmail;
      }

      setUserEmail(loginEmail);

      // Marquer qu'on est en train de vérifier le 2FA avant la connexion
      sessionStorage.setItem('checking_2fa', 'true');

      // Utiliser le login sécurisé avec rate limiting (3 tentatives par 15 min)
      const loginResult = await secureLogin({
        email: loginEmail,
        password: password
      });

      if (!loginResult.success) {
        sessionStorage.removeItem('checking_2fa');
        throw new Error(loginResult.error || 'Erreur lors de la connexion');
      }

      if (!loginResult.user) {
        sessionStorage.removeItem('checking_2fa');
        throw new Error('Erreur lors de la connexion');
      }

      const signInData = loginResult;
      // La session Supabase est maintenant dans loginResult.session
      if (loginResult.session) {
        // Définir la session manuellement si nécessaire
        await supabase.auth.setSession({
          access_token: loginResult.session.access_token,
          refresh_token: loginResult.session.refresh_token
        });
      }

      const currentUser = loginResult.user;

      if (requireEmailVerification && currentUser.email && !currentUser.email_confirmed_at) {
        await supabase.auth.signOut();
        sessionStorage.removeItem('checking_2fa');
        throw new Error('Veuillez vérifier votre adresse email avant de vous connecter. Un email de vérification vous a été envoyé lors de votre inscription.');
      }

      // Vérifier le type de 2FA requis
      const { data: twoFAType, error: check2FAError } = await supabase.rpc('get_2fa_type', {
        p_user_id: currentUser.id
      });

      if (check2FAError) {
        await supabase.auth.signOut();
        sessionStorage.removeItem('checking_2fa');
        throw new Error('Erreur lors de la vérification de sécurité. Veuillez réessayer.');
      }

      if (twoFAType && twoFAType !== 'none') {
        setUserId(currentUser.id);
        setMfaType(twoFAType);
        setShow2FA(true);
        setLoading(false);
        return;
      }

      // Vérifier si l'utilisateur doit changer son mot de passe
      const { data: profileData } = await supabase
        .from('profiles')
        .select('force_password_change')
        .eq('id', currentUser.id)
        .maybeSingle();

      if (profileData?.force_password_change) {
        setForcePasswordChange(true);
        setShowChangePassword(true);
        setLoading(false);
        return;
      }

      sessionStorage.removeItem('checking_2fa');

      // Déterminer la page de redirection selon les permissions
      const redirectUrl = await getRedirectUrlForUser(currentUser.id);
      navigateToApp(redirectUrl, { replace: true });
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la connexion');
      setLoading(false);
    }
  };

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (otp !== generatedOtp) {
      setError('Code de vérification incorrect');
      return;
    }

    setLoading(true);
    try {
      setStep('success');

      // Récupérer l'utilisateur actuel et déterminer la redirection
      const { data: { user: currentUser } } = await supabase.auth.getUser();
      if (currentUser) {
        const redirectUrl = await getRedirectUrlForUser(currentUser.id);
        setTimeout(() => {
          navigateToApp(redirectUrl, { replace: true });
        }, 1500);
      } else {
        setTimeout(() => {
          navigateToApp('/dashboard', { replace: true });
        }, 1500);
      }
    } catch (err: any) {
      setError('Erreur lors de la vérification');
    } finally {
      setLoading(false);
    }
  };

  const handle2FAVerified = async () => {
    setShow2FA(false);

    // Vérifier si l'utilisateur doit changer son mot de passe
    const { data: { user } } = await supabase.auth.getUser();

    if (user) {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('force_password_change')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.force_password_change) {
        setForcePasswordChange(true);
        setShowChangePassword(true);
        return;
      }

      // Supprimer le flag de vérification 2FA
      sessionStorage.removeItem('checking_2fa');

      // Déterminer la page de redirection selon les permissions
      const redirectUrl = await getRedirectUrlForUser(user.id);
      navigateToApp(redirectUrl, { replace: true });
    } else {
      sessionStorage.removeItem('checking_2fa');
      navigateToApp('/dashboard', { replace: true });
    }
  };

  const handle2FACancel = async () => {
    setShow2FA(false);
    sessionStorage.removeItem('checking_2fa');
    await supabase.auth.signOut();
    setError('Vérification annulée. Veuillez vous reconnecter.');
  };

  const handlePasswordChanged = async () => {
    setShowChangePassword(false);
    sessionStorage.removeItem('checking_2fa');

    // Récupérer l'utilisateur actuel et déterminer la redirection
    const { data: { user } } = await supabase.auth.getUser();
    if (user) {
      const redirectUrl = await getRedirectUrlForUser(user.id);
      navigateToApp(redirectUrl, { replace: true });
    } else {
      navigateToApp('/dashboard', { replace: true });
    }
  };

  const handleResendOtp = async () => {
    setError('');
    try {
      if (loginMethod === 'phone' && selectedCountry) {
        await sendOtp(formatPhoneWithPrefix(phone, selectedCountry.phone_prefix), 'sms');
      } else {
        await sendOtp(userEmail, 'email');
      }
    } catch (err: any) {
      setError('Erreur lors du renvoi du code');
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen relative flex items-center justify-center px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-gray-50"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>
        <div className="max-w-md w-full text-center relative z-10">
          <div className="bg-white rounded-3xl shadow-2xl p-12">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="text-green-600" size={40} />
            </div>
            <h1 className="text-3xl font-black text-dark mb-4">
              Connexion réussie !
            </h1>
            <p className="text-gray-600 mb-6">
              Redirection vers votre espace de gestion...
            </p>
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'verify-otp') {
    return (
      <div className="min-h-screen relative flex items-center justify-center px-4">
        <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-gray-50"></div>
        <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
        <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>
        <div className="max-w-md w-full relative z-10">
          <div className="text-center mb-8">
            <a href="/login" className="inline-flex items-center space-x-3 mb-6 justify-center">
              {platformLogo ? (
                <img
                  src={platformLogo}
                  alt="Platform Logo"
                  className="h-14 object-contain"
                />
              ) : (
                <>
                  <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                    <span className="text-white font-black text-2xl">L</span>
                  </div>
                  <span className="text-3xl font-black text-dark">Lengo 360</span>
                </>
              )}
            </a>
            <h1 className="text-3xl font-black text-dark mb-2">
              Vérification de sécurité
            </h1>
            <p className="text-gray-600">
              Un code de vérification a été envoyé
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-2xl p-8">
            <form onSubmit={handleVerifyOtp} className="space-y-6">
              <div className="text-center mb-6">
                <div className={`w-16 h-16 ${loginMethod === 'email' ? 'bg-primary/10' : 'bg-secondary/10'} rounded-full flex items-center justify-center mx-auto mb-4`}>
                  {loginMethod === 'email' ? (
                    <Mail className="text-primary" size={32} />
                  ) : (
                    <Phone className="text-secondary" size={32} />
                  )}
                </div>
                <p className="text-sm text-gray-600">
                  Code envoyé {loginMethod === 'email' ? 'par email à' : 'par SMS au'}
                </p>
                <p className="font-bold text-dark mt-1">
                  {loginMethod === 'email' ? userEmail : (selectedCountry ? formatPhoneWithPrefix(phone, selectedCountry.phone_prefix) : phone)}
                </p>
              </div>

              {error && (
                <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                  <Shield size={20} />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2 text-center">
                  Code de vérification (6 chiffres)
                </label>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className={`w-full px-4 py-4 rounded-xl border-2 ${
                    loginMethod === 'email' ? 'border-primary' : 'border-secondary'
                  } focus:ring-4 ${
                    loginMethod === 'email' ? 'focus:ring-primary/10' : 'focus:ring-secondary/10'
                  } outline-none transition text-center text-2xl font-bold tracking-widest`}
                  maxLength={6}
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={loading || otp.length !== 6}
                className="w-full bg-secondary text-white px-6 py-4 rounded-xl hover:opacity-90 transition font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Vérification...' : 'Valider et se connecter'}
                <ArrowRight size={24} />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendOtp}
                  className={`text-sm font-semibold ${
                    loginMethod === 'email' ? 'text-primary' : 'text-secondary'
                  } hover:underline`}
                >
                  Renvoyer le code
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('credentials');
                  setOtp('');
                  setError('');
                }}
                className="w-full text-gray-600 hover:text-dark transition text-sm font-semibold"
              >
                ← Retour à la connexion
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex">
      <div className="absolute inset-0 bg-gradient-to-br from-orange-50 via-white to-gray-50"></div>
      <div className="absolute top-20 left-10 w-72 h-72 bg-primary/10 rounded-full blur-3xl animate-float"></div>
      <div className="absolute bottom-20 right-10 w-96 h-96 bg-orange-200/20 rounded-full blur-3xl" style={{ animationDelay: '2s' }}></div>

      <a href="/login" className="absolute top-8 left-8 z-20 flex items-center space-x-3">
        {platformLogo ? (
          <img
            src={platformLogo}
            alt="Platform Logo"
            className="h-12 object-contain"
          />
        ) : (
          <>
            <div className="w-12 h-12 bg-primary rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-xl">L</span>
            </div>
            <span className="text-2xl font-black text-dark">Lengo 360</span>
          </>
        )}
      </a>

      <div className="hidden lg:flex lg:w-1/2 relative">
        <img
          src="/74c38367-4b28-4b88-af46-a0e15a23d682.png"
          alt="Professionnelle avec tablette"
          className="w-full h-screen object-cover shadow-2xl"
        />
        <div className="absolute bottom-0 left-0 right-0 h-32 bg-gradient-to-t from-black/20 to-transparent"></div>
      </div>

      <div className="flex-1 flex items-center justify-center px-4 sm:px-6 py-8 sm:py-12 relative z-10">
        <div className="w-full max-w-md">
          <div className="text-center mb-6 sm:mb-8">
            <h1 className="text-2xl sm:text-3xl md:text-4xl font-bold text-dark mb-2 sm:mb-3">Connexion</h1>
            <p className="text-gray-600 text-sm sm:text-base md:text-lg">Accédez à votre espace de gestion</p>
          </div>

          {maintenanceMode ? (
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8">
              <div className="text-center">
                <div className="w-16 h-16 sm:w-20 sm:h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-4 sm:mb-6">
                  <Shield className="text-orange-600" size={32} />
                </div>
                <h2 className="text-xl sm:text-2xl font-bold text-dark mb-3 sm:mb-4">
                  Maintenance en cours
                </h2>
                <p className="text-sm sm:text-base text-gray-600 mb-4 sm:mb-6">
                  La plateforme est actuellement en maintenance. Veuillez réessayer plus tard.
                </p>
                <p className="text-xs sm:text-sm text-gray-500">
                  Pour toute urgence, contactez l'assistance technique.
                </p>
              </div>
            </div>
          ) : (
            <div className="bg-white rounded-2xl sm:rounded-3xl shadow-2xl p-6 sm:p-8">
            {allowPhoneLogin && (
              <div className="flex gap-2 mb-4 sm:mb-6 bg-gray-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('email');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-bold transition-all ${
                    loginMethod === 'email'
                      ? 'bg-white text-primary shadow-md'
                      : 'text-gray-600 hover:text-dark'
                  }`}
                >
                  <Mail size={18} className="sm:w-5 sm:h-5" />
                  <span className="hidden xs:inline">Email</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('phone');
                    setError('');
                  }}
                  className={`flex-1 flex items-center justify-center gap-1.5 sm:gap-2 py-2.5 sm:py-3 rounded-lg text-sm sm:text-base font-bold transition-all ${
                    loginMethod === 'phone'
                      ? 'bg-white text-secondary shadow-md'
                      : 'text-gray-600 hover:text-dark'
                  }`}
                >
                  <Phone size={18} className="sm:w-5 sm:h-5" />
                  <span className="hidden xs:inline">Téléphone</span>
                </button>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4 sm:space-y-6">
              {error && (
                <div className="bg-red-50 border-2 border-red-200 text-red-700 px-3 sm:px-4 py-2.5 sm:py-3 rounded-xl text-xs sm:text-sm flex items-center gap-2">
                  <Shield size={18} className="flex-shrink-0" />
                  <span className="flex-1">{error}</span>
                </div>
              )}

              {!allowPhoneLogin || loginMethod === 'email' ? (
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-1.5 sm:mb-2">
                    Email professionnel
                  </label>
                  <div className="relative">
                    <Mail className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full pl-10 sm:pl-12 pr-3 sm:pr-4 py-3 sm:py-3.5 text-sm sm:text-base rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                      placeholder="contact@votreentreprise.com"
                      required
                    />
                  </div>
                </div>
              ) : (
                <div>
                  <label className="block text-xs sm:text-sm font-bold text-gray-700 mb-1.5 sm:mb-2">
                    Numéro de téléphone
                  </label>
                  <div className="relative flex items-stretch border-2 border-gray-300 rounded-xl overflow-hidden focus-within:border-secondary focus-within:ring-4 focus-within:ring-secondary/10 transition">
                    <div className="relative" ref={dropdownRef}>
                      <button
                        ref={buttonRef}
                        type="button"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          e.stopPropagation();

                          if (buttonRef.current) {
                            const rect = buttonRef.current.getBoundingClientRect();
                            setDropdownPosition({
                              top: rect.bottom + window.scrollY + 4,
                              left: rect.left + window.scrollX,
                              width: 288 // w-72 = 18rem = 288px
                            });
                          }

                          setShowCountryDropdown(prev => !prev);
                        }}
                        className="flex items-center gap-2 pl-3 sm:pl-4 pr-2 sm:pr-3 py-3 sm:py-3.5 bg-gray-100 border-r border-gray-300 hover:bg-gray-200 transition cursor-pointer select-none"
                        aria-label="Sélectionner un pays"
                        aria-expanded={showCountryDropdown}
                        aria-haspopup="listbox"
                      >
                        <Phone className="text-gray-400 pointer-events-none" size={18} />
                        {selectedCountry && (
                          <>
                            <span className="text-xl pointer-events-none" role="img" aria-label={selectedCountry.name}>
                              {selectedCountry.flag}
                            </span>
                            <span className="text-sm sm:text-base font-medium text-gray-600 pointer-events-none">
                              {selectedCountry.phone_prefix}
                            </span>
                          </>
                        )}
                        <ChevronDown size={16} className={`text-gray-400 pointer-events-none transition-transform ${showCountryDropdown ? 'rotate-180' : ''}`} />
                      </button>
                    </div>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="flex-1 px-3 sm:px-4 py-3 sm:py-3.5 text-sm sm:text-base outline-none border-0"
                      placeholder="6XX XX XX XX"
                      required
                    />
                  </div>
                  <p className="text-xs text-gray-500 mt-1">
                    Numéro utilisé lors de l'inscription
                  </p>

                  {showCountryDropdown && (
                    <div
                      className="bg-white rounded-2xl shadow-2xl border border-gray-200 max-h-80 overflow-hidden animate-in fade-in slide-in-from-top-2 duration-200"
                      role="listbox"
                      style={{
                        position: 'fixed',
                        top: `${dropdownPosition.top}px`,
                        left: `${dropdownPosition.left}px`,
                        width: `${dropdownPosition.width}px`,
                        boxShadow: '0 20px 25px -5px rgba(0, 0, 0, 0.1), 0 10px 10px -5px rgba(0, 0, 0, 0.04)',
                        zIndex: 99999
                      }}
                    >
                        {activeCountries.length === 0 ? (
                          <div className="px-4 py-3 text-center text-sm text-gray-500">
                            Chargement des pays...
                          </div>
                        ) : (
                          <div className="overflow-y-auto max-h-80">
                            {activeCountries.map((country) => (
                              <button
                                key={country.id}
                                type="button"
                                onMouseDown={(e) => {
                                  e.preventDefault();
                                  e.stopPropagation();
                                  setSelectedCountry(country);
                                  setShowCountryDropdown(false);
                                }}
                                className={`w-full flex items-center gap-3 px-4 py-3 hover:bg-secondary/5 active:bg-secondary/10 transition-colors text-left border-b border-gray-100 last:border-b-0 ${
                                  selectedCountry?.id === country.id ? 'bg-secondary/5' : ''
                                }`}
                                role="option"
                                aria-selected={selectedCountry?.id === country.id}
                              >
                                <span className="text-2xl flex-shrink-0" role="img" aria-label={country.name}>
                                  {country.flag}
                                </span>
                                <div className="flex-1 min-w-0">
                                  <div className="font-medium text-gray-900 text-sm">
                                    {country.name}
                                  </div>
                                  <div className="text-xs text-gray-500 font-mono">
                                    {country.phone_prefix}
                                  </div>
                                </div>
                                {selectedCountry?.id === country.id && (
                                  <CheckCircle2 className="w-5 h-5 text-secondary flex-shrink-0" />
                                )}
                              </button>
                            ))}
                          </div>
                        )}
                    </div>
                  )}
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5 sm:mb-2">
                  <label className="block text-xs sm:text-sm font-bold text-gray-700">
                    Mot de passe
                  </label>
                  <a
                    href="/forgot-password"
                    className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                  >
                    Mot de passe oublié ?
                  </a>
                </div>
                <div className="relative">
                  <Lock className="absolute left-3 sm:left-4 top-1/2 -translate-y-1/2 text-gray-400" size={18} />
                  <input
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="w-full pl-10 sm:pl-12 pr-10 sm:pr-12 py-3 sm:py-3.5 text-sm sm:text-base rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                    placeholder="••••••••"
                    required
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3 sm:right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-secondary text-white px-4 sm:px-6 py-3 sm:py-4 rounded-xl hover:opacity-90 transition font-bold text-base sm:text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Connexion...' : 'Se connecter'}
                <ArrowRight size={20} className="sm:w-6 sm:h-6" />
              </button>
            </form>

            <div className="mt-4 sm:mt-6 text-center">
              <p className="text-sm sm:text-base text-gray-600">
                Pas encore de compte ?{' '}
                <a href="/tarifs" className="text-primary font-bold hover:underline">
                  Créer un compte
                </a>
              </p>
            </div>
          </div>
          )}

          <div className="mt-6 text-center">
            <a href={getMainUrl('/')} className="text-gray-600 hover:text-primary transition font-semibold">
              ← Essayer Lengo 360 gratuitement
            </a>
          </div>
        </div>
      </div>

      {show2FA && mfaType === 'email' && (
        <TwoFactorModal
          userId={userId}
          userEmail={userEmail}
          onVerified={handle2FAVerified}
          onCancel={handle2FACancel}
        />
      )}

      {show2FA && mfaType === 'totp' && (
        <TwoFactorVerifyModal
          isOpen={true}
          userId={userId}
          onVerified={handle2FAVerified}
          onCancel={handle2FACancel}
        />
      )}

      {showChangePassword && (
        <ChangePasswordModal
          onClose={() => {}}
          onSuccess={handlePasswordChanged}
          isRequired={forcePasswordChange}
        />
      )}
    </div>
  );
}
