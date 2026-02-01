import { useState, useEffect } from 'react';
import { X, Smartphone, Shield, Check } from 'lucide-react';

interface VerifyPhoneModalProps {
  phone: string;
  countryCode: string;
  generatedOtp: string;
  onVerified: () => void;
  onCancel: () => void;
  onResend: () => void;
}

export default function VerifyPhoneModal({
  phone,
  countryCode,
  generatedOtp,
  onVerified,
  onCancel,
  onResend
}: VerifyPhoneModalProps) {
  const [otp, setOtp] = useState('');
  const [error, setError] = useState('');
  const [timeLeft, setTimeLeft] = useState(60);
  const [canResend, setCanResend] = useState(false);

  useEffect(() => {
    const timer = setInterval(() => {
      setTimeLeft((prev) => {
        if (prev <= 1) {
          setCanResend(true);
          clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(timer);
  }, []);

  const handleVerify = () => {
    if (otp === generatedOtp) {
      onVerified();
    } else {
      setError('Code SMS incorrect. Veuillez vérifier et réessayer.');
    }
  };

  const handleResend = () => {
    setTimeLeft(60);
    setCanResend(false);
    setOtp('');
    setError('');
    onResend();
  };

  const formatTime = (seconds: number) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-md w-full p-8 relative">
        <button
          onClick={onCancel}
          className="absolute top-4 right-4 text-gray-400 hover:text-gray-600 transition"
        >
          <X size={24} />
        </button>

        <div className="text-center mb-6">
          <div className="w-16 h-16 bg-gradient-to-br from-orange-500 to-orange-600 rounded-full flex items-center justify-center mx-auto mb-4">
            <Smartphone className="text-white" size={32} />
          </div>
          <h2 className="text-2xl font-bold text-gray-900 mb-2">
            Vérification du téléphone
          </h2>
          <p className="text-gray-600">
            Entrez le code à 6 chiffres envoyé au
          </p>
          <p className="font-bold text-gray-900 mt-1">
            {countryCode} {phone}
          </p>
        </div>

        {error && (
          <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg flex items-center gap-2 text-red-700 text-sm">
            <Shield size={16} />
            {error}
          </div>
        )}

        <div className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-gray-700 mb-2">
              Code de vérification
            </label>
            <input
              type="text"
              value={otp}
              onChange={(e) => {
                const value = e.target.value.replace(/\D/g, '').slice(0, 6);
                setOtp(value);
                setError('');
              }}
              placeholder="000000"
              className="w-full px-4 py-3 text-center text-2xl font-bold tracking-widest rounded-xl border-2 border-gray-300 focus:border-orange-500 focus:ring-4 focus:ring-orange-500/10 outline-none transition"
              maxLength={6}
              autoFocus
            />
          </div>

          <div className="flex items-center justify-between text-sm">
            <span className="text-gray-600">
              {timeLeft > 0 ? (
                <>Code expire dans {formatTime(timeLeft)}</>
              ) : (
                <span className="text-red-600 font-semibold">Code expiré</span>
              )}
            </span>
            {canResend ? (
              <button
                onClick={handleResend}
                className="text-orange-600 hover:text-orange-700 font-semibold hover:underline"
              >
                Renvoyer le code
              </button>
            ) : (
              <span className="text-gray-400">Renvoyer ({formatTime(timeLeft)})</span>
            )}
          </div>

          <button
            onClick={handleVerify}
            disabled={otp.length !== 6}
            className="w-full bg-gradient-to-r from-orange-500 to-orange-600 text-white py-3 rounded-xl font-semibold hover:from-orange-600 hover:to-orange-700 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 shadow-lg shadow-orange-500/30"
          >
            <Check size={20} />
            Vérifier le code
          </button>
        </div>

        <div className="mt-6 p-4 bg-blue-50 rounded-xl">
          <p className="text-xs text-blue-800 text-center">
            Vous n'avez pas reçu le code ? Vérifiez votre numéro de téléphone et assurez-vous que votre téléphone peut recevoir des SMS.
          </p>
        </div>
      </div>
    </div>
  );
}
