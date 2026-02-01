import { useState } from 'react';
import { X, BookOpen, Video, Lightbulb, CheckCircle, ArrowRight, Sparkles } from 'lucide-react';

interface WelcomeModalProps {
  onClose: () => void;
  onGoToGuides: () => void;
}

export default function WelcomeModal({ onClose, onGoToGuides }: WelcomeModalProps) {
  const [currentStep, setCurrentStep] = useState(0);

  const steps = [
    {
      title: 'Bienvenue sur Lengo360',
      icon: Sparkles,
      iconColor: 'text-blue-600',
      iconBg: 'bg-blue-100',
      gradient: 'from-blue-600 to-cyan-600',
      description: 'Votre plateforme de gestion d\'entreprise tout-en-un',
      content: (
        <div className="space-y-4">
          <p className="text-gray-700 leading-relaxed">
            Lengo360 est conçu pour simplifier la gestion de votre entreprise en regroupant tous vos outils essentiels en une seule plateforme intuitive.
          </p>
          <div className="grid grid-cols-2 gap-3 mt-6">
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle size={20} className="text-blue-600" />
                <h4 className="font-semibold text-gray-900">Gestion Clients</h4>
              </div>
              <p className="text-sm text-gray-600">Suivez vos clients et prospects</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle size={20} className="text-green-600" />
                <h4 className="font-semibold text-gray-900">Facturation</h4>
              </div>
              <p className="text-sm text-gray-600">Créez devis et factures</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle size={20} className="text-purple-600" />
                <h4 className="font-semibold text-gray-900">Comptabilité</h4>
              </div>
              <p className="text-sm text-gray-600">Gérez vos finances</p>
            </div>
            <div className="bg-gradient-to-br from-amber-50 to-orange-50 rounded-lg p-4 border border-amber-200">
              <div className="flex items-center gap-2 mb-2">
                <CheckCircle size={20} className="text-amber-600" />
                <h4 className="font-semibold text-gray-900">CRM & Plus</h4>
              </div>
              <p className="text-sm text-gray-600">Développez votre activité</p>
            </div>
          </div>
        </div>
      )
    },
    {
      title: 'Commencez par le Guide',
      icon: BookOpen,
      iconColor: 'text-green-600',
      iconBg: 'bg-green-100',
      gradient: 'from-green-600 to-emerald-600',
      description: 'Apprenez à maîtriser toutes les fonctionnalités',
      content: (
        <div className="space-y-4">
          <p className="text-gray-700 leading-relaxed">
            Notre <strong>Guide d'utilisation Lengo360</strong> vous accompagne pas à pas dans la découverte de la plateforme.
          </p>
          <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-xl p-6 border border-green-200">
            <div className="flex items-start gap-4 mb-4">
              <div className="p-3 bg-green-100 rounded-lg flex-shrink-0">
                <BookOpen size={24} className="text-green-600" />
              </div>
              <div>
                <h4 className="font-bold text-gray-900 mb-2">Ce que vous trouverez :</h4>
                <ul className="space-y-2">
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">Tutoriels détaillés pour chaque module</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">Vidéos explicatives pour une compréhension rapide</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">Conseils pratiques pour optimiser votre utilisation</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle size={18} className="text-green-600 mt-0.5 flex-shrink-0" />
                    <span className="text-gray-700">Astuces pour gagner du temps au quotidien</span>
                  </li>
                </ul>
              </div>
            </div>
          </div>
          <div className="bg-blue-50 rounded-lg p-4 border border-blue-200 flex items-start gap-3">
            <Lightbulb size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700">
              <strong>Conseil :</strong> Prenez quelques minutes pour parcourir les sections qui correspondent à vos besoins prioritaires.
            </p>
          </div>
        </div>
      )
    },
    {
      title: 'Ressources à Votre Disposition',
      icon: Video,
      iconColor: 'text-purple-600',
      iconBg: 'bg-purple-100',
      gradient: 'from-purple-600 to-pink-600',
      description: 'Documentation, vidéos et support',
      content: (
        <div className="space-y-4">
          <p className="text-gray-700 leading-relaxed">
            Accédez à toutes les ressources dont vous avez besoin depuis le menu <strong>Ressources</strong> dans le tableau de bord.
          </p>
          <div className="grid gap-4">
            <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-lg p-4 border border-blue-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-blue-100 rounded-lg">
                  <BookOpen size={20} className="text-blue-600" />
                </div>
                <h4 className="font-semibold text-gray-900">Guide d'utilisation</h4>
              </div>
              <p className="text-sm text-gray-600">Documentation complète avec tutoriels et vidéos</p>
            </div>
            <div className="bg-gradient-to-br from-green-50 to-emerald-50 rounded-lg p-4 border border-green-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-green-100 rounded-lg">
                  <Lightbulb size={20} className="text-green-600" />
                </div>
                <h4 className="font-semibold text-gray-900">Astuces & Conseils</h4>
              </div>
              <p className="text-sm text-gray-600">Bonnes pratiques pour optimiser votre gestion</p>
            </div>
            <div className="bg-gradient-to-br from-purple-50 to-pink-50 rounded-lg p-4 border border-purple-200">
              <div className="flex items-center gap-3 mb-2">
                <div className="p-2 bg-purple-100 rounded-lg">
                  <Video size={20} className="text-purple-600" />
                </div>
                <h4 className="font-semibold text-gray-900">Vidéos Tutoriels</h4>
              </div>
              <p className="text-sm text-gray-600">Apprenez visuellement avec nos guides vidéo</p>
            </div>
          </div>
          <div className="bg-amber-50 rounded-lg p-4 border border-amber-200 flex items-start gap-3">
            <Sparkles size={20} className="text-amber-600 mt-0.5 flex-shrink-0" />
            <p className="text-sm text-gray-700">
              <strong>Astuce :</strong> Vous pouvez accéder aux ressources à tout moment depuis le menu principal.
            </p>
          </div>
        </div>
      )
    }
  ];

  const currentStepData = steps[currentStep];
  const Icon = currentStepData.icon;
  const isLastStep = currentStep === steps.length - 1;

  const handleNext = () => {
    if (isLastStep) {
      onGoToGuides();
    } else {
      setCurrentStep(currentStep + 1);
    }
  };

  const handleSkip = () => {
    onClose();
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden animate-scale-in">
        <div className={`bg-gradient-to-r ${currentStepData.gradient} p-8 text-white relative overflow-hidden`}>
          <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -mr-32 -mt-32" />
          <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-10 rounded-full -ml-24 -mb-24" />

          <button
            onClick={handleSkip}
            className="absolute top-4 right-4 p-2 hover:bg-white hover:bg-opacity-20 rounded-lg transition-colors z-10"
          >
            <X size={24} />
          </button>

          <div className="relative z-10">
            <div className={`w-16 h-16 ${currentStepData.iconBg} bg-opacity-20 backdrop-blur-sm rounded-2xl flex items-center justify-center mb-4`}>
              <Icon size={32} className="text-white" />
            </div>
            <h2 className="text-3xl font-bold mb-2">{currentStepData.title}</h2>
            <p className="text-white text-opacity-90 text-lg">{currentStepData.description}</p>
          </div>
        </div>

        <div className="p-8">
          <div className="mb-6">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm font-medium text-gray-600">
                Étape {currentStep + 1} sur {steps.length}
              </span>
              <div className="flex gap-1">
                {steps.map((_, index) => (
                  <div
                    key={index}
                    className={`h-2 rounded-full transition-all ${
                      index === currentStep
                        ? 'w-8 bg-gradient-to-r ' + currentStepData.gradient
                        : index < currentStep
                        ? 'w-2 bg-green-500'
                        : 'w-2 bg-gray-300'
                    }`}
                  />
                ))}
              </div>
            </div>
          </div>

          <div className="min-h-[300px]">
            {currentStepData.content}
          </div>

          <div className="flex items-center justify-between mt-8 pt-6 border-t border-gray-200">
            <button
              onClick={handleSkip}
              className="px-6 py-3 text-gray-600 hover:text-gray-900 font-medium transition-colors"
            >
              Passer pour l'instant
            </button>
            <div className="flex gap-3">
              {currentStep > 0 && (
                <button
                  onClick={() => setCurrentStep(currentStep - 1)}
                  className="px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Précédent
                </button>
              )}
              <button
                onClick={handleNext}
                className={`px-6 py-3 bg-gradient-to-r ${currentStepData.gradient} text-white rounded-lg hover:shadow-lg font-medium transition-all flex items-center gap-2`}
              >
                {isLastStep ? (
                  <>
                    Accéder au Guide
                    <BookOpen size={20} />
                  </>
                ) : (
                  <>
                    Suivant
                    <ArrowRight size={20} />
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
