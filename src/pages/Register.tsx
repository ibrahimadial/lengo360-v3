import { useState, useEffect } from 'react';
import { Building2, User, Mail, Phone, MapPin, Lock, Shield, CheckCircle2, ArrowRight, ArrowLeft, Package, Wrench, Check, ChevronDown, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import VerifyEmailModal from '../components/auth/VerifyEmailModal';
import VerifyPhoneModal from '../components/auth/VerifyPhoneModal';

type Step = 'info' | 'complete';
type BusinessType = 'products' | 'services' | 'both';

interface ActiveCountry {
  id: string;
  name: string;
  code: string;
  phone_prefix: string;
  currency: string;
  is_active: boolean;
  sms_verification_enabled: boolean;
  is_default?: boolean;
  regions?: string[];
}

const getCountryFlag = (countryCode: string): string => {
  const codePoints = countryCode
    .toUpperCase()
    .split('')
    .map(char => 127397 + char.charCodeAt(0));
  return String.fromCodePoint(...codePoints);
};

const BUSINESS_SECTORS = [
  'Agriculture et Agroalimentaire',
  'Commerce et Distribution',
  'Construction et BTP',
  'Éducation et Formation',
  'Santé et Pharmacie',
  'Technologies et Informatique',
  'Transport et Logistique',
  'Hôtellerie et Restauration',
  'Services Financiers',
  'Industrie et Manufacture',
  'Énergie et Mines',
  'Télécommunications',
  'Immobilier',
  'Consulting et Services professionnels',
  'Arts et Divertissement',
  'Autre'
];

const CIVILITES = [
  { value: 'M.', label: 'Monsieur' },
  { value: 'Mme', label: 'Madame' },
  { value: 'Mlle', label: 'Mademoiselle' }
];

export default function Register() {
  const [platformLogo, setPlatformLogo] = useState<string>('');
  const [allowNewRegistrations, setAllowNewRegistrations] = useState(true);
  const [allowPhoneLogin, setAllowPhoneLogin] = useState(true);
  const [loadingSettings, setLoadingSettings] = useState(true);

  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      const params = new URLSearchParams(window.location.search);
      const queryString = params.toString();
      window.location.href = getAppUrl(`/register${queryString ? '?' + queryString : ''}`);
    }
  }, []);

  useEffect(() => {
    loadPlatformSettings();

    // Listen for real-time changes to platform settings
    const channel = supabase
      .channel('platform_settings_register')
      .on(
        'postgres_changes',
        {
          event: 'UPDATE',
          schema: 'public',
          table: 'platform_settings'
        },
        (payload) => {
          if (payload.new) {
            if (payload.new.platform_logo_url) {
              setPlatformLogo(payload.new.platform_logo_url);
            }
            setAllowNewRegistrations(payload.new.allow_new_registrations !== false);
            setAllowPhoneLogin(payload.new.allow_phone_login !== false);
          }
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, []);

  const loadPlatformSettings = async () => {
    try {
      setLoadingSettings(true);
      const { data, error } = await supabase
        .from('platform_settings')
        .select('platform_logo_url, allow_new_registrations, allow_phone_login')
        .maybeSingle();

      if (error) throw error;
      if (data) {
        if (data.platform_logo_url) {
          setPlatformLogo(data.platform_logo_url);
        }
        setAllowNewRegistrations(data.allow_new_registrations !== false);
        setAllowPhoneLogin(data.allow_phone_login !== false);
      }
    } catch (error) {
    } finally {
      setLoadingSettings(false);
    }
  };

  const [step, setStep] = useState<Step>('info');
  const [formStep, setFormStep] = useState(1);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [selectedPlanId, setSelectedPlanId] = useState<string | null>(null);
  const [isTrial, setIsTrial] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [businessSector, setBusinessSector] = useState('');
  const [civilite, setCivilite] = useState('M.');
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [countryCode, setCountryCode] = useState('+224');
  const [country, setCountry] = useState('Guinée');
  const [countryFlag, setCountryFlag] = useState('🇬🇳');
  const [region, setRegion] = useState('');
  const [address, setAddress] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [businessType, setBusinessType] = useState<BusinessType>('both');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [generatedPhoneOtp, setGeneratedPhoneOtp] = useState('');

  const [emailVerified, setEmailVerified] = useState(false);
  const [phoneVerified, setPhoneVerified] = useState(false);
  const [showEmailVerifyModal, setShowEmailVerifyModal] = useState(false);
  const [showPhoneVerifyModal, setShowPhoneVerifyModal] = useState(false);
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingPhone, setVerifyingPhone] = useState(false);

  const [activeCountries, setActiveCountries] = useState<ActiveCountry[]>([]);
  const [availableRegions, setAvailableRegions] = useState<string[]>([]);

  const { signUp } = useAuth();

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const planId = params.get('plan');
    const trial = params.get('trial');
    if (planId) {
      setSelectedPlanId(planId);
    }
    if (trial === 'true') {
      setIsTrial(true);
    }
  }, []);

  useEffect(() => {
    loadActiveCountries();
  }, []);

  useEffect(() => {
    // Charger les régions quand le pays change
    const selectedCountry = activeCountries.find(c => c.name === country);
    if (selectedCountry && selectedCountry.regions && Array.isArray(selectedCountry.regions)) {
      setAvailableRegions(selectedCountry.regions);
    } else {
      setAvailableRegions([]);
    }
    // Réinitialiser la région sélectionnée quand on change de pays
    setRegion('');
  }, [country, activeCountries]);

  const loadActiveCountries = async () => {
    const { data } = await supabase
      .from('active_countries')
      .select('*')
      .eq('is_active', true)
      .order('name');

    if (data && data.length > 0) {
      setActiveCountries(data);

      // Chercher le pays par défaut, sinon prendre le premier
      const defaultCountry = data.find(c => c.is_default) || data[0];

      setCountryCode(defaultCountry.phone_prefix);
      setCountry(defaultCountry.name);
      setCountryFlag(getCountryFlag(defaultCountry.code));

      // Charger les régions du pays par défaut
      if (defaultCountry.regions && Array.isArray(defaultCountry.regions)) {
        setAvailableRegions(defaultCountry.regions);
      }
    }
  };

  const isSMSVerificationRequired = () => {
    const selectedCountry = activeCountries.find(c => c.name === country);
    return selectedCountry?.sms_verification_enabled || false;
  };


  const handleSendEmailOtp = async () => {
    if (!email) {
      setError('Veuillez entrer votre email');
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
      setError('Format d\'email invalide');
      return;
    }

    setSendingEmailOtp(true);
    setError('');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-otp-email`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email })
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Erreur lors de l\'envoi du code');
      }

      setShowEmailVerifyModal(true);
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du code email');
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleEmailVerified = () => {
    setEmailVerified(true);
    setShowEmailVerifyModal(false);
    setError('');
  };

  const handleSendPhoneOtp = async () => {
    if (!phone) {
      setError('Veuillez entrer un numéro de téléphone');
      return;
    }

    // Nettoyer le numéro de téléphone (enlever espaces, tirets, parenthèses, etc.)
    const cleanPhone = phone.replace(/[\s\-\(\)\.]/g, '');

    // Vérifier que le numéro contient au moins des chiffres
    if (!/^\d+$/.test(cleanPhone)) {
      setError('Le numéro de téléphone doit contenir uniquement des chiffres');
      return;
    }

    // Vérifier la longueur minimale (au moins 8 chiffres)
    if (cleanPhone.length < 8) {
      setError('Le numéro de téléphone doit contenir au moins 8 chiffres');
      return;
    }

    setVerifyingPhone(true);
    setError('');

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    setGeneratedPhoneOtp(otp);

    try {
      // Construire le numéro complet avec le préfixe pays (sans le +)
      const phonePrefix = countryCode.replace('+', '');
      const fullPhone = `${phonePrefix}${cleanPhone}`;

      const response = await fetch(
        `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-platform-sms`,
        {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
          },
          body: JSON.stringify({
            template_code: 'otp',
            phone_number: fullPhone,
            variables: {
              code: otp
            }
          }),
        }
      );

      const result = await response.json();

      if (!result.success) {
        setError(result.error || 'Erreur lors de l\'envoi du SMS');
      } else {
        setShowPhoneVerifyModal(true);
      }
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du SMS');
    } finally {
      setVerifyingPhone(false);
    }
  };

  const handlePhoneVerified = () => {
    setPhoneVerified(true);
    setShowPhoneVerifyModal(false);
    setError('');
  };

  const validateStep1 = () => {
    if (!companyName.trim()) {
      setError('Le nom de l\'entreprise est requis');
      return false;
    }
    if (!businessSector) {
      setError('Le secteur d\'activité est requis');
      return false;
    }
    if (!firstName.trim()) {
      setError('Le prénom est requis');
      return false;
    }
    if (!lastName.trim()) {
      setError('Le nom est requis');
      return false;
    }
    if (!email.trim()) {
      setError('L\'email est requis');
      return false;
    }
    if (!emailVerified) {
      setError('Veuillez vérifier votre email');
      return false;
    }
    setError('');
    return true;
  };

  const validateStep2 = () => {
    if (!phone.trim()) {
      setError('Le téléphone est requis');
      return false;
    }
    if (!region) {
      setError('La région est requise');
      return false;
    }
    if (!address.trim()) {
      setError('L\'adresse est requise');
      return false;
    }
    if (phone.length < 8) {
      setError('Numéro de téléphone invalide');
      return false;
    }
    if (isSMSVerificationRequired() && !phoneVerified) {
      setError('Veuillez vérifier votre téléphone');
      return false;
    }
    setError('');
    return true;
  };

  const validateStep3 = () => {
    // ✅ SÉCURITÉ: Politique de mot de passe renforcée (12 caractères minimum + complexité)
    if (password.length < 12) {
      setError('Le mot de passe doit contenir au moins 12 caractères');
      return false;
    }

    // Vérifier la complexité du mot de passe
    const hasUpperCase = /[A-Z]/.test(password);
    const hasLowerCase = /[a-z]/.test(password);
    const hasNumbers = /\d/.test(password);
    const hasSpecialChar = /[!@#$%^&*(),.?":{}|<>]/.test(password);

    if (!hasUpperCase || !hasLowerCase || !hasNumbers || !hasSpecialChar) {
      setError('Le mot de passe doit contenir au moins une majuscule, une minuscule, un chiffre et un caractère spécial');
      return false;
    }

    if (password !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return false;
    }
    setError('');
    return true;
  };

  const handleNextStep = () => {
    if (formStep === 1 && validateStep1()) {
      setFormStep(2);
    } else if (formStep === 2 && validateStep2()) {
      setFormStep(3);
    }
  };

  const handlePrevStep = () => {
    if (formStep > 1) {
      setFormStep(formStep - 1);
      setError('');
    }
  };

  const handleSubmitInfo = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!validateStep3()) {
      return;
    }

    // Vérifier qu'un plan a été sélectionné
    if (!selectedPlanId) {
      setError('Vous devez sélectionner un plan d\'abonnement pour vous inscrire');
      return;
    }

    setLoading(true);
    setError('');

    try {
      let userId: string | null = null;
      let isNewUser = false;

      const formattedPhone = `${countryCode}${phone}`;

      // Utiliser la edge function register-user pour confirmer automatiquement l'email
      const registerResponse = await fetch(`${import.meta.env.VITE_SUPABASE_URL}/functions/v1/register-user`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({
          email,
          password,
          phone: formattedPhone
        })
      });

      const registerResult = await registerResponse.json();

      if (!registerResponse.ok) {
        if (registerResult.error?.includes('already registered') || registerResult.error?.includes('duplicate')) {
          // L'utilisateur existe déjà, tenter de se connecter
          const { data: signInData, error: signInError } = await supabase.auth.signInWithPassword({
            email,
            password
          });

          if (signInError) {
            throw new Error('Cet email existe déjà. Veuillez vous connecter ou réinitialiser votre mot de passe.');
          }

          if (signInData.user) {
            userId = signInData.user.id;

            const { data: existingProfile } = await supabase
              .from('profiles')
              .select('company_id')
              .eq('id', userId)
              .maybeSingle();

            if (existingProfile?.company_id) {
              throw new Error('Vous avez déjà un compte. Veuillez vous connecter.');
            }
          }
        } else {
          throw new Error(registerResult.error || 'Erreur lors de la création du compte');
        }
      } else if (registerResult.user) {
        userId = registerResult.user.id;
        isNewUser = true;
      }

      if (!userId) {
        throw new Error('Erreur lors de la création du compte');
      }

      const fullName = `${civilite} ${firstName} ${lastName}`;

      const { data: functionResult, error: functionError } = await supabase.rpc('create_company_for_user', {
        p_user_id: userId,
        p_company_name: companyName,
        p_business_type: businessType,
        p_country: country,
        p_address: address || '',
        p_full_name: fullName,
        p_phone: formattedPhone,
        p_business_sector: businessSector,
        p_civilite: civilite,
        p_first_name: firstName,
        p_last_name: lastName
      });

      if (functionError) {
        throw new Error(`Erreur lors de la création de l'entreprise: ${functionError.message}`);
      }

      if (!functionResult || !functionResult.success) {
        const errorMsg = functionResult?.error || 'Erreur inconnue';
        throw new Error(`Erreur lors de la création de l'entreprise: ${errorMsg}`);
      }

      const createdCompanyId = functionResult.company_id;

      if (isNewUser) {
        await supabase.auth.signInWithPassword({
          email,
          password
        });
      }

      if (isTrial && selectedPlanId && createdCompanyId) {
        try {
          const { data: trialResult, error: trialError } = await supabase.rpc('initialize_trial_subscription', {
            p_company_id: createdCompanyId,
            p_plan_id: selectedPlanId
          });

          if (trialError) {
            throw new Error(`Erreur lors de la création de l'abonnement d'essai: ${trialError.message}`);
          }
        } catch (trialErr) {
          throw trialErr;
        }
      }

      // Marquer l'email comme inscription complétée (permanent)
      try {
        await supabase.rpc('complete_email_registration', {
          p_email: email.toLowerCase(),
          p_user_id: userId
        });
      } catch (emailErr) {
      }

      try {
        await fetch(
          `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-platform-sms`,
          {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
            },
            body: JSON.stringify({
              template_code: 'welcome',
              phone_number: formattedPhone.replace('+', ''),
              variables: {
                company_name: companyName
              }
            }),
          }
        );
      } catch (smsErr) {
      }

      setStep('complete');

      setTimeout(() => {
        if (isTrial) {
          const redirectUrl = getAppUrl(`/cart?plan=${selectedPlanId}&company=${createdCompanyId}&trial=true`);
          window.location.href = redirectUrl;
        } else {
          const redirectUrl = getAppUrl(`/cart?plan=${selectedPlanId}&company=${createdCompanyId}`);
          window.location.href = redirectUrl;
        }
      }, 2000);
    } catch (err: any) {
      // Marquer l'inscription comme échouée pour permettre une nouvelle tentative
      try {
        await supabase.rpc('fail_email_registration', {
          p_email: email.toLowerCase()
        });
      } catch (emailErr) {
      }

      setError(err.message || 'Une erreur est survenue lors de l\'inscription');
    } finally {
      setLoading(false);
    }
  };

  if (step === 'complete') {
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
              Inscription réussie !
            </h1>
            <p className="text-gray-600 mb-6">
              Votre compte entreprise a été créé avec succès. Vous allez être redirigé...
            </p>
            <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen relative flex items-center justify-center px-4 py-12">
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

      <div className="w-full max-w-2xl relative z-10">
        <div className="text-center mb-8">
          <h1 className="text-4xl font-bold text-dark mb-3">
            Inscription Entreprise
          </h1>
          <p className="text-gray-600 text-lg">
            Créez votre compte professionnel en quelques étapes
          </p>
        </div>

        {loadingSettings ? (
          <div className="bg-white rounded-3xl shadow-2xl p-8">
            <div className="text-center">
              <div className="w-16 h-16 border-4 border-primary border-t-transparent rounded-full animate-spin mx-auto mb-4"></div>
              <p className="text-gray-600">Chargement...</p>
            </div>
          </div>
        ) : !allowNewRegistrations ? (
          <div className="bg-white rounded-3xl shadow-2xl p-8">
            <div className="text-center">
              <div className="w-20 h-20 bg-orange-100 rounded-full flex items-center justify-center mx-auto mb-6">
                <Shield className="text-orange-600" size={40} />
              </div>
              <h2 className="text-2xl font-bold text-dark mb-4">
                Inscriptions temporairement fermées
              </h2>
              <p className="text-gray-600 mb-6">
                Les nouvelles inscriptions sont actuellement fermées. Veuillez réessayer plus tard ou contacter l'administrateur pour plus d'informations.
              </p>
              <a
                href="/login"
                className="inline-flex items-center gap-2 bg-primary text-white px-6 py-3 rounded-lg hover:opacity-90 transition font-semibold"
              >
                Retour à la connexion
              </a>
            </div>
          </div>
        ) : (
          <>
            {/* Progress indicator */}
            <div className="flex justify-center mb-8">
          <div className="flex items-center gap-3">
            {[1, 2, 3].map((num) => (
              <div key={num} className="flex items-center">
                <div className={`w-10 h-10 rounded-full flex items-center justify-center font-bold transition-all ${
                  formStep >= num ? 'bg-primary text-white' : 'bg-gray-200 text-gray-500'
                }`}>
                  {formStep > num ? <Check size={20} /> : num}
                </div>
                {num < 3 && (
                  <div className={`w-16 h-1 mx-2 rounded ${formStep > num ? 'bg-primary' : 'bg-gray-200'}`}></div>
                )}
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white rounded-3xl shadow-2xl p-8 md:p-10">
          <form onSubmit={handleSubmitInfo} className="space-y-6">
            {/* Step header */}
            <div className="text-center mb-6">
              <h2 className="text-2xl font-bold text-dark mb-2">
                {formStep === 1 && 'Informations de base'}
                {formStep === 2 && 'Contact et localisation'}
                {formStep === 3 && 'Sécurité et finalisation'}
              </h2>
              <p className="text-gray-600">
                {formStep === 1 && 'Renseignez les informations de votre entreprise'}
                {formStep === 2 && 'Vérifiez votre téléphone et ajoutez votre adresse'}
                {formStep === 3 && 'Choisissez votre type d\'activité et créez votre mot de passe'}
              </p>
            </div>

            {!selectedPlanId && (
              <div className="bg-orange-50 border-2 border-orange-200 text-orange-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                <Shield size={20} />
                <div>
                  <p className="font-semibold">Plan requis</p>
                  <p className="text-xs">Veuillez d'abord <a href="/tarifs" className="underline font-bold">choisir un plan d'abonnement</a> avant de vous inscrire</p>
                </div>
              </div>
            )}

            {error && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                <Shield size={20} />
                {error}
              </div>
            )}

            {/* Step 1: Basic Info */}
            {formStep === 1 && (
              <div className="space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Nom de l'entreprise *
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        value={companyName}
                        onChange={(e) => setCompanyName(e.target.value)}
                        placeholder="Ex: Lengo Services SARL"
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Secteur d'activité *
                    </label>
                    <div className="relative">
                      <Building2 className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <select
                        value={businessSector}
                        onChange={(e) => setBusinessSector(e.target.value)}
                        className="w-full pl-12 pr-10 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition appearance-none bg-white"
                        required
                      >
                        <option value="">Sélectionnez un secteur</option>
                        {BUSINESS_SECTORS.map((sector) => (
                          <option key={sector} value={sector}>{sector}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                    </div>
                  </div>
                </div>

                <div className="grid md:grid-cols-3 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Civilité *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <select
                        value={civilite}
                        onChange={(e) => setCivilite(e.target.value)}
                        className="w-full pl-12 pr-10 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition appearance-none bg-white"
                        required
                      >
                        {CIVILITES.map((civ) => (
                          <option key={civ.value} value={civ.value}>{civ.label}</option>
                        ))}
                      </select>
                      <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Prénom *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        value={firstName}
                        onChange={(e) => setFirstName(e.target.value)}
                        placeholder="Ex: Jean"
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                        required
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Nom *
                    </label>
                    <div className="relative">
                      <User className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="text"
                        value={lastName}
                        onChange={(e) => setLastName(e.target.value)}
                        placeholder="Ex: Dupont"
                        className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                        required
                      />
                    </div>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-2">
                    Email professionnel *
                  </label>
                  <div className="flex gap-2">
                    <div className="relative flex-1">
                      <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => {
                          setEmail(e.target.value);
                          setEmailVerified(false);
                        }}
                        placeholder="contact@votreentreprise.com"
                        className={`w-full pl-12 pr-4 py-3.5 rounded-xl border-2 ${
                          emailVerified ? 'border-green-500 bg-green-50' : 'border-gray-300'
                        } focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition`}
                        required
                        disabled={emailVerified}
                      />
                      {emailVerified && (
                        <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 text-green-600" size={20} />
                      )}
                    </div>
                    {!emailVerified && (
                      <button
                        type="button"
                        onClick={handleSendEmailOtp}
                        disabled={sendingEmailOtp || !email}
                        className="px-6 py-3.5 bg-primary text-white rounded-xl hover:bg-primary/90 transition font-semibold whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed"
                      >
                        {sendingEmailOtp ? 'Envoi...' : 'Vérifier'}
                      </button>
                    )}
                  </div>

                </div>
              </div>
            )}

            {/* Step 2: Contact & Location */}
            {formStep === 2 && (
              <div className="space-y-8">
                {/* Localisation */}
                <div>
                  <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
                    <MapPin size={20} className="text-primary" />
                    Localisation
                  </h3>
                  <div className="grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Pays *
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <select
                          value={country}
                          onChange={(e) => {
                            const selectedCountry = activeCountries.find(c => c.name === e.target.value);
                            if (selectedCountry) {
                              setCountry(selectedCountry.name);
                              setCountryCode(selectedCountry.phone_prefix);
                              setCountryFlag(getCountryFlag(selectedCountry.code));
                              setPhoneVerified(false);
                              setRegion('');
                            }
                          }}
                          className="w-full pl-12 pr-10 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition appearance-none bg-white"
                          required
                        >
                          {activeCountries.map((activeCountry) => (
                            <option key={activeCountry.id} value={activeCountry.name}>
                              {getCountryFlag(activeCountry.code)} {activeCountry.name}
                            </option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Région *
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <select
                          value={region}
                          onChange={(e) => setRegion(e.target.value)}
                          className="w-full pl-12 pr-10 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition appearance-none bg-white"
                          required
                        >
                          <option value="">Sélectionnez une région</option>
                          {availableRegions.map((reg) => (
                            <option key={reg} value={reg}>{reg}</option>
                          ))}
                        </select>
                        <ChevronDown className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none" size={20} />
                      </div>
                    </div>
                  </div>

                  <div className="mt-6 grid md:grid-cols-2 gap-6">
                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Adresse complète *
                      </label>
                      <div className="relative">
                        <MapPin className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                        <input
                          type="text"
                          value={address}
                          onChange={(e) => setAddress(e.target.value)}
                          placeholder="Ex: Quartier Kaloum, Avenue de la République"
                          className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                          required
                        />
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm font-bold text-gray-700 mb-2">
                        Contact téléphonique *
                      </label>
                      <div className="relative">
                        <div className="absolute left-4 top-1/2 -translate-y-1/2 flex items-center gap-2 pointer-events-none">
                          <span className="text-xl">{countryFlag}</span>
                          <span className="font-bold text-gray-700">{countryCode}</span>
                        </div>
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => {
                            const value = e.target.value.replace(/[^\d]/g, '');
                            setPhone(value);
                            setPhoneVerified(false);
                          }}
                          placeholder="6XX XX XX XX"
                          className={`w-full pl-28 pr-4 py-3.5 rounded-xl border-2 ${
                            phoneVerified ? 'border-green-500 bg-green-50' : 'border-gray-300'
                          } focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition`}
                          required
                          disabled={phoneVerified}
                        />
                        {phoneVerified && (
                          <CheckCircle2 className="absolute right-4 top-1/2 -translate-y-1/2 text-green-600" size={20} />
                        )}
                      </div>
                      {!phoneVerified && isSMSVerificationRequired() && (
                        <button
                          type="button"
                          onClick={handleSendPhoneOtp}
                          disabled={verifyingPhone || !phone}
                          className="mt-3 w-full py-3 bg-secondary text-white rounded-xl hover:bg-secondary/90 transition font-semibold disabled:opacity-50 disabled:cursor-not-allowed shadow-lg shadow-secondary/20"
                        >
                          {verifyingPhone ? 'Envoi du code...' : 'Vérifier le numéro'}
                        </button>
                      )}
                      {!isSMSVerificationRequired() && (
                        <p className="mt-2 text-sm text-gray-600 italic">
                          La vérification par SMS n'est pas disponible pour ce pays
                        </p>
                      )}
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Step 3: Security & Business Type */}
            {formStep === 3 && (
              <div className="space-y-6">
                <div>
                  <label className="block text-sm font-bold text-gray-700 mb-3">
                    Type d'activité *
                  </label>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                    <button
                      type="button"
                      onClick={() => setBusinessType('products')}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        businessType === 'products'
                          ? 'border-primary bg-primary/5 shadow-md'
                          : 'border-gray-300 hover:border-primary/50'
                      }`}
                    >
                      <div className="flex flex-col items-center text-center gap-2">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          businessType === 'products' ? 'bg-primary text-white' : 'bg-gray-100 text-gray-600'
                        }`}>
                          <Package size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">Produits</p>
                          <p className="text-xs text-gray-600">Vente de produits</p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBusinessType('services')}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        businessType === 'services'
                          ? 'border-secondary bg-secondary/5 shadow-md'
                          : 'border-gray-300 hover:border-secondary/50'
                      }`}
                    >
                      <div className="flex flex-col items-center text-center gap-2">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          businessType === 'services' ? 'bg-secondary text-white' : 'bg-gray-100 text-gray-600'
                        }`}>
                          <Wrench size={24} />
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">Services</p>
                          <p className="text-xs text-gray-600">Prestation</p>
                        </div>
                      </div>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBusinessType('both')}
                      className={`p-4 rounded-xl border-2 transition-all ${
                        businessType === 'both'
                          ? 'border-green-600 bg-green-50 shadow-md'
                          : 'border-gray-300 hover:border-green-600/50'
                      }`}
                    >
                      <div className="flex flex-col items-center text-center gap-2">
                        <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${
                          businessType === 'both' ? 'bg-green-600 text-white' : 'bg-gray-100 text-gray-600'
                        }`}>
                          <div className="flex gap-1">
                            <Package size={18} />
                            <Wrench size={18} />
                          </div>
                        </div>
                        <div>
                          <p className="font-bold text-gray-900">Les deux</p>
                          <p className="text-xs text-gray-600">Produits & services</p>
                        </div>
                      </div>
                    </button>
                  </div>
                </div>

                <div className="grid md:grid-cols-2 gap-6">
                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Mot de passe *
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type={showPassword ? "text" : "password"}
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-12 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowPassword(!showPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                      >
                        {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-sm font-bold text-gray-700 mb-2">
                      Confirmer le mot de passe *
                    </label>
                    <div className="relative">
                      <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                      <input
                        type={showConfirmPassword ? "text" : "password"}
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        placeholder="••••••••"
                        className="w-full pl-12 pr-12 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                        required
                        minLength={6}
                      />
                      <button
                        type="button"
                        onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                        className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                      >
                        {showConfirmPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Navigation buttons */}
            <div className="flex gap-4 pt-4">
              {formStep > 1 && (
                <button
                  type="button"
                  onClick={handlePrevStep}
                  className="flex-1 flex items-center justify-center gap-2 py-4 rounded-xl border-2 border-gray-300 hover:border-primary text-gray-700 hover:text-primary font-bold transition-all"
                >
                  <ArrowLeft size={20} />
                  Précédent
                </button>
              )}

              {formStep < 3 ? (
                <button
                  type="button"
                  onClick={handleNextStep}
                  className="flex-1 flex items-center justify-center gap-2 bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-bold transition-all shadow-lg hover:shadow-xl"
                >
                  Suivant
                  <ArrowRight size={20} />
                </button>
              ) : (
                <button
                  type="submit"
                  disabled={loading}
                  className="flex-1 bg-primary hover:bg-primary/90 text-white py-4 rounded-xl font-bold transition-all disabled:opacity-50 disabled:cursor-not-allowed shadow-lg hover:shadow-xl"
                >
                  {loading ? (
                    <div className="flex items-center justify-center gap-2">
                      <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Inscription en cours...</span>
                    </div>
                  ) : (
                    'Créer mon compte'
                  )}
                </button>
              )}
            </div>
          </form>

          <p className="text-center text-sm text-gray-600 mt-6">
            Vous avez déjà un compte ?{' '}
            <a href="/login" className="text-primary hover:underline font-bold">
              Se connecter
            </a>
          </p>
        </div>
        </>
        )}
      </div>

      {showEmailVerifyModal && (
        <VerifyEmailModal
          email={email}
          onVerified={handleEmailVerified}
          onCancel={() => setShowEmailVerifyModal(false)}
        />
      )}

      {allowPhoneLogin && showPhoneVerifyModal && (
        <VerifyPhoneModal
          phone={phone}
          countryCode={countryCode}
          generatedOtp={generatedPhoneOtp}
          onVerified={handlePhoneVerified}
          onCancel={() => setShowPhoneVerifyModal(false)}
          onResend={handleSendPhoneOtp}
        />
      )}
    </div>
  );
}
