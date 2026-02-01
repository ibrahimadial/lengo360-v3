import { useState, useEffect } from 'react';
import { Plus, Clock, Download, Users, TrendingUp, Calendar, AlertCircle, CheckCircle, Wifi, WifiOff } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useNavigate } from '../../hooks/useNavigate';

export default function TimeTrackingManager() {
  const navigate = useNavigate();
  const [employees, setEmployees] = useState<any[]>([]);
  const [timeEntries, setTimeEntries] = useState<any[]>([]);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [stats, setStats] = useState({
    totalEntries: 0,
    averageHours: 0,
    presentToday: 0,
    lateToday: 0
  });
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    date: new Date().toISOString().split('T')[0],
    check_in: '09:00',
    check_out: '18:00',
    break_duration: 60,
    status: 'present',
    notes: ''
  });

  useEffect(() => {
    fetchData();
  }, [user]);

  const fetchData = async () => {
    if (!user) return;

    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data: employeesData } = await supabase
          .from('employees')
          .select('id, first_name, last_name, position')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active');

        const { data: entriesData } = await supabase
          .from('time_entries')
          .select(`
            *,
            employees:employee_id (first_name, last_name, position)
          `)
          .eq('company_id', profileData.company_id)
          .order('date', { ascending: false })
          .limit(50);

        const { data: integrationsData } = await supabase
          .from('time_tracking_integrations')
          .select('*')
          .eq('company_id', profileData.company_id)
          .eq('is_active', true);

        setEmployees(employeesData || []);
        setTimeEntries(entriesData || []);
        setIntegrations(integrationsData || []);

        const today = new Date().toISOString().split('T')[0];
        const todayEntries = entriesData?.filter(e => e.date === today) || [];
        const totalHours = entriesData?.reduce((sum, e) => sum + (e.total_hours || 0), 0) || 0;

        setStats({
          totalEntries: entriesData?.length || 0,
          averageHours: entriesData?.length ? (totalHours / entriesData.length) : 0,
          presentToday: todayEntries.filter(e => e.status === 'present').length,
          lateToday: todayEntries.filter(e => e.status === 'late').length
        });
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const calculateHours = (checkIn: string, checkOut: string, breakMinutes: number) => {
    const [inH, inM] = checkIn.split(':').map(Number);
    const [outH, outM] = checkOut.split(':').map(Number);
    const totalMinutes = (outH * 60 + outM) - (inH * 60 + inM) - breakMinutes;
    return (totalMinutes / 60).toFixed(2);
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

      const totalHours = calculateHours(formData.check_in, formData.check_out, formData.break_duration);

      const { error } = await supabase
        .from('time_entries')
        .insert([{
          ...formData,
          company_id: profileData.company_id,
          total_hours: parseFloat(totalHours)
        }]);

      if (error) throw error;

      fetchData();
      setShowForm(false);
      setFormData({
        employee_id: '',
        date: new Date().toISOString().split('T')[0],
        check_in: '09:00',
        check_out: '18:00',
        break_duration: 60,
        status: 'present',
        notes: ''
      });
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center shadow-lg">
            <Clock className="text-white" size={24} />
          </div>
          <div>
            <h3 className="text-2xl font-bold text-gray-900">Gestion du Temps</h3>
            <p className="text-gray-600 mt-1">Suivi des présences et horaires de travail</p>
          </div>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors shadow-lg"
        >
          <Plus size={20} />
          Nouvelle entrée
        </button>
      </div>

      {integrations.length > 0 && (
        <div className="bg-gradient-to-br from-green-50 to-white rounded-xl border border-green-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-green-500 rounded-lg flex items-center justify-center">
              <Wifi className="text-white" size={20} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">Intégrations actives</h4>
              <p className="text-sm text-gray-600">
                {integrations.length} système{integrations.length > 1 ? 's' : ''} de pointage connecté{integrations.length > 1 ? 's' : ''}
              </p>
            </div>
            <div className="flex gap-2">
              {integrations.map((int: any) => (
                <div key={int.id} className="px-3 py-1 bg-white border border-green-200 rounded-lg text-sm font-medium text-gray-700">
                  {int.provider_name}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {integrations.length === 0 && (
        <div className="bg-gradient-to-br from-orange-50 to-white rounded-xl border border-orange-200 p-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-orange-500 rounded-lg flex items-center justify-center">
              <WifiOff className="text-white" size={20} />
            </div>
            <div className="flex-1">
              <h4 className="font-semibold text-gray-900">Aucune intégration configurée</h4>
              <p className="text-sm text-gray-600">
                Connectez un système de pointage pour automatiser la gestion du temps
              </p>
            </div>
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-blue-100 rounded-lg flex items-center justify-center">
              <Calendar className="text-blue-600" size={24} />
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-1">Total entrées</p>
          <p className="text-3xl font-bold text-gray-900">{stats.totalEntries}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <TrendingUp className="text-green-600" size={24} />
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-1">Moyenne heures/jour</p>
          <p className="text-3xl font-bold text-gray-900">{stats.averageHours.toFixed(1)}h</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-green-100 rounded-lg flex items-center justify-center">
              <CheckCircle className="text-green-600" size={24} />
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-1">Présents aujourd'hui</p>
          <p className="text-3xl font-bold text-gray-900">{stats.presentToday}</p>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-4">
            <div className="w-12 h-12 bg-orange-100 rounded-lg flex items-center justify-center">
              <AlertCircle className="text-orange-600" size={24} />
            </div>
          </div>
          <p className="text-gray-600 text-sm mb-1">Retards aujourd'hui</p>
          <p className="text-3xl font-bold text-gray-900">{stats.lateToday}</p>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="border-b border-gray-200 px-6 py-4 bg-gray-50">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Users size={20} className="text-gray-600" />
              <h4 className="font-semibold text-gray-900">Historique des pointages</h4>
            </div>
            <button className="flex items-center gap-2 px-3 py-2 text-sm text-gray-600 hover:text-gray-900 hover:bg-gray-100 rounded-lg transition-colors">
              <Download size={18} />
              Exporter
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead className="bg-gray-50 border-b border-gray-200">
              <tr>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Date</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Employé</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Arrivée</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Départ</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Heures</th>
                <th className="px-6 py-4 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Statut</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-200 bg-white">
              {timeEntries.map((entry) => (
                <tr key={entry.id} className="hover:bg-gray-50 transition-colors">
                  <td className="px-6 py-4 text-sm text-gray-900 whitespace-nowrap">
                    {new Date(entry.date).toLocaleDateString('fr-FR', {
                      day: '2-digit',
                      month: 'short',
                      year: 'numeric'
                    })}
                  </td>
                  <td className="px-6 py-4">
                    <div className="flex items-center gap-3">
                      <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-blue-600 rounded-lg flex items-center justify-center text-white text-xs font-semibold">
                        {entry.employees?.first_name?.[0]}{entry.employees?.last_name?.[0]}
                      </div>
                      <div>
                        <p className="text-sm font-medium text-gray-900">
                          {entry.employees?.first_name} {entry.employees?.last_name}
                        </p>
                        <p className="text-xs text-gray-500">{entry.employees?.position}</p>
                      </div>
                    </div>
                  </td>
                  <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap font-medium">{entry.check_in}</td>
                  <td className="px-6 py-4 text-sm text-gray-600 whitespace-nowrap font-medium">{entry.check_out}</td>
                  <td className="px-6 py-4 text-sm font-semibold text-gray-900 whitespace-nowrap">{entry.total_hours}h</td>
                  <td className="px-6 py-4">
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 text-xs font-semibold rounded-full whitespace-nowrap ${
                      entry.status === 'present' ? 'bg-green-100 text-green-800' :
                      entry.status === 'late' ? 'bg-orange-100 text-orange-800' :
                      entry.status === 'half_day' ? 'bg-blue-100 text-blue-800' :
                      'bg-red-100 text-red-800'
                    }`}>
                      {entry.status === 'present' && <CheckCircle size={14} />}
                      {entry.status === 'late' && <AlertCircle size={14} />}
                      {entry.status === 'present' ? 'Présent' :
                       entry.status === 'late' ? 'Retard' :
                       entry.status === 'half_day' ? 'Demi-journée' :
                       'Absent'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {timeEntries.length === 0 && (
            <div className="text-center py-16">
              <div className="w-16 h-16 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Clock size={32} className="text-gray-400" />
              </div>
              <h3 className="text-lg font-semibold text-gray-900 mb-2">Aucune entrée de temps</h3>
              <p className="text-gray-600 mb-4">Commencez par ajouter une entrée de temps ou configurez une intégration</p>
              <button
                onClick={() => setShowForm(true)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
              >
                <Plus size={18} />
                Ajouter une entrée
              </button>
            </div>
          )}
        </div>
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-gradient-to-r from-blue-600 to-blue-700 rounded-t-2xl">
              <h2 className="text-2xl font-bold text-white">Nouvelle entrée de temps</h2>
              <p className="text-blue-100 mt-1">Enregistrer les horaires de travail</p>
            </div>

            <form onSubmit={handleSubmit} className="p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Employé *</label>
                  <select
                    required
                    value={formData.employee_id}
                    onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="">Sélectionner un employé</option>
                    {employees.map(emp => (
                      <option key={emp.id} value={emp.id}>
                        {emp.first_name} {emp.last_name} - {emp.position}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Date *</label>
                  <input
                    type="date"
                    required
                    value={formData.date}
                    onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Heure d'arrivée *</label>
                    <input
                      type="time"
                      required
                      value={formData.check_in}
                      onChange={(e) => setFormData({ ...formData, check_in: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Heure de départ *</label>
                    <input
                      type="time"
                      required
                      value={formData.check_out}
                      onChange={(e) => setFormData({ ...formData, check_out: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Pause (minutes)</label>
                    <input
                      type="number"
                      value={formData.break_duration}
                      onChange={(e) => setFormData({ ...formData, break_duration: parseInt(e.target.value) || 0 })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Statut *</label>
                    <select
                      required
                      value={formData.status}
                      onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                      className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    >
                      <option value="present">Présent</option>
                      <option value="late">Retard</option>
                      <option value="half_day">Demi-journée</option>
                      <option value="absent">Absent</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Notes</label>
                  <textarea
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                    placeholder="Ajouter des notes optionnelles..."
                  />
                </div>

                <div className="bg-gradient-to-br from-blue-50 to-white border-2 border-blue-200 rounded-xl p-4">
                  <div className="flex items-center justify-between">
                    <div className="flex items-center gap-2">
                      <Clock size={20} className="text-blue-600" />
                      <span className="text-sm font-medium text-gray-700">Total heures calculées</span>
                    </div>
                    <span className="text-2xl font-bold text-blue-600">
                      {calculateHours(formData.check_in, formData.check_out, formData.break_duration)}h
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-6 border-t">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-6 py-3 border-2 border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 font-medium transition-colors shadow-lg"
                >
                  Enregistrer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
