import { useState } from 'react';
import { FileText, BookOpen, Lightbulb, Building2, Sparkles } from 'lucide-react';
import DocumentTemplatesManager from './DocumentTemplatesManager';
import UserGuidesManager from './UserGuidesManager';
import TipsAdviceManager from './TipsAdviceManager';
import PartnerLawFirmsManager from './PartnerLawFirmsManager';

export default function ResourcesManager() {
  const [activeTab, setActiveTab] = useState<'documents' | 'guides' | 'tips' | 'firms'>('guides');

  const tabs = [
    {
      id: 'guides' as const,
      label: 'Guide d\'utilisation',
      icon: BookOpen,
      description: 'Documentation Lengo360',
      gradient: 'from-blue-600 to-cyan-600',
      bgLight: 'bg-gradient-to-br from-blue-50 to-cyan-50',
      iconBg: 'bg-blue-100',
      iconColor: 'text-blue-600',
      borderColor: 'border-blue-200'
    },
    {
      id: 'tips' as const,
      label: 'Astuces & Conseils',
      icon: Lightbulb,
      description: 'Bonnes pratiques',
      gradient: 'from-amber-600 to-orange-600',
      bgLight: 'bg-gradient-to-br from-amber-50 to-orange-50',
      iconBg: 'bg-amber-100',
      iconColor: 'text-amber-600',
      borderColor: 'border-amber-200'
    },
    {
      id: 'documents' as const,
      label: 'Documents Administratifs',
      icon: FileText,
      description: 'Modèles de documents',
      gradient: 'from-green-600 to-emerald-600',
      bgLight: 'bg-gradient-to-br from-green-50 to-emerald-50',
      iconBg: 'bg-green-100',
      iconColor: 'text-green-600',
      borderColor: 'border-green-200'
    },
    {
      id: 'firms' as const,
      label: 'Cabinets Partenaires',
      icon: Building2,
      description: 'Réseau juridique',
      gradient: 'from-purple-600 to-pink-600',
      bgLight: 'bg-gradient-to-br from-purple-50 to-pink-50',
      iconBg: 'bg-purple-100',
      iconColor: 'text-purple-600',
      borderColor: 'border-purple-200'
    }
  ];

  const activeTabData = tabs.find(t => t.id === activeTab);

  return (
    <div className="space-y-6">
      <div className={`bg-gradient-to-r ${activeTabData?.gradient} rounded-2xl p-8 text-white relative overflow-hidden shadow-lg`}>
        <div className="absolute top-0 right-0 w-64 h-64 bg-white opacity-10 rounded-full -mr-32 -mt-32" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-white opacity-10 rounded-full -ml-24 -mb-24" />

        <div className="relative z-10">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-14 h-14 bg-white bg-opacity-20 backdrop-blur-sm rounded-xl flex items-center justify-center">
              <Sparkles size={28} className="text-white" />
            </div>
            <div>
              <h2 className="text-3xl font-bold">Centre de Ressources</h2>
              <p className="text-white text-opacity-90 mt-1">
                Tout ce dont vous avez besoin pour maîtriser Lengo360
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
        {tabs.map(tab => {
          const Icon = tab.icon;
          const isActive = activeTab === tab.id;

          return (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className={`relative p-6 rounded-xl transition-all duration-300 text-left ${
                isActive
                  ? `${tab.bgLight} border-2 ${tab.borderColor} shadow-lg scale-105`
                  : 'bg-white border-2 border-gray-200 hover:border-gray-300 hover:shadow-md'
              }`}
            >
              <div className={`w-12 h-12 ${isActive ? tab.iconBg : 'bg-gray-100'} rounded-lg flex items-center justify-center mb-4 transition-colors`}>
                <Icon
                  size={24}
                  className={isActive ? tab.iconColor : 'text-gray-600'}
                />
              </div>
              <h3 className={`font-bold text-base mb-2 ${
                isActive ? 'text-gray-900' : 'text-gray-700'
              }`}>
                {tab.label}
              </h3>
              <p className={`text-sm ${
                isActive ? 'text-gray-700' : 'text-gray-500'
              }`}>
                {tab.description}
              </p>
              {isActive && (
                <div className={`absolute top-3 right-3 w-3 h-3 bg-gradient-to-r ${tab.gradient} rounded-full animate-pulse`} />
              )}
            </button>
          );
        })}
      </div>

      <div className="bg-white rounded-xl border-2 border-gray-200 shadow-sm overflow-hidden">
        <div className="p-8">
          {activeTab === 'documents' && <DocumentTemplatesManager />}
          {activeTab === 'guides' && <UserGuidesManager />}
          {activeTab === 'tips' && <TipsAdviceManager />}
          {activeTab === 'firms' && <PartnerLawFirmsManager />}
        </div>
      </div>
    </div>
  );
}
