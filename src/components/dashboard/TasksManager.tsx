import { useState } from 'react';
import { ListChecks, UserCheck } from 'lucide-react';
import PersonalTasksManager from './PersonalTasksManager';
import AssignedTasksManager from './AssignedTasksManager';

type TabType = 'personal' | 'assigned';

export default function TasksManager() {
  const [activeTab, setActiveTab] = useState<TabType>('personal');

  return (
    <div className="space-y-6">
      <div className="border-b border-gray-200">
        <div className="flex gap-4">
          <button
            onClick={() => setActiveTab('personal')}
            className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors border-b-2 -mb-px ${
              activeTab === 'personal'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <ListChecks className="w-5 h-5" />
            Notes & Actions
          </button>

          <button
            onClick={() => setActiveTab('assigned')}
            className={`flex items-center gap-2 px-6 py-3 font-medium transition-colors border-b-2 -mb-px ${
              activeTab === 'assigned'
                ? 'border-blue-600 text-blue-600'
                : 'border-transparent text-gray-600 hover:text-gray-900 hover:border-gray-300'
            }`}
          >
            <UserCheck className="w-5 h-5" />
            Tâches Assignées
          </button>
        </div>
      </div>

      <div>
        {activeTab === 'personal' && <PersonalTasksManager />}
        {activeTab === 'assigned' && <AssignedTasksManager />}
      </div>
    </div>
  );
}
