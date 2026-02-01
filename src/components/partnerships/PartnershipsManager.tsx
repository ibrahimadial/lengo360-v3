import { useState } from 'react';
import { Handshake, Users, FileText, Target, Calendar } from 'lucide-react';
import PartnersManager from './PartnersManager';
import PartnershipContractsManager from './PartnershipContractsManager';
import PartnershipOpportunitiesManager from './PartnershipOpportunitiesManager';
import PartnershipActivitiesManager from './PartnershipActivitiesManager';

export default function PartnershipsManager() {
  const [activeTab, setActiveTab] = useState('partners');

  const tabs = [
    { id: 'partners', label: 'Partenaires', icon: Users },
    { id: 'contracts', label: 'Contrats', icon: FileText },
    { id: 'opportunities', label: 'Opportunités', icon: Target },
    { id: 'activities', label: 'Activités', icon: Calendar }
  ];

  return (
    <div className="space-y-6">
      <div>
        <div className="flex items-center gap-3 mb-2">
          <Handshake size={32} className="text-blue-600" />
          <h1 className="text-3xl font-bold text-gray-900">Gestion des Partenariats</h1>
        </div>
        <p className="text-gray-600">Gérez vos partenaires stratégiques et opportunités d'affaires</p>
      </div>

      <div className="border-b border-gray-200">
        <div className="flex space-x-1">
          {tabs.map((tab) => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`flex items-center gap-2 px-6 py-3 font-medium border-b-2 transition-colors ${
                  activeTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                <Icon size={20} />
                {tab.label}
              </button>
            );
          })}
        </div>
      </div>

      <div>
        {activeTab === 'partners' && <PartnersManager />}
        {activeTab === 'contracts' && <PartnershipContractsManager />}
        {activeTab === 'opportunities' && <PartnershipOpportunitiesManager />}
        {activeTab === 'activities' && <PartnershipActivitiesManager />}
      </div>
    </div>
  );
}
