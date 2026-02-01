import { useState, useEffect } from 'react';
import { Users, Hash, Lock, ChevronRight, ChevronDown, User, Plus, Settings, Folder, AlertCircle, Bell, HardDrive, Sparkles, BarChart3, X, FileText, MessageSquare, TrendingUp, Eye } from 'lucide-react';
import ChannelManager from './ChannelManager';
import StorageStats from './StorageStats';
import EmployeeProfileModal from './EmployeeProfileModal';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface TeamSidebarProps {
  team: any;
  channels: any[];
  selectedChannel: any;
  setSelectedChannel: (channel: any) => void;
  employees: any[];
  onChannelsChange: () => void;
  onShowYiriIA: () => void;
  isYiriIAOpen?: boolean;
  onExitWorkspace?: () => void;
  onShowInsightBoard?: () => void;
  isInsightBoardOpen?: boolean;
  companyName?: string;
  onDepartmentContentView?: (departmentId: string, contentType: 'documents' | 'channels' | 'posts' | 'members') => void;
}

export default function TeamSidebar({
  team,
  channels,
  selectedChannel,
  setSelectedChannel,
  employees,
  onChannelsChange,
  onShowYiriIA,
  isYiriIAOpen = false,
  onExitWorkspace,
  onShowInsightBoard,
  isInsightBoardOpen = false,
  companyName = '',
  onDepartmentContentView
}: TeamSidebarProps) {
  const [showChannelManager, setShowChannelManager] = useState(false);
  const [departments, setDepartments] = useState<any[]>([]);
  const [expandedDepts, setExpandedDepts] = useState<Set<string>>(new Set()); // Tous rétractés par défaut
  const [showAccessDenied, setShowAccessDenied] = useState(false);
  const [myDepartmentName, setMyDepartmentName] = useState<string>('Mon Département');
  const [userIpInfo, setUserIpInfo] = useState<{ip: string, country: string, countryCode: string} | null>(null);
  const [storageUsed, setStorageUsed] = useState(0);
  const [storageTotal, setStorageTotal] = useState(10);
  const [userRole, setUserRole] = useState<string>('');
  const [showStorageModal, setShowStorageModal] = useState(false);
  const [companyId, setCompanyId] = useState<string>('');
  const [deptData, setDeptData] = useState<Record<string, {
    documents: any[];
    channels: any[];
    posts: any[];
    members: any[];
    stats: {
      documentsCount: number;
      channelsCount: number;
      postsCount: number;
      membersCount: number;
    };
  }>>({});
  const [deptNotifications, setDeptNotifications] = useState<Record<string, number>>({});
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const { user } = useAuth();

  useEffect(() => {
    if (team && user) {
      fetchDepartments();
      fetchMyDepartment();
      fetchStorageUsage();
      fetchStorageLimit();
      fetchUserRole();
      fetchDepartmentNotifications();
      if (team?.company_id) {
        setCompanyId(team.company_id);
      }
    }
  }, [team, user]);

  useEffect(() => {
    if (!user || !team) return;

    const channel = supabase
      .channel('workspace_dept_notifications')
      .on(
        'postgres_changes',
        {
          event: '*',
          schema: 'public',
          table: 'workspace_notifications',
          filter: `user_id=eq.${user.id}`,
        },
        () => {
          fetchDepartmentNotifications();
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [user, team]);

  useEffect(() => {
    fetchUserIp();
  }, []);

  const fetchUserRole = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user!.id)
        .maybeSingle();

      if (profile) {
        setUserRole(profile.role);
      }
    } catch (error) {
    }
  };

  const fetchDepartmentNotifications = async () => {
    if (!user || !team) return;

    try {
      const { data, error } = await supabase
        .from('workspace_notifications')
        .select('department_id, is_read')
        .eq('user_id', user.id)
        .eq('company_id', team.company_id)
        .eq('is_read', false);

      if (error) throw error;

      const notifCounts: Record<string, number> = {};
      data?.forEach(notif => {
        if (notif.department_id) {
          notifCounts[notif.department_id] = (notifCounts[notif.department_id] || 0) + 1;
        }
      });

      setDeptNotifications(notifCounts);
    } catch (error) {
      console.error('Erreur chargement notifications départements:', error);
    }
  };

  const fetchStorageLimit = async () => {
    try {
      const { data: subscription, error } = await supabase
        .from('company_subscriptions')
        .select(`
          plan_id,
          subscription_plans!inner(max_storage_gb)
        `)
        .eq('company_id', team.company_id)
        .eq('status', 'active')
        .maybeSingle();

      if (error) throw error;

      if (subscription?.subscription_plans?.max_storage_gb) {
        setStorageTotal(subscription.subscription_plans.max_storage_gb);
      }
    } catch (error) {
    }
  };

  const fetchStorageUsage = async () => {
    try {
      const { data, error } = await supabase
        .from('workplace_documents')
        .select('file_size')
        .eq('company_id', team.company_id);

      if (error) throw error;

      const totalBytes = data?.reduce((sum, doc) => sum + (doc.file_size || 0), 0) || 0;
      const totalGB = totalBytes / (1024 * 1024 * 1024);
      setStorageUsed(Number(totalGB.toFixed(2)));
    } catch (error) {
    }
  };

  const fetchUserIp = async () => {
    try {
      const { data: settings } = await supabase
        .from('platform_settings')
        .select('ipapi_enabled, ipapi_api_key')
        .maybeSingle();

      let apiUrl = 'https://ipapi.co/json/';
      if (settings?.ipapi_enabled && settings?.ipapi_api_key) {
        apiUrl = `https://ipapi.co/json/?key=${settings.ipapi_api_key}`;
      }

      const response = await fetch(apiUrl);
      if (!response.ok) {
        throw new Error('Failed to fetch IP');
      }
      const data = await response.json();

      if (data && data.ip) {
        setUserIpInfo({
          ip: data.ip,
          country: data.country_name || 'Unknown',
          countryCode: data.country_code?.toLowerCase() || 'xx'
        });
      }
    } catch (error) {
      try {
        const fallbackResponse = await fetch('https://api.ipify.org?format=json');
        const fallbackData = await fallbackResponse.json();
        if (fallbackData && fallbackData.ip) {
          setUserIpInfo({
            ip: fallbackData.ip,
            country: 'Unknown',
            countryCode: 'xx'
          });
        }
      } catch (fallbackError) {
      }
    }
  };

  const fetchMyDepartment = async () => {
    try {
      const { data: profile, error: profileError } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profile?.company_id) {
        return;
      }

      // Chercher l'employé par user_id OU par email
      const { data: employee, error: empError } = await supabase
        .from('employees')
        .select('id, email, user_id, department_id')
        .eq('company_id', profile.company_id)
        .or(`user_id.eq.${user?.id},email.eq.${user?.email}`)
        .maybeSingle();

      if (employee?.department_id) {
        // Fetch department name separately
        const { data: dept } = await supabase
          .from('workplace_departments')
          .select('name')
          .eq('id', employee.department_id)
          .maybeSingle();

        if (dept?.name) {
          setMyDepartmentName(dept.name);
        } else {
          setMyDepartmentName('Mon Département');
        }
      } else {
        setMyDepartmentName('Mon Département');
      }
    } catch (error) {
      setMyDepartmentName('Mon Département');
    }
  };

  const fetchDepartments = async () => {
    try {
      // Vérifier si l'utilisateur est Directeur Général
      const { data: profile } = await supabase
        .from('profiles')
        .select('role')
        .eq('id', user?.id)
        .maybeSingle();

      const isDirectorGeneral = profile?.role === 'dg' || profile?.role === 'super_admin';

      if (isDirectorGeneral) {
        // Le DG voit tous les départements actifs avec accès complet
        const { data: allDepts } = await supabase
          .from('workplace_departments')
          .select('*')
          .eq('company_id', team.company_id)
          .eq('active', true)
          .order('name', { ascending: true });

        const deptsWithAccess = (allDepts || []).map(dept => ({
          ...dept,
          hasAccess: true // Le DG a accès à tout
        }));

        setDepartments(deptsWithAccess);
      } else {
        // Les autres employés voient uniquement leur(s) département(s)
        const { data: myMemberships } = await supabase
          .from('workplace_department_members')
          .select('department_id')
          .eq('user_id', user?.id);

        const myDeptIds = myMemberships?.map(m => m.department_id) || [];

        if (myDeptIds.length > 0) {
          const { data: myDepts } = await supabase
            .from('workplace_departments')
            .select('*')
            .in('id', myDeptIds)
            .eq('company_id', team.company_id)
            .eq('active', true)
            .order('name', { ascending: true });

          const deptsWithAccess = (myDepts || []).map(dept => ({
            ...dept,
            hasAccess: true
          }));

          setDepartments(deptsWithAccess);
        } else {
          setDepartments([]);
        }
      }
    } catch (error) {
      setDepartments([]);
    }
  };

  const fetchDepartmentData = async (deptId: string) => {
    try {
      // 1. Documents partagés du département (spécifiques au département)
      const { data: documents, error: docsError } = await supabase
        .from('workplace_documents')
        .select(`
          *,
          uploader:uploaded_by(first_name, last_name)
        `)
        .eq('company_id', team.company_id)
        .eq('department_id', deptId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (docsError) console.error('Erreur documents:', docsError);

      // 2. Tous les canaux de la company (partagés entre tous les départements)
      const { data: deptChannels, error: channelsError } = await supabase
        .from('workplace_channels')
        .select('*')
        .eq('company_id', team.company_id)
        .order('name', { ascending: true });

      if (channelsError) console.error('Erreur canaux:', channelsError);

      // 3. Posts du département (filtrés par department_id)
      const { data: postsData, error: postsError } = await supabase
        .from('workplace_posts')
        .select(`
          id,
          content,
          created_at,
          channel_id,
          author_id,
          department_id,
          employees!workplace_posts_author_id_fkey(first_name, last_name, user_id)
        `)
        .eq('department_id', deptId)
        .order('created_at', { ascending: false })
        .limit(10);

      if (postsError) {
        console.error('Erreur posts:', postsError);
      }

      // Enrichir les posts avec les avatars depuis profiles
      let enrichedPosts = postsData || [];
      if (postsData && postsData.length > 0) {
        const authorUserIds = postsData
          .map(p => p.employees?.user_id)
          .filter(Boolean);

        if (authorUserIds.length > 0) {
          const { data: profilesData } = await supabase
            .from('profiles')
            .select('id, avatar_url')
            .in('id', authorUserIds);

          enrichedPosts = postsData.map(post => ({
            ...post,
            employees: {
              ...post.employees,
              photo_url: profilesData?.find(p => p.id === post.employees?.user_id)?.avatar_url
            }
          }));
        }
      }

      // 4. Membres du département
      const { data: members, error: membersError } = await supabase
        .from('workplace_department_members')
        .select(`
          id,
          user_id,
          department_id,
          profiles!workplace_department_members_user_id_fkey(first_name, last_name, avatar_url, position)
        `)
        .eq('department_id', deptId);

      if (membersError) {
        console.error('Erreur membres:', membersError);
      }

      console.log('Membres bruts récupérés:', members);

      // Enrichir avec les données des employés
      let enrichedMembers = members || [];
      if (members && members.length > 0) {
        const userIds = members.map(m => m.user_id);
        console.log('User IDs pour enrichissement:', userIds);

        const { data: employeesData, error: employeesError } = await supabase
          .from('employees')
          .select('user_id, first_name, last_name, position')
          .in('user_id', userIds);

        if (employeesError) {
          console.error('Erreur employees:', employeesError);
        }
        console.log('Données employés:', employeesData);

        enrichedMembers = members.map(member => ({
          ...member,
          employees: employeesData?.find(e => e.user_id === member.user_id) || null,
          profiles: {
            ...member.profiles,
            photo_url: member.profiles?.avatar_url
          }
        }));

        console.log('Membres enrichis:', enrichedMembers);
      }

      // 5. Statistiques (utiliser les données déjà récupérées)
      const docsCount = documents?.length || 0;
      const channelsCount = deptChannels?.length || 0;
      const postsCount = enrichedPosts?.length || 0;
      const membersCount = enrichedMembers?.length || 0;

      console.log('Données département:', {
        deptId,
        documents: documents?.length,
        channels: deptChannels?.length,
        posts: enrichedPosts?.length,
        members: enrichedMembers?.length
      });

      setDeptData(prev => ({
        ...prev,
        [deptId]: {
          documents: documents || [],
          channels: deptChannels || [],
          posts: enrichedPosts || [],
          members: enrichedMembers || [],
          stats: {
            documentsCount: docsCount,
            channelsCount: channelsCount,
            postsCount: postsCount,
            membersCount: membersCount,
          }
        }
      }));
    } catch (error) {
      console.error('Erreur lors du chargement des données du département:', error);
    }
  };

  const toggleDepartment = (deptId: string, hasAccess: boolean) => {
    if (!hasAccess) {
      setShowAccessDenied(true);
      return;
    }
    setExpandedDepts(prev => {
      const next = new Set<string>();
      // Si le département est déjà ouvert, on le ferme (Set vide)
      // Sinon, on ouvre uniquement celui-ci (un seul à la fois)
      if (!prev.has(deptId)) {
        next.add(deptId);
        // Charger les données du département
        fetchDepartmentData(deptId);
      }
      return next;
    });
  };

  return (
    <div className="w-80 bg-white border-r border-gray-200 flex flex-col">
      <div className="p-4 border-b border-gray-200">
        <div className="flex items-center gap-3 mb-3">
          {team?.avatar_url ? (
            <img
              src={team.avatar_url}
              alt={team.name}
              className="w-10 h-10 rounded-lg object-cover"
            />
          ) : (
            <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
              <Users size={20} className="text-blue-600" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <div className="font-bold text-gray-900 mb-0.5 text-sm truncate">
              {myDepartmentName}
            </div>
            <div className="text-xs text-gray-500 truncate">
              {companyName || 'Espace collaboratif interne'}
            </div>
          </div>
          {onExitWorkspace && (
            <button
              onClick={onExitWorkspace}
              className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors flex-shrink-0"
              title="Quitter le Workspace"
            >
              <X size={20} />
            </button>
          )}
        </div>
        <div className="flex flex-col items-center justify-center gap-1 px-2 py-1.5 bg-gray-50 rounded-lg">
          {userIpInfo ? (
            <>
              <div className="flex items-center gap-1">
                {userIpInfo.countryCode !== 'xx' && (
                  <img
                    src={`https://flagcdn.com/16x12/${userIpInfo.countryCode}.png`}
                    alt={userIpInfo.country}
                    className="w-4 h-3"
                  />
                )}
                <span className="text-xs text-gray-600 font-medium">
                  {userIpInfo.country !== 'Unknown' ? userIpInfo.country : `IP: ${userIpInfo.ip}`}
                </span>
              </div>
              {userIpInfo.country !== 'Unknown' && (
                <span className="text-xs text-gray-400">IP: {userIpInfo.ip}</span>
              )}
            </>
          ) : (
            <span className="text-xs text-gray-400">Chargement IP...</span>
          )}
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-4 pb-0">
        <div className="space-y-6">
          {/* Bouton YIRI IA masqué */}
          {/* {!isYiriIAOpen && (
            <div className="mb-6">
              <button
                onClick={onShowYiriIA}
                className="w-full bg-gradient-to-br from-purple-50 to-blue-50 border border-purple-200 hover:border-purple-400 rounded-xl p-4 transition-all hover:shadow-lg cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-purple-500 to-blue-500 rounded-lg flex items-center justify-center">
                    <Sparkles size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">YIRI IA</h3>
                    <p className="text-xs text-gray-600">Ton collègue invisible</p>
                  </div>
                </div>
              </button>
            </div>
          )} */}

          {!isInsightBoardOpen && (userRole === 'dg' || userRole === 'rh') && onShowInsightBoard && (
            <div className="mb-6">
              <button
                onClick={onShowInsightBoard}
                className="w-full bg-gradient-to-br from-blue-50 to-cyan-50 border border-blue-200 hover:border-blue-400 rounded-xl p-4 transition-all hover:shadow-lg cursor-pointer text-left"
              >
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-cyan-500 rounded-lg flex items-center justify-center">
                    <BarChart3 size={20} className="text-white" />
                  </div>
                  <div>
                    <h3 className="text-sm font-bold text-gray-900">Insight Board</h3>
                    <p className="text-xs text-gray-600">Vue dirigeants</p>
                  </div>
                </div>
              </button>
            </div>
          )}

          <div>
            <div className="flex items-center justify-between px-3 py-2 mb-2 bg-gradient-to-r from-green-50 to-green-100 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-bold text-green-900">
                <Folder size={16} />
                Départements
              </div>
            </div>

            <div className="space-y-1">
              {departments.map(dept => (
                <div key={dept.id}>
                  <button
                    onClick={() => toggleDepartment(dept.id, dept.hasAccess)}
                    className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left ${
                      dept.hasAccess
                        ? 'text-gray-700 hover:bg-gray-100'
                        : 'text-gray-400 hover:bg-gray-50'
                    }`}
                  >
                    {dept.hasAccess && expandedDepts.has(dept.id) ? (
                      <ChevronDown size={16} />
                    ) : (
                      <ChevronRight size={16} />
                    )}
                    <Folder size={16} />
                    <span className="flex-1 truncate text-sm">{dept.name}</span>
                    {deptNotifications[dept.id] > 0 && (
                      <span className="bg-red-500 text-white text-xs rounded-full h-5 w-5 flex items-center justify-center font-bold">
                        {deptNotifications[dept.id] > 9 ? '9+' : deptNotifications[dept.id]}
                      </span>
                    )}
                    {!dept.hasAccess && <Lock size={14} />}
                  </button>

                  {dept.hasAccess && expandedDepts.has(dept.id) && (
                    <div className="ml-6 mt-1 pb-2">
                      {deptData[dept.id] ? (
                        <div className="bg-gradient-to-r from-blue-50 to-cyan-50 border border-blue-200 rounded-lg p-3">
                          <div className="flex items-center gap-2 mb-2">
                            <TrendingUp size={14} className="text-blue-600" />
                            <span className="text-xs font-bold text-blue-900">Statistiques</span>
                          </div>
                          <div className="grid grid-cols-2 gap-2">
                            <button
                              onClick={() => onDepartmentContentView?.(dept.id, 'documents')}
                              className="bg-white bg-opacity-50 rounded px-2 py-1 hover:bg-opacity-70 transition-all group cursor-pointer text-left"
                              title="Voir les documents"
                            >
                              <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-600">Documents</div>
                                <Eye size={12} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                {deptData[dept.id].stats.documentsCount}
                              </div>
                            </button>
                            <button
                              onClick={() => onDepartmentContentView?.(dept.id, 'channels')}
                              className="bg-white bg-opacity-50 rounded px-2 py-1 hover:bg-opacity-70 transition-all group cursor-pointer text-left"
                              title="Voir les canaux"
                            >
                              <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-600">Canaux</div>
                                <Eye size={12} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                {deptData[dept.id].stats.channelsCount}
                              </div>
                            </button>
                            <button
                              onClick={() => onDepartmentContentView?.(dept.id, 'posts')}
                              className="bg-white bg-opacity-50 rounded px-2 py-1 hover:bg-opacity-70 transition-all group cursor-pointer text-left"
                              title="Voir les posts"
                            >
                              <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-600">Posts</div>
                                <Eye size={12} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                {deptData[dept.id].stats.postsCount}
                              </div>
                            </button>
                            <button
                              onClick={() => onDepartmentContentView?.(dept.id, 'members')}
                              className="bg-white bg-opacity-50 rounded px-2 py-1 hover:bg-opacity-70 transition-all group cursor-pointer text-left"
                              title="Voir les membres"
                            >
                              <div className="flex items-center justify-between">
                                <div className="text-xs text-gray-600">Membres</div>
                                <Eye size={12} className="text-gray-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                              </div>
                              <div className="text-sm font-bold text-gray-900">
                                {deptData[dept.id].stats.membersCount}
                              </div>
                            </button>
                          </div>
                        </div>
                      ) : (
                        <div className="text-xs text-gray-500 px-3 py-2 text-center">
                          Chargement...
                        </div>
                      )}
                    </div>
                  )}
                </div>
              ))}

              {departments.length === 0 && (
                <div className="text-sm text-gray-500 px-3 py-2">
                  Aucun département
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between px-3 py-2 mb-2 bg-gradient-to-r from-blue-50 to-blue-100 rounded-lg">
              <div className="flex items-center gap-2 text-sm font-bold text-blue-900">
                <Hash size={16} />
                Canaux
              </div>
              <button
                onClick={() => setShowChannelManager(true)}
                className="p-1 text-blue-600 hover:text-blue-700 hover:bg-blue-200 rounded transition-colors"
                title="Gérer les canaux"
              >
                <Plus size={16} />
              </button>
            </div>

            <div className="space-y-1">
              {channels.map(channel => (
                <button
                  key={channel.id}
                  onClick={() => setSelectedChannel(channel)}
                  className={`w-full flex items-center gap-2 px-3 py-2 rounded-lg text-left ${
                    selectedChannel?.id === channel.id
                      ? 'bg-blue-50 text-blue-600 font-medium'
                      : 'text-gray-700 hover:bg-gray-100'
                  }`}
                >
                  {channel.is_private ? (
                    <Lock size={16} />
                  ) : (
                    <Hash size={16} />
                  )}
                  <span className="flex-1 truncate text-sm">{channel.name}</span>
                  {channel.type === 'announcements' && (
                    <span className="text-xs bg-yellow-100 text-yellow-700 px-2 py-0.5 rounded">
                      Annonces
                    </span>
                  )}
                </button>
              ))}

              {channels.length === 0 && (
                <div className="text-sm text-gray-500 px-3 py-2">
                  Aucun canal disponible
                </div>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between px-2 py-1 mb-2">
              <div className="flex items-center gap-2 text-sm font-medium text-gray-700">
                <Users size={16} />
                <span>Employés ({employees.length})</span>
              </div>
              <button className="p-1 hover:bg-gray-100 rounded-lg transition-colors">
                <Bell size={16} className="text-gray-600" />
              </button>
            </div>

            <div className="space-y-1">
              {employees.map(employee => (
                <button
                  key={employee.id}
                  onClick={() => setSelectedEmployee(employee)}
                  className="w-full flex items-center gap-2 px-3 py-2 rounded-lg hover:bg-gray-50 transition-colors cursor-pointer"
                >
                  {employee.photo_url ? (
                    <img
                      src={employee.photo_url}
                      alt={`${employee.first_name} ${employee.last_name}`}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-8 h-8 bg-gray-200 rounded-full flex items-center justify-center">
                      <User size={16} className="text-gray-600" />
                    </div>
                  )}
                  <div className="flex-1 min-w-0 text-left">
                    <div className="text-sm font-medium text-gray-900 truncate">
                      {employee.first_name} {employee.last_name}
                    </div>
                    {employee.position && (
                      <div className="text-xs text-gray-500 truncate">
                        {employee.position}
                      </div>
                    )}
                  </div>
                  <div className="w-2 h-2 bg-green-500 rounded-full" title="En ligne"></div>
                </button>
              ))}

              {employees.length === 0 && (
                <div className="text-sm text-gray-500 px-3 py-2">
                  Aucun employé
                </div>
              )}
            </div>
          </div>

          <div onClick={() => setShowStorageModal(true)} className="cursor-pointer">
            {(companyId || team?.company_id) && (
              <StorageStats companyId={companyId || team?.company_id} minimal={true} />
            )}
          </div>

        </div>
      </div>

      <div className="border-t border-gray-200 p-4 bg-white">
        <div className="text-center text-xs text-gray-500">
          Version 1.1
        </div>
      </div>

      {showChannelManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex items-center justify-between">
              <h2 className="text-xl font-bold text-gray-900">Gestion des canaux</h2>
              <button
                onClick={() => setShowChannelManager(false)}
                className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
              >
                ✕
              </button>
            </div>
            <ChannelManager
              team={team}
              channels={channels}
              onChannelsChange={() => {
                onChannelsChange();
              }}
            />
          </div>
        </div>
      )}

      {showAccessDenied && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-md w-full p-6">
            <div className="flex items-start gap-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <AlertCircle size={24} className="text-red-600" />
              </div>
              <div className="flex-1">
                <h3 className="text-lg font-bold text-gray-900 mb-2">
                  Accès refusé
                </h3>
                <p className="text-gray-600 mb-4">
                  Vous n'avez pas accès à ce département. Veuillez contacter l'administrateur pour obtenir les autorisations nécessaires.
                </p>
                <button
                  onClick={() => setShowAccessDenied(false)}
                  className="w-full px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Compris
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {showStorageModal && (
        <StorageStats
          companyId={companyId}
          onClose={() => setShowStorageModal(false)}
        />
      )}

      {selectedEmployee && (
        <EmployeeProfileModal
          employee={selectedEmployee}
          onClose={() => setSelectedEmployee(null)}
        />
      )}
    </div>
  );
}
