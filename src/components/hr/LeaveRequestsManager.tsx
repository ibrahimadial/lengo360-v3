import { useState, useEffect } from 'react';
import { Plus, Calendar, Check, X, Clock, Users, TrendingUp, AlertCircle, XCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { usePermissions } from '../../hooks/usePermissions';

interface LeaveBalance {
  employee_id: string;
  employee_name: string;
  annual_leave_total: number;
  annual_leave_used: number;
  annual_leave_remaining: number;
  sick_leave_used: number;
  other_leave_used: number;
}

interface LeaveRequestsManagerProps {
  isEmployeeView?: boolean;
}

export default function LeaveRequestsManager({ isEmployeeView = false }: LeaveRequestsManagerProps) {
  const [employees, setEmployees] = useState<any[]>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [balances, setBalances] = useState<LeaveBalance[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [activeTab, setActiveTab] = useState<'requests' | 'balances' | 'stats'>('requests');
  const [filterStatus, setFilterStatus] = useState<'all' | 'pending' | 'approved' | 'rejected'>('all');
  const [currentEmployee, setCurrentEmployee] = useState<any>(null);
  const { user } = useAuth();
  const { canManageUsers } = usePermissions();

  const [formData, setFormData] = useState({
    employee_id: '',
    leave_type: 'annual',
    start_date: '',
    end_date: '',
    reason: ''
  });

  useEffect(() => {
    fetchData();
  }, [user, canManageUsers]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id, employee_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: employeesData } = await supabase
          .from('employees')
          .select('id, first_name, last_name')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active');

        const { data: requestsData } = await supabase
          .from('leave_requests')
          .select(`
            *,
            employees:employee_id (first_name, last_name)
          `)
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        setEmployees(employeesData || []);
        setRequests(requestsData || []);

        const currentEmp = employeesData?.find(emp => emp.id === profileData.employee_id);
        setCurrentEmployee(currentEmp);

        if (currentEmp && !canManageUsers) {
          setFormData(prev => ({ ...prev, employee_id: currentEmp.id }));
        }

        calculateBalances(employeesData || [], requestsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const calculateBalances = (employeesData: any[], requestsData: any[]) => {
    const balanceMap = new Map<string, LeaveBalance>();

    employeesData.forEach(emp => {
      const approvedRequests = requestsData.filter(
        req => req.employee_id === emp.id && req.status === 'approved'
      );

      const annualUsed = approvedRequests
        .filter(req => req.leave_type === 'annual')
        .reduce((sum, req) => sum + (req.total_days || 0), 0);

      const sickUsed = approvedRequests
        .filter(req => req.leave_type === 'sick')
        .reduce((sum, req) => sum + (req.total_days || 0), 0);

      const otherUsed = approvedRequests
        .filter(req => ['maternity', 'unpaid', 'other'].includes(req.leave_type))
        .reduce((sum, req) => sum + (req.total_days || 0), 0);

      const annualTotal = 30;

      balanceMap.set(emp.id, {
        employee_id: emp.id,
        employee_name: `${emp.first_name} ${emp.last_name}`,
        annual_leave_total: annualTotal,
        annual_leave_used: annualUsed,
        annual_leave_remaining: annualTotal - annualUsed,
        sick_leave_used: sickUsed,
        other_leave_used: otherUsed
      });
    });

    setBalances(Array.from(balanceMap.values()));
  };

  const calculateDays = (start: string, end: string) => {
    const startDate = new Date(start);
    const endDate = new Date(end);
    const diffTime = Math.abs(endDate.getTime() - startDate.getTime());
    return Math.ceil(diffTime / (1000 * 60 * 60 * 24)) + 1;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const totalDays = calculateDays(formData.start_date, formData.end_date);

      if (formData.leave_type === 'annual') {
        const employeeBalance = balances.find(b => b.employee_id === formData.employee_id);
        if (employeeBalance && totalDays > employeeBalance.annual_leave_remaining) {
          alert(`Solde de congés insuffisant. Jours restants: ${employeeBalance.annual_leave_remaining}`);
          return;
        }
      }

      const { error } = await supabase
        .from('leave_requests')
        .insert([{
          ...formData,
          company_id: profileData.company_id,
          total_days: totalDays,
          status: 'pending'
        }]);

      if (error) throw error;

      fetchData();
      setShowForm(false);
      setFormData({
        employee_id: currentEmployee && !canManageUsers ? currentEmployee.id : '',
        leave_type: 'annual',
        start_date: '',
        end_date: '',
        reason: ''
      });
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleApprove = async (id: string) => {
    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'approved',
          approved_at: new Date().toISOString()
        })
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleReject = async (id: string) => {
    const reason = prompt('Raison du rejet:');
    if (!reason) return;

    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'rejected',
          rejection_reason: reason
        })
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleCancel = async (id: string) => {
    if (!confirm('Voulez-vous annuler cette demande de congé ?')) return;

    try {
      const { error } = await supabase
        .from('leave_requests')
        .update({
          status: 'rejected',
          rejection_reason: 'Annulée par l\'employé'
        })
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const getFilteredRequests = () => {
    if (filterStatus === 'all') return requests;
    return requests.filter(req => req.status === filterStatus);
  };

  const getStats = () => {
    const totalRequests = requests.length;
    const pendingRequests = requests.filter(r => r.status === 'pending').length;
    const approvedRequests = requests.filter(r => r.status === 'approved').length;
    const totalDaysUsed = requests
      .filter(r => r.status === 'approved')
      .reduce((sum, r) => sum + (r.total_days || 0), 0);

    return { totalRequests, pendingRequests, approvedRequests, totalDaysUsed };
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  const stats = getStats();
  const filteredRequests = getFilteredRequests();

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
        <div>
          <h3 className="text-xl font-bold text-gray-900">Gestion des Congés & Absences</h3>
          <p className="text-gray-600 mt-1">Demandes, validations et soldes automatiques</p>
        </div>
        <button
          onClick={() => {
            if (currentEmployee && !canManageUsers) {
              setFormData(prev => ({ ...prev, employee_id: currentEmployee.id }));
            }
            setShowForm(true);
          }}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvelle demande
        </button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Total demandes</p>
              <p className="text-2xl font-bold text-gray-900 mt-1">{stats.totalRequests}</p>
            </div>
            <div className="p-3 bg-blue-100 rounded-lg">
              <Calendar size={24} className="text-blue-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">En attente</p>
              <p className="text-2xl font-bold text-yellow-600 mt-1">{stats.pendingRequests}</p>
            </div>
            <div className="p-3 bg-yellow-100 rounded-lg">
              <Clock size={24} className="text-yellow-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Approuvées</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{stats.approvedRequests}</p>
            </div>
            <div className="p-3 bg-green-100 rounded-lg">
              <Check size={24} className="text-green-600" />
            </div>
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-4">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Jours pris</p>
              <p className="text-2xl font-bold text-purple-600 mt-1">{stats.totalDaysUsed}</p>
            </div>
            <div className="p-3 bg-purple-100 rounded-lg">
              <TrendingUp size={24} className="text-purple-600" />
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200">
        <div className="border-b border-gray-200">
          <div className="flex">
            <button
              onClick={() => setActiveTab('requests')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
                activeTab === 'requests'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Demandes
            </button>
            <button
              onClick={() => setActiveTab('balances')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
                activeTab === 'balances'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Soldes
            </button>
            <button
              onClick={() => setActiveTab('stats')}
              className={`flex-1 px-6 py-4 text-sm font-semibold transition-colors ${
                activeTab === 'stats'
                  ? 'text-blue-600 border-b-2 border-blue-600'
                  : 'text-gray-600 hover:text-gray-900'
              }`}
            >
              Statistiques
            </button>
          </div>
        </div>

        <div className="p-6">
          {activeTab === 'requests' && (
            <div className="space-y-4">
              <div className="flex gap-2">
                <button
                  onClick={() => setFilterStatus('all')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'all'
                      ? 'bg-blue-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Toutes
                </button>
                <button
                  onClick={() => setFilterStatus('pending')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'pending'
                      ? 'bg-yellow-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  En attente
                </button>
                <button
                  onClick={() => setFilterStatus('approved')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'approved'
                      ? 'bg-green-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Approuvées
                </button>
                <button
                  onClick={() => setFilterStatus('rejected')}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                    filterStatus === 'rejected'
                      ? 'bg-red-600 text-white'
                      : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                  }`}
                >
                  Rejetées
                </button>
              </div>

              <div className="grid gap-4">
                {filteredRequests.map((request) => (
                  <div key={request.id} className="bg-gray-50 rounded-xl border border-gray-200 p-6">
                    <div className="flex items-start justify-between">
                      <div className="flex items-start gap-4 flex-1">
                        <div className="p-3 bg-green-100 rounded-lg">
                          <Calendar size={24} className="text-green-600" />
                        </div>
                        <div className="flex-1">
                          <h4 className="font-semibold text-gray-900 mb-1">
                            {request.employees?.first_name} {request.employees?.last_name}
                          </h4>
                          <div className="space-y-1 text-sm text-gray-600">
                            <p>
                              <span className="font-medium">Type:</span> {
                                request.leave_type === 'annual' ? 'Congé annuel' :
                                request.leave_type === 'sick' ? 'Congé maladie' :
                                request.leave_type === 'maternity' ? 'Congé maternité' :
                                request.leave_type === 'unpaid' ? 'Congé sans solde' :
                                'Autre'
                              }
                            </p>
                            <p>
                              <span className="font-medium">Période:</span> {new Date(request.start_date).toLocaleDateString('fr-FR')}
                              {' au '} {new Date(request.end_date).toLocaleDateString('fr-FR')}
                            </p>
                            <p>
                              <span className="font-medium">Durée:</span> {request.total_days} jour(s)
                            </p>
                            {request.reason && <p><span className="font-medium">Raison:</span> {request.reason}</p>}
                            {request.rejection_reason && (
                              <p className="text-red-600">
                                <span className="font-medium">Motif de rejet:</span> {request.rejection_reason}
                              </p>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex items-center gap-2">
                        <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                          request.status === 'approved' ? 'bg-green-100 text-green-800' :
                          request.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-yellow-100 text-yellow-800'
                        }`}>
                          {request.status === 'approved' ? 'Approuvé' :
                           request.status === 'rejected' ? 'Rejeté' :
                           'En attente'}
                        </span>
                        {request.status === 'pending' && (
                          <>
                            {canManageUsers && !isEmployeeView && (
                              <>
                                <button
                                  onClick={() => handleApprove(request.id)}
                                  className="p-2 text-green-600 hover:bg-green-50 rounded-lg"
                                  title="Approuver"
                                >
                                  <Check size={20} />
                                </button>
                                <button
                                  onClick={() => handleReject(request.id)}
                                  className="p-2 text-red-600 hover:bg-red-50 rounded-lg"
                                  title="Rejeter"
                                >
                                  <X size={20} />
                                </button>
                              </>
                            )}
                            {(isEmployeeView || !canManageUsers) && request.employee_id === currentEmployee?.id && (
                              <button
                                onClick={() => handleCancel(request.id)}
                                className="p-2 text-orange-600 hover:bg-orange-50 rounded-lg"
                                title="Annuler"
                              >
                                <XCircle size={20} />
                              </button>
                            )}
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                ))}

                {filteredRequests.length === 0 && (
                  <div className="text-center py-12 bg-gray-50 rounded-xl">
                    <Calendar size={48} className="mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600">Aucune demande trouvée</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'balances' && (
            <div className="space-y-4">
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-4 flex items-start gap-3">
                <AlertCircle size={20} className="text-blue-600 mt-0.5 flex-shrink-0" />
                <div className="text-sm text-blue-900">
                  <p className="font-semibold mb-1">Calcul automatique des soldes</p>
                  <p>Les soldes sont calculés automatiquement en fonction des congés approuvés. Le solde initial est défini dans le profil de chaque employé.</p>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full">
                  <thead className="bg-gray-50">
                    <tr>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Employé
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Congés annuels
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Jours pris
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Jours restants
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Congés maladie
                      </th>
                      <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                        Autres absences
                      </th>
                    </tr>
                  </thead>
                  <tbody className="bg-white divide-y divide-gray-200">
                    {balances.map((balance) => (
                      <tr key={balance.employee_id} className="hover:bg-gray-50">
                        <td className="px-6 py-4 whitespace-nowrap">
                          <div className="flex items-center">
                            <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center">
                              <Users size={20} className="text-blue-600" />
                            </div>
                            <div className="ml-4">
                              <div className="text-sm font-medium text-gray-900">{balance.employee_name}</div>
                            </div>
                          </div>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm font-semibold text-gray-900">{balance.annual_leave_total} jours</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900">{balance.annual_leave_used} jours</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className={`text-sm font-semibold ${
                            balance.annual_leave_remaining < 5 ? 'text-red-600' :
                            balance.annual_leave_remaining < 10 ? 'text-yellow-600' :
                            'text-green-600'
                          }`}>
                            {balance.annual_leave_remaining} jours
                          </span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900">{balance.sick_leave_used} jours</span>
                        </td>
                        <td className="px-6 py-4 whitespace-nowrap">
                          <span className="text-sm text-gray-900">{balance.other_leave_used} jours</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>

                {balances.length === 0 && (
                  <div className="text-center py-12 bg-gray-50 rounded-xl mt-4">
                    <Users size={48} className="mx-auto text-gray-400 mb-3" />
                    <p className="text-gray-600">Aucun employé trouvé</p>
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'stats' && (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-xl p-6 border border-blue-200">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">Répartition par type</h4>
                  <div className="space-y-3">
                    {['annual', 'sick', 'maternity', 'unpaid'].map(type => {
                      const count = requests.filter(r => r.leave_type === type && r.status === 'approved').length;
                      const days = requests
                        .filter(r => r.leave_type === type && r.status === 'approved')
                        .reduce((sum, r) => sum + (r.total_days || 0), 0);

                      return (
                        <div key={type} className="flex items-center justify-between">
                          <span className="text-sm font-medium text-gray-700">
                            {type === 'annual' ? 'Congés annuels' :
                             type === 'sick' ? 'Congés maladie' :
                             type === 'maternity' ? 'Congés maternité' :
                             'Congés sans solde'}
                          </span>
                          <span className="text-sm font-bold text-gray-900">{count} ({days} jours)</span>
                        </div>
                      );
                    })}
                  </div>
                </div>

                <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-xl p-6 border border-green-200">
                  <h4 className="text-lg font-semibold text-gray-900 mb-4">Statut des demandes</h4>
                  <div className="space-y-3">
                    {['pending', 'approved', 'rejected'].map(status => {
                      const count = requests.filter(r => r.status === status).length;
                      const percentage = requests.length > 0 ? ((count / requests.length) * 100).toFixed(1) : 0;

                      return (
                        <div key={status}>
                          <div className="flex items-center justify-between mb-1">
                            <span className="text-sm font-medium text-gray-700">
                              {status === 'pending' ? 'En attente' :
                               status === 'approved' ? 'Approuvées' :
                               'Rejetées'}
                            </span>
                            <span className="text-sm font-bold text-gray-900">{count} ({percentage}%)</span>
                          </div>
                          <div className="w-full bg-gray-200 rounded-full h-2">
                            <div
                              className={`h-2 rounded-full ${
                                status === 'pending' ? 'bg-yellow-500' :
                                status === 'approved' ? 'bg-green-500' :
                                'bg-red-500'
                              }`}
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-xl p-6 border border-purple-200">
                <h4 className="text-lg font-semibold text-gray-900 mb-4">Top 5 - Employés avec le plus de congés</h4>
                <div className="space-y-3">
                  {balances
                    .sort((a, b) => b.annual_leave_used - a.annual_leave_used)
                    .slice(0, 5)
                    .map((balance, index) => (
                      <div key={balance.employee_id} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="text-lg font-bold text-purple-600">#{index + 1}</span>
                          <span className="text-sm font-medium text-gray-900">{balance.employee_name}</span>
                        </div>
                        <span className="text-sm font-bold text-gray-900">
                          {balance.annual_leave_used} / {balance.annual_leave_total} jours
                        </span>
                      </div>
                    ))}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h2 className="text-2xl font-bold text-white">Nouvelle demande de congé</h2>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                  {canManageUsers ? (
                    <select
                      required
                      value={formData.employee_id}
                      onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Sélectionner un employé</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name}
                        </option>
                      ))}
                    </select>
                  ) : (
                    <>
                      <input
                        type="text"
                        disabled
                        value={
                          currentEmployee
                            ? `${currentEmployee.first_name} ${currentEmployee.last_name}`
                            : employees.find(emp => emp.id === formData.employee_id)
                              ? `${employees.find(emp => emp.id === formData.employee_id)!.first_name} ${employees.find(emp => emp.id === formData.employee_id)!.last_name}`
                              : 'Aucun employé associé'
                        }
                        className="w-full px-4 py-2 border border-gray-300 rounded-lg bg-gray-100 text-gray-600 cursor-not-allowed font-medium"
                      />
                      <input type="hidden" name="employee_id" value={formData.employee_id} />
                    </>
                  )}
                </div>

                {formData.employee_id && (
                  <div className="bg-blue-50 border border-blue-200 rounded-lg p-4">
                    {balances.find(b => b.employee_id === formData.employee_id) && (
                      <p className="text-sm text-blue-900">
                        <span className="font-semibold">Solde de congés: </span>
                        {balances.find(b => b.employee_id === formData.employee_id)?.annual_leave_remaining} jours restants
                      </p>
                    )}
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Type de congé / absence *</label>
                  <select
                    required
                    value={formData.leave_type}
                    onChange={(e) => setFormData({ ...formData, leave_type: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="annual">Congé annuel</option>
                    <option value="sick">Congé maladie</option>
                    <option value="maternity">Congé maternité</option>
                    <option value="unpaid">Congé sans solde</option>
                    <option value="other">Autre absence</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date de début *</label>
                    <input
                      type="date"
                      required
                      value={formData.start_date}
                      onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Date de fin *</label>
                    <input
                      type="date"
                      required
                      value={formData.end_date}
                      onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                </div>

                {formData.start_date && formData.end_date && (
                  <div className="bg-green-50 border border-green-200 rounded-lg p-4">
                    <p className="text-sm text-green-900">
                      <span className="font-semibold">Durée: </span>
                      {calculateDays(formData.start_date, formData.end_date)} jour(s)
                    </p>
                  </div>
                )}

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">
                    {formData.leave_type === 'other' ? 'Motif *' : 'Raison'}
                  </label>
                  <textarea
                    required={formData.leave_type === 'other'}
                    value={formData.reason}
                    onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder={formData.leave_type === 'other' ? 'Précisez le motif de cette absence...' : 'Motif de la demande...'}
                  />
                  {formData.leave_type === 'other' && (
                    <p className="text-xs text-gray-500 mt-1">
                      * Le motif est obligatoire pour les autres absences
                    </p>
                  )}
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => {
                    setShowForm(false);
                    setFormData({
                      employee_id: currentEmployee && !canManageUsers ? currentEmployee.id : '',
                      leave_type: 'annual',
                      start_date: '',
                      end_date: '',
                      reason: ''
                    });
                  }}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Soumettre
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
