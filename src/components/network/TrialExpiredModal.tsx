import { useState } from 'react';
import { AlertTriangle, CreditCard, Lock, Sparkles, Check } from 'lucide-react';
import UpgradePlansModal from './UpgradePlansModal';

interface TrialExpiredModalProps {
  isOpen: boolean;
}

export default function TrialExpiredModal({ isOpen }: TrialExpiredModalProps) {
  const [showPlansModal, setShowPlansModal] = useState(false);

  if (!isOpen) return null;

  const handleUpgrade = () => {
    setShowPlansModal(true);
  };

  return (
    <div className="fixed inset-0 bg-black/80 backdrop-blur-sm z-[9999] flex items-center justify-center p-2 animate-fadeIn overflow-y-auto">
      <div className="bg-white rounded-lg max-w-md w-full shadow-2xl overflow-hidden my-2 max-h-[95vh] flex flex-col">
        <div className="relative bg-gradient-to-r from-red-500 to-orange-500 p-3 text-white text-center flex-shrink-0">
          <div className="w-10 h-10 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-1.5">
            <Lock size={18} />
          </div>
          <h2 className="text-base font-bold mb-0.5">Essai gratuit expiré</h2>
          <p className="text-xs text-white/90">Votre période d'essai est terminée</p>
        </div>

        <div className="p-3 overflow-y-auto flex-1">
          <div className="bg-orange-50 border border-orange-200 rounded-md p-2 mb-2.5">
            <div className="flex items-start gap-2">
              <div className="w-6 h-6 rounded-md bg-orange-500 flex items-center justify-center flex-shrink-0">
                <AlertTriangle className="text-white w-3.5 h-3.5" />
              </div>
              <div className="flex-1">
                <h3 className="font-semibold text-orange-900 mb-0.5 text-xs">Accès limité</h3>
                <p className="text-orange-800 text-[10px] leading-tight">
                  Souscrivez pour continuer. Vos données sont sauvegardées.
                </p>
              </div>
            </div>
          </div>

          <div className="mb-2.5">
            <div className="flex items-center gap-1 mb-1.5">
              <Sparkles className="text-primary w-3.5 h-3.5" />
              <h3 className="font-bold text-dark text-xs">Avantages</h3>
            </div>

            <div className="space-y-1.5">
              {[
                'Accès illimité',
                'Gestion complète',
                'Support 24/7',
                'Mises à jour gratuites',
                'Données sécurisées',
                'Rapports avancés'
              ].map((benefit, index) => (
                <div key={index} className="flex items-center gap-1.5 bg-gray-50 p-1.5 rounded border border-gray-100">
                  <div className="w-3.5 h-3.5 rounded-full bg-green-500 flex items-center justify-center flex-shrink-0">
                    <Check className="w-2 h-2 text-white" strokeWidth={3} />
                  </div>
                  <span className="text-gray-700 text-[10px] leading-tight font-medium">{benefit}</span>
                </div>
              ))}
            </div>
          </div>

          <button
            onClick={handleUpgrade}
            className="w-full mt-2.5 py-2 text-white rounded-md font-bold text-xs hover:shadow-lg transition-all flex items-center justify-center gap-1.5 shadow-md hover:opacity-90"
            style={{ backgroundColor: '#2362B0' }}
          >
            <CreditCard size={14} />
            Choisir mon abonnement
            <Sparkles size={14} />
          </button>

          <div className="mt-2 p-2 bg-blue-50 rounded-md border border-blue-100">
            <p className="text-center text-gray-600 text-[10px] leading-tight">
              <span className="font-semibold text-gray-800">Questions ?</span> Contactez{' '}
              <a href="mailto:support@lengo360.com" className="text-primary font-semibold hover:underline">
                support@lengo360.com
              </a>
            </p>
          </div>
        </div>
      </div>

      <UpgradePlansModal
        isOpen={showPlansModal}
        onClose={() => setShowPlansModal(false)}
      />
    </div>
  );
}
