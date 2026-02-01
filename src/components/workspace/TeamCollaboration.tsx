import { useState, useEffect } from 'react';
import { User, Mail, Phone, MessageCircle, Video, MoreVertical, Search, MessageSquare, X, Minus } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface TeamCollaborationProps {
  employees: any[];
  departmentFilter?: string | null;
}

export default function TeamCollaboration({ employees, departmentFilter }: TeamCollaborationProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<'all' | 'online' | 'offline'>('all');
  const [showChatModal, setShowChatModal] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<any>(null);
  const [chatMessage, setChatMessage] = useState('');
  const [messages, setMessages] = useState<any[]>([]);
  const [isChatMinimized, setIsChatMinimized] = useState(false);
  const [employeesWithDepts, setEmployeesWithDepts] = useState<any[]>([]);

  // Charger les départements des employés
  useEffect(() => {
    const loadEmployeeDepartments = async () => {
      if (!employees.length) {
        setEmployeesWithDepts([]);
        return;
      }

      const employeeIds = employees.map(e => e.id);
      const { data } = await supabase
        .from('employees')
        .select('id, department_id')
        .in('id', employeeIds);

      const deptMap = new Map(data?.map(d => [d.id, d.department_id]) || []);
      const enriched = employees.map(emp => ({
        ...emp,
        department_id: deptMap.get(emp.id) || null
      }));

      setEmployeesWithDepts(enriched);
    };

    loadEmployeeDepartments();
  }, [employees]);

  const filteredEmployees = employeesWithDepts.filter(emp => {
    const matchesSearch =
      emp.first_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.last_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      emp.position?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesDepartment = !departmentFilter || emp.department_id === departmentFilter;

    return matchesSearch && matchesDepartment;
  });

  return (
    <div className="h-full overflow-y-auto p-6">
      <div className="max-w-7xl mx-auto">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 mb-6">
          <div className="flex items-center justify-between gap-4">
            <div className="flex-1 relative">
              <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
              <input
                type="text"
                placeholder="Rechercher un collègue..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div className="flex gap-2">
              <button
                onClick={() => setFilterStatus('all')}
                className={`px-4 py-2 rounded-lg text-sm ${
                  filterStatus === 'all'
                    ? 'bg-blue-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                Tous ({employees.length})
              </button>
              <button
                onClick={() => setFilterStatus('online')}
                className={`px-4 py-2 rounded-lg text-sm ${
                  filterStatus === 'online'
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                En ligne
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredEmployees.map((employee) => (
            <div key={employee.id} className="bg-white rounded-xl shadow-sm border border-gray-200 p-6 hover:shadow-md transition-shadow">
              <div className="flex items-start gap-4 mb-4">
                <div className="relative">
                  {employee.photo_url ? (
                    <img
                      src={employee.photo_url}
                      alt={`${employee.first_name} ${employee.last_name}`}
                      className="w-16 h-16 rounded-full object-cover"
                    />
                  ) : (
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-400 to-blue-600 rounded-full flex items-center justify-center">
                      <span className="text-white font-bold text-xl">
                        {employee.first_name[0]}{employee.last_name[0]}
                      </span>
                    </div>
                  )}
                  <div className="absolute bottom-0 right-0 w-4 h-4 bg-green-500 border-2 border-white rounded-full"></div>
                </div>

                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-gray-900 truncate">
                    {employee.first_name} {employee.last_name}
                  </h3>
                  {employee.position && (
                    <p className="text-sm text-gray-600 truncate">{employee.position}</p>
                  )}
                  <p className="text-xs text-green-600 mt-1">En ligne</p>
                </div>

                <button className="p-2 text-gray-400 hover:text-gray-600 hover:bg-gray-100 rounded-lg">
                  <MoreVertical size={20} />
                </button>
              </div>

              {employee.email && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-2">
                  <Mail size={16} />
                  <span className="truncate">{employee.email}</span>
                </div>
              )}

              {employee.phone && (
                <div className="flex items-center gap-2 text-sm text-gray-600 mb-4">
                  <Phone size={16} />
                  <span>{employee.phone}</span>
                </div>
              )}

              <div className="flex gap-2 pt-4 border-t border-gray-200">
                <button
                  onClick={() => {
                    setSelectedEmployee(employee);
                    setShowChatModal(true);
                    setMessages([]);
                  }}
                  className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 rounded-lg hover:bg-blue-100 text-sm">
                  <MessageSquare size={16} />
                  Chat
                </button>

                <button
                  onClick={() => alert('Fonction vidéo bientôt disponible')}
                  className="flex items-center justify-center gap-2 px-3 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 text-sm">
                  <Video size={16} />
                </button>

                <a
                  href={`mailto:${employee.email}`}
                  className="flex items-center justify-center gap-2 px-3 py-2 bg-green-50 text-green-600 rounded-lg hover:bg-green-100 text-sm"
                >
                  <Mail size={16} />
                </a>
              </div>
            </div>
          ))}
        </div>

        {filteredEmployees.length === 0 && (
          <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
            <User size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucun employé trouvé</p>
          </div>
        )}
      </div>

      {showChatModal && selectedEmployee && (
        <div className={`fixed z-50 transition-all duration-300 ${
          isChatMinimized
            ? 'bottom-0 right-4 w-80'
            : 'bottom-0 right-4 w-96 h-[600px]'
        }`}>
          <div className="bg-white rounded-t-xl shadow-2xl flex flex-col h-full border border-gray-200">
            <div className="flex items-center justify-between p-3 border-b border-gray-200 bg-gradient-to-r from-blue-500 to-blue-600 rounded-t-xl cursor-pointer" onClick={() => setIsChatMinimized(!isChatMinimized)}>
              <div className="flex items-center gap-2 flex-1 min-w-0">
                {selectedEmployee.photo_url ? (
                  <img
                    src={selectedEmployee.photo_url}
                    alt={`${selectedEmployee.first_name} ${selectedEmployee.last_name}`}
                    className="w-8 h-8 rounded-full object-cover border-2 border-white flex-shrink-0"
                  />
                ) : (
                  <div className="w-8 h-8 bg-white rounded-full flex items-center justify-center flex-shrink-0">
                    <span className="text-blue-600 font-bold text-xs">
                      {selectedEmployee.first_name[0]}{selectedEmployee.last_name[0]}
                    </span>
                  </div>
                )}
                <div className="min-w-0 flex-1">
                  <h3 className="font-semibold text-white text-sm truncate">
                    {selectedEmployee.first_name} {selectedEmployee.last_name}
                  </h3>
                  {selectedEmployee.position && (
                    <p className="text-xs text-blue-100 truncate">{selectedEmployee.position}</p>
                  )}
                </div>
              </div>
              <div className="flex items-center gap-1 flex-shrink-0" onClick={(e) => e.stopPropagation()}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsChatMinimized(!isChatMinimized);
                  }}
                  className="p-1.5 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  title={isChatMinimized ? 'Agrandir' : 'Réduire'}
                >
                  <Minus size={18} />
                </button>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    setShowChatModal(false);
                    setSelectedEmployee(null);
                    setChatMessage('');
                    setIsChatMinimized(false);
                  }}
                  className="p-1.5 text-white hover:bg-white hover:bg-opacity-20 rounded transition-colors"
                  title="Fermer"
                >
                  <X size={18} />
                </button>
              </div>
            </div>

            {!isChatMinimized && (
              <div className="flex-1 overflow-y-auto p-4 bg-gray-50">
                {messages.length === 0 ? (
                  <div className="text-center py-12">
                    <MessageSquare size={48} className="mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600">Aucun message</p>
                    <p className="text-sm text-gray-500 mt-1">Commencez la conversation</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {messages.map((msg, index) => (
                      <div
                        key={index}
                        className={`flex ${msg.isMine ? 'justify-end' : 'justify-start'}`}
                      >
                        <div
                          className={`max-w-xs md:max-w-md px-4 py-2 rounded-lg ${
                            msg.isMine
                              ? 'bg-blue-600 text-white'
                              : 'bg-white text-gray-900 border border-gray-200'
                          }`}
                        >
                          <p className="text-sm">{msg.text}</p>
                          <p className={`text-xs mt-1 ${msg.isMine ? 'text-blue-100' : 'text-gray-500'}`}>
                            {msg.time}
                          </p>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}

            {!isChatMinimized && (
              <div className="p-3 border-t border-gray-200 bg-white">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={chatMessage}
                  onChange={(e) => setChatMessage(e.target.value)}
                  onKeyPress={(e) => {
                    if (e.key === 'Enter' && chatMessage.trim()) {
                      setMessages([
                        ...messages,
                        {
                          text: chatMessage,
                          time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                          isMine: true
                        }
                      ]);
                      setChatMessage('');
                    }
                  }}
                  placeholder="Écrivez votre message..."
                  className="flex-1 px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
                <button
                  onClick={() => {
                    if (chatMessage.trim()) {
                      setMessages([
                        ...messages,
                        {
                          text: chatMessage,
                          time: new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' }),
                          isMine: true
                        }
                      ]);
                      setChatMessage('');
                    }
                  }}
                  className="px-6 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium"
                >
                  Envoyer
                </button>
              </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
