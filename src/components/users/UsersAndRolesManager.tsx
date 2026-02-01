import { useState } from 'react';
import { Users, Building, Shield, AlertTriangle } from 'lucide-react';
import UserManager from './UserManager';
import DepartmentManager from './DepartmentManager';
import RoleManager from './RoleManager';
import { usePermissions } from '../../hooks/usePermissions';

export default function UsersAndRolesManager() {
  const { isAdmin, loading } = usePermissions();
  const [activeTab, setActiveTab] = useState<'users' | 'departments' | 'roles'>('users');

  const tabs = [
    { id: 'users', label: 'Utilisateurs', icon: Users },
    { id: 'departments', label: 'Départements', icon: Building },
    { id: 'roles', label: 'Rôles & Permissions', icon: Shield }
  ];

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (!isAdmin) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-center space-y-4">
          <div className="flex justify-center">
            <div className="p-4 bg-red-100 rounded-full">
              <AlertTriangle className="text-red-600" size={48} />
            </div>
          </div>
          <div>
            <h2 className="text-2xl font-bold text-gray-900 mb-2">Accès refusé</h2>
            <p className="text-gray-600 max-w-md">
              Vous n'avez pas les permissions nécessaires pour accéder à cette section.
              Seuls les administrateurs et super administrateurs peuvent gérer les utilisateurs.
            </p>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200">
        <div className="flex border-b border-gray-200">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id as any)}
              className={`flex items-center gap-2 px-6 py-4 font-medium transition-colors ${
                activeTab === tab.id
                  ? 'text-primary border-b-2 border-primary'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              <tab.icon size={20} />
              {tab.label}
            </button>
          ))}
        </div>

        <div className="p-6">
          {activeTab === 'users' && <UserManager />}
          {activeTab === 'departments' && <DepartmentManager />}
          {activeTab === 'roles' && <RoleManager />}
        </div>
      </div>
    </div>
  );
}
