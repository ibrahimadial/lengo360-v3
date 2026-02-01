import { useState, useEffect, useCallback } from 'react';
import { Award, Users as UsersIcon, Clock, Coffee, X } from 'lucide-react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { isMainSite, getAppUrl, isDevelopment } from '../utils/navigation';
import TeamSidebar from '../components/workspace/TeamSidebar';
import WorkspaceDashboard from '../components/workspace/WorkspaceDashboard';
import YiriIA from '../components/workspace/YiriIA';
import WellbeingCheckModal from '../components/workspace/WellbeingCheckModal';
import InsightBoard from '../components/workspace/InsightBoard';
import TrialCountdown from '../components/notifications/TrialCountdown';
import SessionManager from '../components/security/SessionManager';
import ReconnectModal from '../components/security/ReconnectModal';
import DuplicateSessionModal from '../components/security/DuplicateSessionModal';
import RequestBreakModal from '../components/workspace/RequestBreakModal';
import BreakRequestsManager from '../components/workspace/BreakRequestsManager';

export default function Workspace() {
  useEffect(() => {
    if (isMainSite() && !isDevelopment()) {
      window.location.href = getAppUrl('/workspace');
      return;
    }
  }, []);
  const [team, setTeam] = useState<any>(null);
  const [selectedChannel, setSelectedChannel] = useState<any>(null);
  const [channels, setChannels] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [unreadMentions, setUnreadMentions] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);
  const [companyName, setCompanyName] = useState<string>('');
  const [workTime, setWorkTime] = useState(() => {
    const saved = localStorage.getItem('workspace_work_time');
    return saved ? parseInt(saved, 10) : 0;
  });
  const [isOnBreak, setIsOnBreak] = useState(false);
  const [lastActivityTime, setLastActivityTime] = useState(Date.now());
  const [sessionStartTime] = useState(Date.now());
  const [showYiriIA, setShowYiriIA] = useState(false);
  const [showWellbeingCheck, setShowWellbeingCheck] = useState(false);
  const [userProfile, setUserProfile] = useState<any>(null);
  const [showInsightBoard, setShowInsightBoard] = useState(false);
  const [showReconnectModal, setShowReconnectModal] = useState(false);
  const [showDuplicateSessionModal, setShowDuplicateSessionModal] = useState(false);
  const [duplicateBrowserInfo, setDuplicateBrowserInfo] = useState('');
  const [userEmail, setUserEmail] = useState('');
  const [platformLogo, setPlatformLogo] = useState<string | null>(null);
  const [breakSettings, setBreakSettings] = useState({
    enabled: true,
    startHour: 13,
    endHour: 14
  });
  const [showRequestBreakModal, setShowRequestBreakModal] = useState(false);
  const [showBreakRequestsManager, setShowBreakRequestsManager] = useState(false);
  const [selectedDepartmentFilter, setSelectedDepartmentFilter] = useState<string | null>(null);
  const [activeDashboardSection, setActiveDashboardSection] = useState<'feed' | 'documents' | 'team' | 'projects' | 'events' | 'stats' | 'tips'>('feed');
  const { user, signOut } = useAuth();

  useEffect(() => {
    initializeWorkspace();
  }, [user]);

  useEffect(() => {
    const loadPlatformLogo = async () => {
      try {
        const { data } = await supabase
          .from('platform_settings')
          .select('platform_logo_url')
          .maybeSingle();

        if (data?.platform_logo_url) {
          setPlatformLogo(data.platform_logo_url);
        }
      } catch (error) {
      }
    };
    loadPlatformLogo();
  }, []);

  useEffect(() => {
    const loadBreakSettings = async () => {
      if (!user) return;
      try {
        const { data: profileData } = await supabase
          .from('profiles')
          .select('company_id')
          .eq('id', user.id)
          .maybeSingle();

        if (profileData?.company_id) {
          const { data: settings } = await supabase
            .from('company_settings')
            .select('auto_break_enabled, break_start_hour, break_end_hour')
            .eq('company_id', profileData.company_id)
            .maybeSingle();

          if (settings) {
            setBreakSettings({
              enabled: settings.auto_break_enabled ?? true,
              startHour: settings.break_start_hour ?? 13,
              endHour: settings.break_end_hour ?? 14
            });
          }
        }
      } catch (error) {
      }
    };
    loadBreakSettings();
  }, [user]);

  useEffect(() => {
    const fetchUserEmail = async () => {
      if (!user) return;
      try {
        const { data } = await supabase.auth.getUser();
        if (data.user?.email) {
          setUserEmail(data.user.email);
        }
      } catch (error) {
      }
    };
    fetchUserEmail();
  }, [user]);

  useEffect(() => {
    const sessionExpired = localStorage.getItem('session_expired');
    if (sessionExpired === 'true' && user) {
      setShowReconnectModal(true);
    }
  }, [user]);

  useEffect(() => {
    if (companyName) {
      document.title = `${companyName} - Espace collaboratif interne`;
    } else {
      document.title = 'Espace collaboratif interne';
    }
    return () => {
      document.title = 'Lengo 360';
    };
  }, [companyName]);

  const handleInactiveSession = () => {
    // Ne pas afficher le modal si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    localStorage.setItem('session_expired', 'true');
    setShowReconnectModal(true);
  };

  const handleDuplicateSession = (browserInfo: string) => {
    // Ne pas afficher le modal si on est en train de vérifier le 2FA
    const checking2FA = sessionStorage.getItem('checking_2fa') === 'true';
    if (checking2FA) {
      return;
    }

    localStorage.setItem('duplicate_session', 'true');
    setDuplicateBrowserInfo(browserInfo);
    setShowDuplicateSessionModal(true);
  };

  const handleReconnectSuccess = () => {
    localStorage.removeItem('session_expired');
    setShowReconnectModal(false);
    window.location.reload();
  };

  const handleReconnectCancel = async () => {
    localStorage.removeItem('session_expired');
    if (signOut) await signOut();
    window.location.replace('/login');
  };

  const handleDuplicateSessionDisconnect = async () => {
    localStorage.removeItem('duplicate_session');
    if (signOut) await signOut();
    window.location.replace('/login');
  };

  function generateBrowserFingerprint(): string {
    const nav = navigator;
    const screen = window.screen;

    const fingerprint = [
      nav.userAgent,
      nav.language,
      screen.colorDepth,
      screen.width,
      screen.height,
      new Date().getTimezoneOffset(),
      !!window.sessionStorage,
      !!window.localStorage,
    ].join('|');

    let hash = 0;
    for (let i = 0; i < fingerprint.length; i++) {
      const char = fingerprint.charCodeAt(i);
      hash = ((hash << 5) - hash) + char;
      hash = hash & hash;
    }

    return Math.abs(hash).toString(36);
  }

  const handleRetryDuplicateSession = async (): Promise<boolean> => {
    if (!user?.id) return false;

    try {
      const browserFingerprint = generateBrowserFingerprint();
      const sessionToken = `${user.id}_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;

      const { data: duplicateCheck, error } = await supabase
        .rpc('check_duplicate_session', {
          p_user_id: user.id,
          p_session_token: sessionToken,
          p_browser_fingerprint: browserFingerprint
        });

      if (error) {
        return false;
      }

      if (!duplicateCheck || duplicateCheck.length === 0 || !duplicateCheck[0].has_duplicate) {
        const { error: upsertError } = await supabase.rpc('upsert_user_session', {
          p_user_id: user.id,
          p_session_token: sessionToken,
          p_browser_fingerprint: browserFingerprint,
          p_ip_address: null
        });

        if (upsertError) {
          return false;
        }

        localStorage.removeItem('duplicate_session');
        setShowDuplicateSessionModal(false);

        setTimeout(() => {
          window.location.reload();
        }, 500);

        return true;
      }

      return false;
    } catch (error) {
      return false;
    }
  };

  useEffect(() => {
    if (team) {
      fetchChannels(team.id);
      fetchEmployees();
    }
  }, [team]);

  useEffect(() => {
    const activityHandler = () => {
      setLastActivityTime(Date.now());
    };

    window.addEventListener('mousemove', activityHandler);
    window.addEventListener('keydown', activityHandler);
    window.addEventListener('click', activityHandler);

    return () => {
      window.removeEventListener('mousemove', activityHandler);
      window.removeEventListener('keydown', activityHandler);
      window.removeEventListener('click', activityHandler);
    };
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      const now = new Date();
      const hour = now.getHours();
      const currentTime = Date.now();
      const inactiveTime = currentTime - lastActivityTime;

      // Vérifier si on est dans la période de pause configurée
      const isLunchBreak = breakSettings.enabled &&
                          hour >= breakSettings.startHour &&
                          hour < breakSettings.endHour;
      setIsOnBreak(isLunchBreak);

      const isInactive = inactiveTime > 60 * 60 * 1000;

      if (!isLunchBreak && !isInactive) {
        setWorkTime(prev => {
          const newTime = prev + 1;
          localStorage.setItem('workspace_work_time', newTime.toString());
          return newTime;
        });
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [lastActivityTime, breakSettings]);

  const formatWorkTime = (seconds: number) => {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = seconds % 60;
    return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
  };

  const getWorkStatus = () => {
    const inactiveTime = Date.now() - lastActivityTime;
    if (inactiveTime > 60 * 60 * 1000) return { text: 'Absent', color: 'bg-red-100 text-red-700' };
    if (isOnBreak) return { text: 'Pause', color: 'bg-yellow-100 text-yellow-700' };
    return { text: 'Actif', color: 'bg-green-100 text-green-700' };
  };

  const checkWellbeingStatus = async (companyId: string) => {
    const today = new Date().toISOString().split('T')[0];
    const { data, error } = await supabase
      .from('work_health')
      .select('id')
      .eq('employee_id', user!.id)
      .eq('date', today)
      .maybeSingle();

    if (error) {
      return false;
    }
    return !data;
  };

  const initializeWorkspace = async () => {
    if (!user) return;

    try {
      const { data: fixResult } = await supabase
        .rpc('fix_user_workplace_access');

      if (fixResult && !fixResult.success) {
        if (fixResult.error === 'no_company_assigned') {
          alert(fixResult.message || 'Votre profil n\'est pas associé à une entreprise. Contactez l\'administrateur.');
          window.location.href = '/app';
          return;
        }
      }

      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id, first_name, last_name')
        .eq('id', user.id)
        .maybeSingle();

      // Add full_name to profileData
      const enrichedProfile = profileData ? {
        ...profileData,
        full_name: `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim() || 'Collaborateur'
      } : null;

      setUserProfile(enrichedProfile);

      if (profileData?.company_id) {
        const { data: companyData } = await supabase
          .from('companies')
          .select('name')
          .eq('id', profileData.company_id)
          .maybeSingle();

        setCompanyName(companyData?.name || '');

        const { data: existingTeams } = await supabase
          .from('workplace_teams')
          .select('*')
          .eq('company_id', profileData.company_id)
          .limit(1);

        let existingTeam = existingTeams && existingTeams.length > 0 ? existingTeams[0] : null;

        if (!existingTeam) {

          const { data: newTeam, error: teamError } = await supabase
            .from('workplace_teams')
            .insert([{
              company_id: profileData.company_id,
              name: `Équipe ${companyData?.name || 'Entreprise'}`,
              description: 'Espace collaboratif de l\'entreprise',
              type: 'public',
              created_by: user.id
            }])
            .select()
            .single();

          if (teamError) {
            const { data: retryTeam } = await supabase
              .from('workplace_teams')
              .select('*')
              .eq('company_id', profileData.company_id)
              .limit(1)
              .single();

            if (retryTeam) {
              existingTeam = retryTeam;
            } else {
              throw teamError;
            }
          } else {
            existingTeam = newTeam;
          }

          if (newTeam) {
            await supabase
              .from('workplace_team_members')
              .insert([{
                team_id: newTeam.id,
                user_id: user.id,
                role: 'admin'
              }]);

            await supabase
              .from('workplace_channels')
              .insert([
                {
                  team_id: newTeam.id,
                  name: 'general',
                  description: 'Canal général pour toute l\'équipe',
                  type: 'general',
                  is_private: false,
                  created_by: user.id
                },
                {
                  team_id: newTeam.id,
                  name: 'annonces',
                  description: 'Annonces importantes de l\'entreprise',
                  type: 'announcements',
                  is_private: false,
                  created_by: user.id
                }
              ]);
          }
        }

        const { data: membership } = await supabase
          .from('workplace_team_members')
          .select('*')
          .eq('team_id', existingTeam.id)
          .eq('user_id', user.id)
          .maybeSingle();

        if (!membership) {
          await supabase
            .from('workplace_team_members')
            .insert([{
              team_id: existingTeam.id,
              user_id: user.id,
              role: 'member'
            }]);
        }

        setTeam(existingTeam);

        const { data: membershipData } = await supabase
          .from('workplace_team_members')
          .select('role')
          .eq('team_id', existingTeam.id)
          .eq('user_id', user.id)
          .maybeSingle();

        setIsAdmin(membershipData?.role === 'admin');
        fetchUnreadMentions();

        const shouldShowWellbeing = await checkWellbeingStatus(profileData.company_id);
        if (shouldShowWellbeing) {
          setShowWellbeingCheck(true);
        }
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const fetchChannels = async (teamId: string) => {
    try {
      const { data } = await supabase
        .from('workplace_channels')
        .select('*')
        .eq('team_id', teamId)
        .order('created_at', { ascending: true });

      setChannels(data || []);

      if (data && data.length > 0 && !selectedChannel) {
        setSelectedChannel(data[0]);
      }
    } catch (error: any) {
    }
  };

  const fetchEmployees = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data } = await supabase
          .from('employees')
          .select(`
            id,
            first_name,
            last_name,
            position,
            email,
            user_id
          `)
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
          .order('first_name', { ascending: true });

        // Fetch profile avatars separately
        if (data && data.length > 0) {
          const userIds = data.filter(e => e.user_id).map(e => e.user_id);
          const { data: profiles } = await supabase
            .from('profiles')
            .select('id, avatar_url')
            .in('id', userIds);

          const profileMap = new Map(profiles?.map(p => [p.id, p.avatar_url]) || []);

          const employeesWithPhotos = data.map(emp => ({
            ...emp,
            photo_url: emp.user_id ? profileMap.get(emp.user_id) : null
          }));

          setEmployees(employeesWithPhotos);
        } else {
          setEmployees([]);
        }
      }
    } catch (error: any) {
    }
  };

  const fetchUnreadMentions = async () => {
    if (!user) return;

    try {
      const { count } = await supabase
        .from('workplace_mentions')
        .select('*', { count: 'exact', head: true })
        .eq('mentioned_user_id', user.id)
        .eq('read', false);

      setUnreadMentions(count || 0);
    } catch (error: any) {
    }
  };

  if (loading) {
    return (
      <>
        <div className="flex items-center justify-center h-screen bg-gray-50">
          <div className="text-center">
            <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600 mx-auto mb-4"></div>
            <p className="text-gray-600">Initialisation du Workspace...</p>
          </div>
        </div>
        {showWellbeingCheck && userProfile && (
          <WellbeingCheckModal
            userId={user!.id}
            companyId={userProfile.company_id}
            userFullName={userProfile.full_name || 'Collaborateur'}
            onComplete={() => setShowWellbeingCheck(false)}
          />
        )}
      </>
    );
  }

  const handleExitWorkspace = () => {
    window.location.href = '/dashboard';
  };

  const handleDepartmentContentView = (departmentId: string, contentType: 'documents' | 'channels' | 'posts' | 'members') => {
    setSelectedDepartmentFilter(departmentId);

    // Mapper le type de contenu à la section du dashboard
    switch (contentType) {
      case 'documents':
        setActiveDashboardSection('documents');
        break;
      case 'channels':
      case 'posts':
        setActiveDashboardSection('feed');
        break;
      case 'members':
        setActiveDashboardSection('team');
        break;
    }

    // Fermer YiriIA et InsightBoard si ouverts
    setShowYiriIA(false);
    setShowInsightBoard(false);
  };



  return (
    <div className="h-screen flex flex-col bg-gray-50">
      <SessionManager
        onInactive={handleInactiveSession}
        onDuplicateSession={handleDuplicateSession}
      />

      {showReconnectModal && (
        <ReconnectModal
          userEmail={userEmail}
          onSuccess={handleReconnectSuccess}
          onCancel={handleReconnectCancel}
        />
      )}

      {showDuplicateSessionModal && (
        <DuplicateSessionModal
          browserInfo={duplicateBrowserInfo}
          onDisconnect={handleDuplicateSessionDisconnect}
          onRetry={handleRetryDuplicateSession}
        />
      )}

      <div className="bg-white border-b border-gray-200 px-6 py-4 overflow-x-auto">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-4 flex-shrink-0">
            {platformLogo ? (
              <img
                src={platformLogo}
                alt="Logo"
                className="h-12 object-contain flex-shrink-0"
              />
            ) : (
              <Award className="text-blue-600 flex-shrink-0" size={32} />
            )}
            <div className="flex-shrink-0">
              <h1 className="text-2xl font-bold text-gray-900 whitespace-nowrap">Workspace</h1>
              <p className="text-sm text-gray-600 whitespace-nowrap">{companyName} - Espace collaboratif interne</p>
            </div>
          </div>

          <div className="flex items-center gap-3 flex-shrink-0">
            <TrialCountdown />
          </div>

          <div className="flex items-center gap-3 px-4 py-2 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg border border-blue-200 flex-shrink-0">
            <Clock size={20} className="text-blue-600 flex-shrink-0" />
            <div className="flex flex-col flex-shrink-0">
              <span className="text-xs text-gray-600 font-medium whitespace-nowrap">Temps de travail</span>
              <span className="text-lg font-bold text-blue-900 whitespace-nowrap">{formatWorkTime(workTime)}</span>
            </div>
            <span className={`text-xs px-2 py-1 rounded-full font-medium whitespace-nowrap flex-shrink-0 ${getWorkStatus().color}`}>
              {getWorkStatus().text}
            </span>
          </div>

          <div className="flex items-center gap-2 flex-shrink-0">
            <button
              onClick={() => setShowRequestBreakModal(true)}
              className="flex items-center gap-2 px-4 py-2 bg-orange-500 text-white rounded-lg hover:bg-orange-600 transition-colors shadow-sm"
              title="Demander une pause"
            >
              <Coffee size={18} />
              <span className="font-medium whitespace-nowrap">Demander pause</span>
            </button>

            {(isAdmin || employees.some(emp => emp.user_id === user?.id && employees.some(e => e.manager_id === emp.id))) && (
              <button
                onClick={() => setShowBreakRequestsManager(true)}
                className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-sm"
                title="Gérer les demandes de pause"
              >
                <UsersIcon size={18} />
                <span className="font-medium whitespace-nowrap">Demandes d'équipe</span>
              </button>
            )}
          </div>

          <div className="flex-shrink-0 w-[200px]"></div>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden">
        <TeamSidebar
          team={team}
          channels={channels}
          selectedChannel={selectedChannel}
          setSelectedChannel={setSelectedChannel}
          employees={employees}
          onChannelsChange={() => team && fetchChannels(team.id)}
          onShowYiriIA={() => setShowYiriIA(true)}
          isYiriIAOpen={showYiriIA}
          onExitWorkspace={handleExitWorkspace}
          onShowInsightBoard={() => setShowInsightBoard(true)}
          isInsightBoardOpen={showInsightBoard}
          companyName={companyName}
          onDepartmentContentView={handleDepartmentContentView}
        />

        {showYiriIA ? (
          <YiriIA onClose={() => setShowYiriIA(false)} />
        ) : showInsightBoard ? (
          <InsightBoard onClose={() => setShowInsightBoard(false)} />
        ) : (
          <WorkspaceDashboard
            team={team}
            selectedChannel={selectedChannel}
            employees={employees}
            onMentionsChange={fetchUnreadMentions}
            isAdmin={isAdmin}
            selectedDepartmentFilter={selectedDepartmentFilter}
            onClearDepartmentFilter={() => setSelectedDepartmentFilter(null)}
            initialSection={activeDashboardSection}
          />
        )}
      </div>

      {showWellbeingCheck && userProfile && user && (
        <WellbeingCheckModal
          userId={user.id}
          companyId={userProfile.company_id}
          userFullName={userProfile.full_name || 'Collaborateur'}
          onComplete={() => setShowWellbeingCheck(false)}
        />
      )}

      {showRequestBreakModal && (
        <RequestBreakModal
          onClose={() => setShowRequestBreakModal(false)}
          onSuccess={() => setShowRequestBreakModal(false)}
        />
      )}

      {showBreakRequestsManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-6xl max-h-[90vh] overflow-hidden flex flex-col">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-white">Gestion des demandes de pause</h2>
              <button
                onClick={() => setShowBreakRequestsManager(false)}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
              >
                <X size={24} />
              </button>
            </div>
            <div className="flex-1 overflow-y-auto p-6">
              <BreakRequestsManager />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
