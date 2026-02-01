import { useState, useEffect } from 'react';
import { AlertCircle, CreditCard, Clock, X } from 'lucide-react';
import { useSubscription } from '../../hooks/useSubscription';
import { useNavigate } from '../../hooks/useNavigate';
import UpgradePlansModal from './UpgradePlansModal';

export default function TrialExpiredBanner() {
  const { subscription } = useSubscription();
  const navigate = useNavigate();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const dismissed = sessionStorage.getItem('trialExpiredBannerDismissed');
    if (dismissed === 'true') {
      setIsVisible(false);
    }
  }, []);

  if (!subscription.isTrialExpired && subscription.status !== 'expired') {
    return null;
  }

  if (!isVisible) {
    return null;
  }

  const handlePayNow = () => {
    setShowUpgradeModal(true);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem('trialExpiredBannerDismissed', 'true');
  };

  return (
    <>
      <div className="bg-gradient-to-r from-red-500 to-orange-500 text-white shadow-lg">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertCircle className="text-white" size={24} />
              </div>
              <div>
                <h3 className="font-bold text-lg">Essai gratuit expiré</h3>
                <p className="text-white/90 text-sm">
                  Votre période d'essai est terminée. Abonnez-vous pour continuer à profiter de toutes les fonctionnalités.
                </p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handlePayNow}
                className="flex items-center gap-2 px-6 py-3 bg-white text-orange-600 rounded-lg font-bold hover:bg-gray-100 transition-all duration-300 shadow-lg hover:shadow-xl hover:scale-105"
              >
                <CreditCard size={20} />
                Payer maintenant
              </button>
              <button
                onClick={handleDismiss}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                aria-label="Fermer"
              >
                <X size={20} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <UpgradePlansModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        currentPlanName={subscription.plan}
      />
    </>
  );
}

export function TrialCountdownBanner() {
  const { subscription } = useSubscription();
  const [showUpgradeModal, setShowUpgradeModal] = useState(false);
  const [isVisible, setIsVisible] = useState(true);

  useEffect(() => {
    const dismissed = sessionStorage.getItem('trialCountdownBannerDismissed');
    if (dismissed === 'true') {
      setIsVisible(false);
    }
  }, []);

  if (subscription.status !== 'trial' || subscription.isTrialExpired || subscription.daysRemaining === null) {
    return null;
  }

  if (!isVisible) {
    return null;
  }

  const handleUpgrade = () => {
    setShowUpgradeModal(true);
  };

  const handleDismiss = () => {
    setIsVisible(false);
    sessionStorage.setItem('trialCountdownBannerDismissed', 'true');
  };

  return (
    <>
      <div className="bg-gradient-to-r from-blue-500 to-primary text-white shadow-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-3">
          <div className="flex items-center justify-between flex-wrap gap-4">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 bg-white/20 rounded-full flex items-center justify-center flex-shrink-0">
                <Clock className="text-white" size={18} />
              </div>
              <p className="text-white/95 text-sm font-medium">
                <span className="font-bold">Essai gratuit : {subscription.daysRemaining} jour{subscription.daysRemaining > 1 ? 's' : ''} restant{subscription.daysRemaining > 1 ? 's' : ''}</span>
                {' · '}Profitez de toutes les fonctionnalités sans limite
              </p>
            </div>
            <div className="flex items-center gap-2">
              <button
                onClick={handleUpgrade}
                className="flex items-center gap-2 px-4 py-2 bg-white text-primary rounded-lg font-semibold hover:bg-gray-100 transition-all duration-300 text-sm"
              >
                Passer au premium
              </button>
              <button
                onClick={handleDismiss}
                className="p-2 hover:bg-white/20 rounded-lg transition-colors"
                aria-label="Fermer"
              >
                <X size={20} className="text-white" />
              </button>
            </div>
          </div>
        </div>
      </div>

      <UpgradePlansModal
        isOpen={showUpgradeModal}
        onClose={() => setShowUpgradeModal(false)}
        currentPlanName={subscription.plan}
      />
    </>
  );
}
