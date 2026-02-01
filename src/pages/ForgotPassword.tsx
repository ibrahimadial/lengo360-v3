import { useState } from 'react';
import { Mail, ArrowRight, Shield, CheckCircle2, Lock, Eye, EyeOff } from 'lucide-react';
import { supabase } from '../lib/supabase';

type Step = 'email' | 'code' | 'reset' | 'success';

export default function ForgotPassword() {
  const [step, setStep] = useState<Step>('email');
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const [generatedCode, setGeneratedCode] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const generateCode = (): string => {
    return Math.floor(100000 + Math.random() * 900000).toString();
  };

  const sendResetCode = async (emailAddress: string) => {
    const resetCode = generateCode();
    setGeneratedCode(resetCode);
    alert(`Code de réinitialisation: ${resetCode}\n(En production, ce code sera envoyé par email à ${emailAddress})`);
    return resetCode;
  };

  const handleEmailSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!email) {
      setError('Veuillez entrer votre email');
      return;
    }

    setLoading(true);
    try {
      const { data: companyData, error: companyError } = await supabase
        .from('companies')
        .select('email')
        .eq('email', email)
        .maybeSingle();

      if (companyError || !companyData) {
        throw new Error('Aucun compte associé à cet email');
      }

      await sendResetCode(email);
      setStep('code');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de l\'envoi du code');
    } finally {
      setLoading(false);
    }
  };

  const handleCodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (code !== generatedCode) {
      setError('Code de vérification incorrect');
      return;
    }

    setStep('reset');
  };

  const handleResetSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    if (!newPassword || !confirmPassword) {
      setError('Veuillez remplir tous les champs');
      return;
    }

    if (newPassword.length < 6) {
      setError('Le mot de passe doit contenir au moins 6 caractères');
      return;
    }

    if (newPassword !== confirmPassword) {
      setError('Les mots de passe ne correspondent pas');
      return;
    }

    setLoading(true);
    try {
      const { error: updateError } = await supabase.auth.updateUser({
        password: newPassword
      });

      if (updateError) throw updateError;

      setStep('success');
    } catch (err: any) {
      setError(err.message || 'Erreur lors de la réinitialisation');
    } finally {
      setLoading(false);
    }
  };

  const handleResendCode = async () => {
    setError('');
    try {
      await sendResetCode(email);
    } catch (err: any) {
      setError('Erreur lors du renvoi du code');
    }
  };

  if (step === 'success') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full text-center">
          <div className="bg-white rounded-3xl shadow-xl p-12 border-2 border-gray-100">
            <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-6">
              <CheckCircle2 className="text-green-600" size={40} />
            </div>
            <h1 className="text-3xl font-bold text-dark mb-4">
              Mot de passe modifié !
            </h1>
            <p className="text-gray-600 mb-8">
              Votre mot de passe a été réinitialisé avec succès. Vous pouvez maintenant vous connecter avec votre nouveau mot de passe.
            </p>
            <a
              href="/login"
              className="inline-flex items-center gap-2 px-8 py-4 bg-primary text-white font-bold rounded-xl hover:opacity-90 transition-all shadow-md"
            >
              Se connecter
              <ArrowRight size={20} />
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'reset') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <a href="/login" className="inline-flex items-center space-x-3 mb-6">
              <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-2xl">L</span>
              </div>
              <span className="text-3xl font-black text-dark">Lengo 360</span>
            </a>
            <h1 className="text-3xl font-bold text-dark mb-2">
              Nouveau mot de passe
            </h1>
            <p className="text-gray-600">
              Créez un mot de passe sécurisé
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8 border-2 border-gray-100">
            <form onSubmit={handleResetSubmit} className="space-y-6">
              {error && (
                <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                  <Shield size={20} />
                  {error}
                </div>
              )}

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Nouveau mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type={showNewPassword ? "text" : "password"}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                    placeholder="••••••••"
                    required
                    minLength={6}
                  />
                  <button
                    type="button"
                    onClick={() => setShowNewPassword(!showNewPassword)}
                    className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 hover:text-gray-600 transition"
                  >
                    {showNewPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </button>
                </div>
                <p className="text-xs text-gray-500 mt-1">
                  Au moins 6 caractères
                </p>
              </div>

              <div>
                <label className="block text-sm font-bold text-gray-700 mb-2">
                  Confirmer le mot de passe
                </label>
                <div className="relative">
                  <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                  <input
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    className="w-full pl-12 pr-12 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                    placeholder="••••••••"
                    required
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

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-primary text-white px-6 py-4 rounded-xl hover:opacity-90 transition font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {loading ? 'Réinitialisation...' : 'Réinitialiser le mot de passe'}
                <ArrowRight size={24} />
              </button>
            </form>
          </div>

          <div className="mt-6 text-center">
            <a href="/login" className="text-gray-600 hover:text-primary transition font-semibold">
              ← Retour à la connexion
            </a>
          </div>
        </div>
      </div>
    );
  }

  if (step === 'code') {
    return (
      <div className="min-h-screen bg-white flex items-center justify-center px-4">
        <div className="max-w-md w-full">
          <div className="text-center mb-8">
            <a href="/login" className="inline-flex items-center space-x-3 mb-6">
              <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-lg">
                <span className="text-white font-black text-2xl">L</span>
              </div>
              <span className="text-3xl font-black text-dark">Lengo 360</span>
            </a>
            <h1 className="text-3xl font-bold text-dark mb-2">
              Code de vérification
            </h1>
            <p className="text-gray-600">
              Un code a été envoyé à votre email
            </p>
          </div>

          <div className="bg-white rounded-3xl shadow-xl p-8 border-2 border-gray-100">
            <form onSubmit={handleCodeSubmit} className="space-y-6">
              <div className="text-center mb-6">
                <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center mx-auto mb-4">
                  <Mail className="text-primary" size={32} />
                </div>
                <p className="text-sm text-gray-600">
                  Code envoyé par email à
                </p>
                <p className="font-bold text-dark mt-1">{email}</p>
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
                  value={code}
                  onChange={(e) => setCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000000"
                  className="w-full px-4 py-4 rounded-xl border-2 border-primary focus:ring-4 focus:ring-primary/10 outline-none transition text-center text-2xl font-bold tracking-widest"
                  maxLength={6}
                  autoFocus
                  required
                />
              </div>

              <button
                type="submit"
                disabled={code.length !== 6}
                className="w-full bg-primary text-white px-6 py-4 rounded-xl hover:opacity-90 transition font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
              >
                Vérifier le code
                <ArrowRight size={24} />
              </button>

              <div className="text-center">
                <button
                  type="button"
                  onClick={handleResendCode}
                  className="text-sm font-semibold text-primary hover:underline"
                >
                  Renvoyer le code
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  setStep('email');
                  setCode('');
                  setError('');
                }}
                className="w-full text-gray-600 hover:text-dark transition text-sm font-semibold"
              >
                ← Changer l'email
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white flex items-center justify-center px-4">
      <div className="max-w-md w-full">
        <div className="text-center mb-8">
          <a href="/login" className="inline-flex items-center space-x-3 mb-6">
            <div className="w-14 h-14 bg-primary rounded-xl flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-2xl">L</span>
            </div>
            <span className="text-3xl font-black text-dark">Lengo 360</span>
          </a>
          <h1 className="text-3xl font-bold text-dark mb-2">
            Mot de passe oublié ?
          </h1>
          <p className="text-gray-600">
            Entrez votre email pour recevoir un code de réinitialisation
          </p>
        </div>

        <div className="bg-white rounded-3xl shadow-xl p-8 border-2 border-gray-100">
          <form onSubmit={handleEmailSubmit} className="space-y-6">
            {error && (
              <div className="bg-red-50 border-2 border-red-200 text-red-700 px-4 py-3 rounded-xl text-sm flex items-center gap-2">
                <Shield size={20} />
                {error}
              </div>
            )}

            <div>
              <label className="block text-sm font-bold text-gray-700 mb-2">
                Email professionnel
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400" size={20} />
                <input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full pl-12 pr-4 py-3.5 rounded-xl border-2 border-gray-300 focus:border-primary focus:ring-4 focus:ring-primary/10 outline-none transition"
                  placeholder="contact@votreentreprise.com"
                  required
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-primary text-white px-6 py-4 rounded-xl hover:opacity-90 transition font-bold text-lg flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {loading ? 'Envoi...' : 'Envoyer le code'}
              <ArrowRight size={24} />
            </button>
          </form>
        </div>

        <div className="mt-6 text-center">
          <a href="/login" className="text-gray-600 hover:text-primary transition font-semibold">
            ← Retour à la connexion
          </a>
        </div>
      </div>
    </div>
  );
}
