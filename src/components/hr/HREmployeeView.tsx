import { useState } from 'react';
import { Calendar, DollarSign, User, FolderOpen, Briefcase, FileText } from 'lucide-react';
import LeaveRequestsManager from './LeaveRequestsManager';
import ExpenseReportsManager from './ExpenseReportsManager';
import EmployeeDocumentsManager from './EmployeeDocumentsManager';
import AssignmentsManager from './AssignmentsManager';
import HRDocumentsManager from './HRDocumentsManager';

export default function HREmployeeView() {
  const [selectedTab, setSelectedTab] = useState<'leave' | 'expenses' | 'documents' | 'assignments' | 'hr-docs'>('leave');

  const tabs = [
    { id: 'leave' as const, label: 'Demandes de congés', icon: Calendar },
    { id: 'expenses' as const, label: 'Notes de frais', icon: DollarSign },
    { id: 'documents' as const, label: 'Dossiers & Contrats', icon: FolderOpen },
    { id: 'assignments' as const, label: 'Affectations', icon: Briefcase },
    { id: 'hr-docs' as const, label: 'Documents Administratifs', icon: FileText }
  ];

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        <div className="flex items-center gap-3 mb-6">
          <div className="p-3 bg-blue-100 rounded-lg">
            <User className="text-blue-600" size={24} />
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900">Espace Employé</h2>
            <p className="text-sm text-gray-600">Gérez vos informations personnelles et vos demandes</p>
          </div>
        </div>

        <div className="border-b border-gray-200">
          <nav className="flex gap-2">
            {tabs.map((tab) => (
              <button
                key={tab.id}
                onClick={() => setSelectedTab(tab.id)}
                className={`flex items-center gap-2 px-4 py-3 font-medium border-b-2 transition-colors ${
                  selectedTab === tab.id
                    ? 'border-blue-600 text-blue-600'
                    : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
                }`}
              >
                <tab.icon size={18} />
                <span>{tab.label}</span>
              </button>
            ))}
          </nav>
        </div>
      </div>

      <div className="bg-white rounded-lg shadow-sm border border-gray-200 p-6">
        {selectedTab === 'leave' && <LeaveRequestsManager isEmployeeView={true} />}
        {selectedTab === 'expenses' && <ExpenseReportsManager />}
        {selectedTab === 'documents' && <EmployeeDocumentsManager isEmployeeView={true} />}
        {selectedTab === 'assignments' && <AssignmentsManager isEmployeeView={true} />}
        {selectedTab === 'hr-docs' && <HRDocumentsManager isEmployeeView={true} />}
      </div>
    </div>
  );
}
