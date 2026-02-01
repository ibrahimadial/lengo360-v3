import React, { useState, useEffect } from 'react';
import { X, Mail, CheckCircle, AlertCircle, Loader } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface VerifyEmailModalProps {
  email: string;
  onVerified: () => void;
  onCancel: () => void;
}

export default function VerifyEmailModal({ email, onVerified, onCancel }: VerifyEmailModalProps) {
  const [otp, setOtp] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState(false);
  const [timeLeft, setTimeLeft] = useState(60);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 0) {
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleOtpChange = (index: number, value: string) => {
    if (value.length > 1) {
      value = value[0];
    }

    if (!/^\d*$/.test(value)) {
      return;
    }

    const newOtp = [...otp];
    newOtp[index] = value;
    setOtp(newOtp);

    if (value && index < 5) {
      const nextInput = document.getElementById(`otp-${index + 1}`);
      nextInput?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent) => {
    if (e.key === 'Backspace' && !otp[index] && index > 0) {
      const prevInput = document.getElementById(`otp-${index - 1}`);
      prevInput?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').slice(0, 6);

    if (!/^\d+$/.test(pastedData)) {
      return;
    }

    const newOtp = [...otp];
    for (let i = 0; i < pastedData.length && i < 6; i++) {
      newOtp[i] = pastedData[i];
    }
    setOtp(newOtp);

    const lastIndex = Math.min(pastedData.length, 5);
    const lastInput = document.getElementById(`otp-${lastIndex}`);
    lastInput?.focus();
  };

  const verifyOtp = async () => {
    const otpCode = otp.join('');

    if (otpCode.length !== 6) {
      setError('Veuillez entrer les 6 chiffres du code');
      return;
    }

    setLoading(true);
    setError('');

    try {
      // Utiliser la fonction SQL pour marquer comme vérifié
      const { data: verificationResult, error: verifyError } = await supabase
        .rpc('mark_email_verified', {
          p_email: email.toLowerCase(),
          p_code: otpCode
        });

      if (verifyError) {
        throw new Error('Erreur lors de la vérification');
      }

      if (!verificationResult) {
        // Incrémenter le compteur de tentatives
        const { data: currentVerification } = await supabase
          .from('email_verifications')
          .select('id, attempts')
          .eq('email', email)
          .eq('status', 'pending')
          .gt('expires_at', new Date().toISOString())
          .order('created_at', { ascending: false })
          .limit(1)
          .maybeSingle();

        if (currentVerification) {
          const { error: updateError } = await supabase
            .from('email_verifications')
            .update({ attempts: (currentVerification.attempts || 0) + 1 })
            .eq('id', currentVerification.id);

          if (updateError) {
          }

          if ((currentVerification.attempts || 0) >= 4) {
            setError('Trop de tentatives. Veuillez demander un nouveau code.');
            return;
          }
        }

        setError('Code incorrect ou expiré');
        setOtp(['', '', '', '', '', '']);
        const firstInput = document.getElementById('otp-0');
        firstInput?.focus();
        return;
      }

      setSuccess(true);
      setTimeout(() => {
        onVerified();
      }, 1500);
    } catch (error: any) {
      setError(error.message || 'Erreur lors de la vérification');
    } finally {
      setLoading(false);
    }
  };

  const resendOtp = async () => {
    setResending(true);
    setError('');

    try {
      const apiUrl = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/send-otp-email`;
      const response = await fetch(apiUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`
        },
        body: JSON.stringify({ email, resend: true })
      });

      const result = await response.json();

      if (!result.success) {
        throw new Error(result.error || 'Erreur lors du renvoi');
      }

      setTimeLeft(60);
      setOtp(['', '', '', '', '', '']);
      const firstInput = document.getElementById('otp-0');
      firstInput?.focus();
    } catch (error: any) {
      setError(error.message || 'Erreur lors du renvoi du code');
    } finally {
      setResending(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  if (success) {
    return (
      <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
        <div className="bg-white rounded-lg shadow-xl max-w-md w-full p-8 text-center">
          <div className="mb-4 flex justify-center">
            <CheckCircle className="h-16 w-16 text-green-500" />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Email vérifié !
          </h2>
          <p className="text-gray-600">
            Votre adresse email a été vérifiée avec succès.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-lg shadow-xl max-w-md w-full">
        <div className="p-6 border-b border-gray-200">
          <div className="flex items-center justify-between">
            <div className="flex items-center space-x-3">
              <div className="bg-blue-100 p-2 rounded-lg">
                <Mail className="h-6 w-6 text-blue-600" />
              </div>
              <h2 className="text-xl font-semibold text-gray-900">
                Vérification de l'email
              </h2>
            </div>
            <button
              onClick={onCancel}
              className="text-gray-400 hover:text-gray-600"
            >
              <X className="h-5 w-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          <p className="text-gray-600 mb-6 text-center">
            Un code à 6 chiffres a été envoyé à<br />
            <strong>{email}</strong>
          </p>

          <div className="mb-6">
            <div className="flex justify-center space-x-2 mb-4">
              {otp.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-${index}`}
                  type="text"
                  maxLength={1}
                  value={digit}
                  onChange={(e) => handleOtpChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={index === 0 ? handlePaste : undefined}
                  className="w-12 h-14 text-center text-2xl font-semibold border-2 border-gray-300 rounded-lg focus:border-blue-500 focus:ring-2 focus:ring-blue-200 outline-none transition-all"
                  disabled={loading || success}
                />
              ))}
            </div>

            {error && (
              <div className="flex items-center space-x-2 text-red-600 text-sm bg-red-50 p-3 rounded-lg">
                <AlertCircle className="h-4 w-4 flex-shrink-0" />
                <span>{error}</span>
              </div>
            )}
          </div>

          <div className="mb-4 text-center text-sm text-gray-600">
            Code expire dans: <strong className="text-gray-900">{formatTime(timeLeft)}</strong>
          </div>

          <button
            onClick={verifyOtp}
            disabled={loading || otp.some(d => !d) || success}
            className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors flex items-center justify-center space-x-2"
          >
            {loading ? (
              <>
                <Loader className="h-5 w-5 animate-spin" />
                <span>Vérification...</span>
              </>
            ) : (
              <span>Vérifier le code</span>
            )}
          </button>

          <div className="mt-4 text-center">
            <button
              onClick={resendOtp}
              disabled={resending || timeLeft > 0}
              className="text-blue-600 hover:text-blue-700 text-sm font-medium disabled:text-gray-400 disabled:cursor-not-allowed"
            >
              {resending ? 'Envoi en cours...' : timeLeft > 0 ? `Renvoyer dans ${timeLeft}s` : 'Renvoyer le code'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
