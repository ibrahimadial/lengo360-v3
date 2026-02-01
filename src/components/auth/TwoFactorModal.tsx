import { useState, useEffect, useRef } from 'react';
import { Shield, X, AlertCircle, Loader, Mail } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface TwoFactorModalProps {
  userId: string;
  userEmail: string;
  onVerified: () => void;
  onCancel: () => void;
}

export default function TwoFactorModal({ userId, userEmail, onVerified, onCancel }: TwoFactorModalProps) {
  const [code, setCode] = useState(['', '', '', '', '', '']);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [sendingCode, setSendingCode] = useState(false);
  const [codeSent, setCodeSent] = useState(false);
  const [countdown, setCountdown] = useState(15 * 60);
  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  useEffect(() => {
    sendVerificationCode();
  }, []);

  useEffect(() => {
    if (codeSent && countdown > 0) {
      const timer = setInterval(() => {
        setCountdown(prev => prev - 1);
      }, 1000);
      return () => clearInterval(timer);
    }
  }, [codeSent, countdown]);

  const sendVerificationCode = async () => {
    try {
      setSendingCode(true);
      setError('');

      const { data, error: rpcError } = await supabase.rpc('generate_2fa_code', {
        p_user_id: userId,
        p_ip_address: null,
        p_user_agent: navigator.userAgent
      });

      if (rpcError) throw rpcError;

      const verificationCode = data;

      const { error: emailError } = await supabase.functions.invoke('send-otp-email', {
        body: {
          email: userEmail,
          otp_code: verificationCode,
          type: '2fa'
        }
      });

      if (emailError) throw emailError;

      setCodeSent(true);
      setCountdown(15 * 60);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError('Erreur lors de l\'envoi du code. Veuillez réessayer.');
    } finally {
      setSendingCode(false);
    }
  };

  const handleChange = (index: number, value: string) => {
    if (!/^\d*$/.test(value)) return;

    const newCode = [...code];
    newCode[index] = value;
    setCode(newCode);
    setError('');

    if (value && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }

    if (newCode.every(digit => digit !== '') && newCode.join('').length === 6) {
      verifyCode(newCode.join(''));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Backspace' && !code[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent) => {
    e.preventDefault();
    const pastedData = e.clipboardData.getData('text').trim();

    if (!/^\d{6}$/.test(pastedData)) {
      setError('Le code doit contenir 6 chiffres');
      return;
    }

    const digits = pastedData.split('');
    setCode(digits);
    verifyCode(pastedData);
  };

  const verifyCode = async (codeToVerify: string) => {
    try {
      setLoading(true);
      setError('');

      const { data, error: rpcError } = await supabase.rpc('verify_2fa_code', {
        p_user_id: userId,
        p_code: codeToVerify
      });

      if (rpcError) throw rpcError;

      if (data === true) {
        onVerified();
      } else {
        setError('Code invalide ou expiré. Veuillez réessayer.');
        setCode(['', '', '', '', '', '']);
        inputRefs.current[0]?.focus();
      }
    } catch (err) {
      setError('Erreur lors de la vérification. Veuillez réessayer.');
      setCode(['', '', '', '', '', '']);
      inputRefs.current[0]?.focus();
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6 relative">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition-colors"
        >
          <X size={24} />
        </button>

        <div className="text-center mb-6">
          <div className="inline-flex items-center justify-center w-16 h-16 bg-blue-100 rounded-full mb-4">
            <Shield className="text-blue-600" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Vérification de sécurité
          </h2>
          <p className="text-gray-600">
            Un code de vérification à 6 chiffres a été envoyé à
          </p>
          <p className="font-semibold text-gray-900 mt-1">{userEmail}</p>
        </div>

        {sendingCode ? (
          <div className="flex items-center justify-center py-8">
            <Loader className="animate-spin text-blue-600 mr-3" size={24} />
            <span className="text-gray-600">Envoi du code en cours...</span>
          </div>
        ) : (
          <>
            <div className="mb-6">
              <label className="block text-sm font-medium text-gray-700 mb-3 text-center">
                Entrez le code de vérification
              </label>
              <div className="flex justify-center gap-2" onPaste={handlePaste}>
                {code.map((digit, index) => (
                  <input
                    key={index}
                    ref={el => inputRefs.current[index] = el}
                    type="text"
                    maxLength={1}
                    value={digit}
                    onChange={(e) => handleChange(index, e.target.value)}
                    onKeyDown={(e) => handleKeyDown(index, e)}
                    disabled={loading}
                    className={`w-12 h-14 text-center text-2xl font-bold border-2 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors ${
                      error
                        ? 'border-red-500 bg-red-50'
                        : 'border-gray-300 hover:border-gray-400'
                    } ${loading ? 'opacity-50 cursor-not-allowed' : ''}`}
                  />
                ))}
              </div>
            </div>

            {error && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-start gap-2">
                <AlertCircle className="text-red-600 flex-shrink-0 mt-0.5" size={20} />
                <p className="text-sm text-red-600">{error}</p>
              </div>
            )}

            {codeSent && countdown > 0 && (
              <div className="mb-4 p-3 bg-blue-50 border border-blue-200 rounded-lg text-center">
                <p className="text-sm text-blue-600">
                  Le code expire dans <span className="font-bold">{formatTime(countdown)}</span>
                </p>
              </div>
            )}

            {loading && (
              <div className="mb-4 flex items-center justify-center gap-2 text-blue-600">
                <Loader className="animate-spin" size={20} />
                <span>Vérification en cours...</span>
              </div>
            )}

            <div className="flex flex-col gap-3">
              <button
                onClick={() => {
                  if (code.every(digit => digit !== '')) {
                    verifyCode(code.join(''));
                  }
                }}
                disabled={loading || code.some(digit => digit === '')}
                className="w-full bg-blue-600 text-white py-3 px-4 rounded-lg font-semibold hover:bg-blue-700 disabled:bg-gray-300 disabled:cursor-not-allowed transition-colors"
              >
                {loading ? 'Vérification...' : 'Vérifier le code'}
              </button>

              <button
                onClick={sendVerificationCode}
                disabled={sendingCode || countdown > 13 * 60}
                className="w-full flex items-center justify-center gap-2 text-blue-600 py-2 px-4 rounded-lg font-medium hover:bg-blue-50 disabled:text-gray-400 disabled:cursor-not-allowed transition-colors"
              >
                <Mail size={20} />
                {sendingCode ? 'Envoi en cours...' : 'Renvoyer le code'}
              </button>
            </div>

            <div className="mt-6 text-center">
              <p className="text-xs text-gray-500">
                Cette vérification est valable pour 7 jours
              </p>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
