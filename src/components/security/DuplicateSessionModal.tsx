import { useEffect, useState } from 'react';
import { AlertTriangle, LogOut, RefreshCw } from 'lucide-react';

interface DuplicateSessionModalProps {
  browserInfo: string;
  onDisconnect: () => void;
  onRetry: () => Promise<boolean>;
}

export default function DuplicateSessionModal({ browserInfo, onDisconnect, onRetry }: DuplicateSessionModalProps) {
  const [isChecking, setIsChecking] = useState(false);
  const [countdown, setCountdown] = useState(5);

  useEffect(() => {
    let intervalId: NodeJS.Timeout;

    const checkSession = async () => {
      try {
        const isAvailable = await onRetry();
        if (isAvailable) {
          clearInterval(intervalId);
        }
      } catch (error) {
      }
    };

    intervalId = setInterval(checkSession, 5000);

    return () => {
      if (intervalId) {
        clearInterval(intervalId);
      }
    };
  }, [onRetry]);

  useEffect(() => {
    const countdownInterval = setInterval(() => {
      setCountdown(prev => {
        if (prev <= 1) {
          return 5;
        }
        return prev - 1;
      });
    }, 1000);

    return () => clearInterval(countdownInterval);
  }, []);

  const handleRetry = async () => {
    setIsChecking(true);
    const isAvailable = await onRetry();
    if (!isAvailable) {
      setCountdown(5);
    }
    setIsChecking(false);
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 flex items-center justify-center z-[9999] p-4">
      <div className="bg-white rounded-lg shadow-2xl max-w-md w-full p-6 animate-scale-in">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-red-100 rounded-full">
            <AlertTriangle className="text-red-600" size={28} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Connexion multiple détectée</h2>
            <p className="text-sm text-gray-600">Accès refusé</p>
          </div>
        </div>

        <div className="bg-red-50 border-2 border-red-200 rounded-lg p-5 mb-6">
          <div className="space-y-3 text-sm text-red-900">
            <p className="font-semibold text-base">
              Vous êtes déjà connecté sur un autre navigateur
            </p>
            <p>
              Pour des raisons de sécurité, une seule session active est autorisée par compte.
            </p>
            <div className="bg-white rounded-md p-3 mt-3">
              <p className="text-xs text-gray-600 mb-1">Session active détectée sur :</p>
              <p className="font-mono text-sm text-gray-900">{browserInfo}</p>
            </div>
            <p className="font-semibold mt-3">
              Veuillez vous déconnecter de l'autre session avant de continuer.
            </p>
          </div>
        </div>

        <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 mb-4 text-center">
          <p className="text-xs text-blue-800">
            Vérification automatique dans <span className="font-bold">{countdown}s</span>
          </p>
        </div>

        <div className="space-y-3">
          <button
            onClick={handleRetry}
            disabled={isChecking}
            className="w-full px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors font-semibold flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
          >
            <RefreshCw size={20} className={isChecking ? 'animate-spin' : ''} />
            {isChecking ? 'Vérification...' : 'Réessayer maintenant'}
          </button>

          <button
            onClick={onDisconnect}
            className="w-full px-4 py-3 bg-red-600 text-white rounded-lg hover:bg-red-700 transition-colors font-semibold flex items-center justify-center gap-2"
          >
            <LogOut size={20} />
            Me déconnecter
          </button>

          <p className="text-xs text-center text-gray-500">
            Si vous pensez que c'est une erreur, contactez le support technique
          </p>
        </div>
      </div>
    </div>
  );
}
