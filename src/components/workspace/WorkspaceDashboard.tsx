import { useState, useEffect } from 'react';
import { TrendingUp, FileText, Users, Calendar, BarChart3, Settings, Plus, Lightbulb, X, Filter } from 'lucide-react';
import PostsFeed from './PostsFeed';
import DocumentsSection from './DocumentsSection';
import TeamCollaboration from './TeamCollaboration';
import ProjectsOverview from './ProjectsOverview';
import EventsPolls from './EventsPolls';
import WorkspaceStats from './WorkspaceStats';
import NewPostModal from './NewPostModal';
import TipsAdviceViewer from '../dashboard/TipsAdviceViewer';
import WorkspaceNotificationBell from './WorkspaceNotificationBell';
import { supabase } from '../../lib/supabase';

interface WorkspaceDashboardProps {
  team: any;
  selectedChannel: any;
  employees: any[];
  onMentionsChange: () => void;
  isAdmin: boolean;
  selectedDepartmentFilter?: string | null;
  onClearDepartmentFilter?: () => void;
  initialSection?: 'feed' | 'documents' | 'team' | 'projects' | 'events' | 'stats' | 'tips';
}

export default function WorkspaceDashboard({
  team,
  selectedChannel,
  employees,
  onMentionsChange,
  isAdmin,
  selectedDepartmentFilter,
  onClearDepartmentFilter,
  initialSection = 'feed'
}: WorkspaceDashboardProps) {
  const [activeSection, setActiveSection] = useState<'feed' | 'documents' | 'team' | 'projects' | 'events' | 'stats' | 'tips'>(initialSection);
  const [showNewPostModal, setShowNewPostModal] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  const [departmentName, setDepartmentName] = useState<string>('');

  // Mettre à jour la section active quand initialSection change
  useEffect(() => {
    setActiveSection(initialSection);
  }, [initialSection]);

  // Charger le nom du département
  useEffect(() => {
    if (selectedDepartmentFilter) {
      fetchDepartmentName(selectedDepartmentFilter);
    }
  }, [selectedDepartmentFilter]);

  const fetchDepartmentName = async (deptId: string) => {
    try {
      const { data } = await supabase
        .from('departments')
        .select('name')
        .eq('id', deptId)
        .maybeSingle();

      if (data) {
        setDepartmentName(data.name);
      }
    } catch (error) {
      console.error('Erreur lors du chargement du département:', error);
    }
  };

  return (
    <div className="flex-1 flex flex-col bg-gray-50">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold text-gray-900">
              {activeSection === 'feed' && 'Fil d\'actualité'}
              {activeSection === 'documents' && 'Documents partagés'}
              {activeSection === 'team' && 'Équipe & Collaboration'}
              {activeSection === 'projects' && 'Projets en cours'}
              {activeSection === 'events' && 'Événements & Sondages'}
              {activeSection === 'stats' && 'Statistiques'}
              {activeSection === 'tips' && 'Astuces & Conseils'}
            </h2>
            <p className="text-sm text-gray-600">
              {activeSection === 'feed' && 'Restez connecté avec votre équipe'}
              {activeSection === 'documents' && 'Accédez à tous vos fichiers partagés'}
              {activeSection === 'team' && 'Collaborez avec vos collègues'}
              {activeSection === 'projects' && 'Vue d\'ensemble de vos projets'}
              {activeSection === 'events' && 'Organisez et participez aux événements'}
              {activeSection === 'stats' && 'Tableaux de bord et métriques'}
              {activeSection === 'tips' && 'Découvrez nos meilleurs conseils'}
            </p>
          </div>

          <div className="flex items-center gap-3">
            <WorkspaceNotificationBell />
            {activeSection === 'feed' && (
              <button
                onClick={() => setShowNewPostModal(true)}
                className="flex items-center gap-2 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 shadow-lg transition-all hover:shadow-xl flex-shrink-0"
              >
                <Plus size={20} />
                Créer une publication
              </button>
            )}
          </div>
        </div>

        {selectedDepartmentFilter && (
          <div className="mb-3 flex items-center gap-2 bg-blue-50 border border-blue-200 rounded-lg px-4 py-2">
            <Filter size={16} className="text-blue-600" />
            <span className="text-sm text-blue-900">
              Filtré par département: <strong>{departmentName || 'Chargement...'}</strong>
            </span>
            <button
              onClick={onClearDepartmentFilter}
              className="ml-2 p-1 hover:bg-blue-200 rounded-full transition-colors"
              title="Retirer le filtre"
            >
              <X size={16} className="text-blue-700" />
            </button>
          </div>
        )}

        <div className="flex gap-2 overflow-x-auto">
          <button
            onClick={() => setActiveSection('feed')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'feed'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <TrendingUp size={18} />
            Fil d'actualité
          </button>

          <button
            onClick={() => setActiveSection('documents')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'documents'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <FileText size={18} />
            Documents
          </button>

          <button
            onClick={() => setActiveSection('team')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'team'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Users size={18} />
            Équipe
          </button>

          <button
            onClick={() => setActiveSection('projects')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'projects'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Calendar size={18} />
            Projets
          </button>

          <button
            onClick={() => setActiveSection('events')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'events'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Calendar size={18} />
            Événements
          </button>

          <button
            onClick={() => setActiveSection('tips')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
              activeSection === 'tips'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Lightbulb size={18} />
            Astuces
          </button>

          {isAdmin && (
            <button
              onClick={() => setActiveSection('stats')}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg whitespace-nowrap ${
                activeSection === 'stats'
                  ? 'bg-blue-600 text-white'
                  : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              <BarChart3 size={18} />
              Statistiques
            </button>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeSection === 'feed' && (
          <PostsFeed
            key={`${selectedChannel?.id}-${refreshKey}-${selectedDepartmentFilter || 'all'}`}
            channel={selectedChannel}
            team={team}
            employees={employees}
            onMentionsChange={onMentionsChange}
            isAdmin={isAdmin}
            departmentFilter={selectedDepartmentFilter}
          />
        )}

        {activeSection === 'documents' && (
          <DocumentsSection
            team={team}
            departmentFilter={selectedDepartmentFilter}
          />
        )}

        {activeSection === 'team' && (
          <TeamCollaboration
            employees={employees}
            departmentFilter={selectedDepartmentFilter}
          />
        )}

        {activeSection === 'projects' && (
          <ProjectsOverview />
        )}

        {activeSection === 'events' && (
          <EventsPolls team={team} />
        )}

        {activeSection === 'tips' && (
          <div className="h-full overflow-y-auto p-6">
            <TipsAdviceViewer />
          </div>
        )}

        {activeSection === 'stats' && isAdmin && (
          <WorkspaceStats team={team} />
        )}
      </div>

      {showNewPostModal && (
        <NewPostModal
          team={team}
          onClose={() => setShowNewPostModal(false)}
          onPostCreated={() => {
            setRefreshKey(prev => prev + 1);
            onMentionsChange();
          }}
        />
      )}
    </div>
  );
}
