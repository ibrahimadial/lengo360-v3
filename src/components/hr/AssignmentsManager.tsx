import { useState, useEffect } from 'react';
import { Users, Plus, X, Calendar, UserCheck, Briefcase, Building, FolderKanban, Clock, Eye, Edit, Trash2, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Assignment {
  id: string;
  employee_id: string;
  employee_name?: string;
  assignment_type: string;
  from_value: string | null;
  to_value: string;
  start_date: string;
  end_date: string | null;
  reason: string | null;
  notes: string | null;
  status: string;
  created_at: string;
}

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  employee_number: string;
  position: string;
  department_id: string;
}

interface AssignmentsManagerProps {
  isEmployeeView?: boolean;
}

export default function AssignmentsManager({ isEmployeeView = false }: AssignmentsManagerProps) {
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [typeFilter, setTypeFilter] = useState('all');
  const [statusFilter, setStatusFilter] = useState('active');
  const [showModal, setShowModal] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [selectedAssignment, setSelectedAssignment] = useState<Assignment | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    employee_id: '',
    assignment_type: 'position',
    from_value: '',
    to_value: '',
    start_date: new Date().toISOString().split('T')[0],
    end_date: '',
    reason: '',
    notes: '',
    status: 'active'
  });

  const assignmentTypes = [
    { value: 'position', label: 'Poste', icon: Briefcase, color: 'blue' },
    { value: 'department', label: 'Département', icon: Building, color: 'green' },
    { value: 'project', label: 'Projet', icon: FolderKanban, color: 'purple' },
    { value: 'team', label: 'Équipe', icon: Users, color: 'orange' },
    { value: 'temporary', label: 'Temporaire', icon: Clock, color: 'yellow' }
  ];

  useEffect(() => {
    if (user) {
      fetchEmployees();
      fetchAssignments();
    }
  }, [user]);

  const fetchEmployees = async () => {
    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employees')
        .select('id, first_name, last_name, employee_number, position, department_id')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (error) throw error;
      setEmployees(data || []);
    } catch (error) {
    }
  };

  const fetchAssignments = async () => {
    try {
      setLoading(true);
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data, error } = await supabase
        .from('employee_assignments')
        .select(`
          *,
          employees!inner(
            first_name,
            last_name,
            employee_number,
            company_id
          )
        `)
        .eq('company_id', profile.company_id)
        .order('start_date', { ascending: false });

      if (error) throw error;

      const formattedData = data?.map(assignment => ({
        ...assignment,
        employee_name: `${assignment.employees.first_name} ${assignment.employees.last_name}`
      })) || [];

      setAssignments(formattedData);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .single();

      if (!profile?.company_id) return;

      const { data: employee } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      const assignmentData = {
        company_id: profile.company_id,
        employee_id: formData.employee_id,
        assignment_type: formData.assignment_type,
        from_value: formData.from_value || null,
        to_value: formData.to_value,
        start_date: formData.start_date,
        end_date: formData.end_date || null,
        reason: formData.reason || null,
        notes: formData.notes || null,
        status: formData.status,
        assigned_by: employee?.id || null
      };

      if (isEditing && selectedAssignment) {
        const { error } = await supabase
          .from('employee_assignments')
          .update(assignmentData)
          .eq('id', selectedAssignment.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('employee_assignments')
          .insert(assignmentData);

        if (error) throw error;
      }

      setShowModal(false);
      resetForm();
      fetchAssignments();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement de l\'affectation');
    }
  };

  const handleEdit = (assignment: Assignment) => {
    setSelectedAssignment(assignment);
    setFormData({
      employee_id: assignment.employee_id,
      assignment_type: assignment.assignment_type,
      from_value: assignment.from_value || '',
      to_value: assignment.to_value,
      start_date: assignment.start_date,
      end_date: assignment.end_date || '',
      reason: assignment.reason || '',
      notes: assignment.notes || '',
      status: assignment.status
    });
    setIsEditing(true);
    setShowModal(true);
  };

  const handleDelete = async (assignmentId: string) => {
    if (!confirm('Voulez-vous supprimer cette affectation ?')) return;

    try {
      const { error } = await supabase
        .from('employee_assignments')
        .delete()
        .eq('id', assignmentId);

      if (error) throw error;
      fetchAssignments();
    } catch (error) {
    }
  };

  const handleComplete = async (assignmentId: string) => {
    try {
      const { error } = await supabase
        .from('employee_assignments')
        .update({
          status: 'completed',
          end_date: new Date().toISOString().split('T')[0]
        })
        .eq('id', assignmentId);

      if (error) throw error;
      fetchAssignments();
    } catch (error) {
    }
  };

  const resetForm = () => {
    setFormData({
      employee_id: '',
      assignment_type: 'position',
      from_value: '',
      to_value: '',
      start_date: new Date().toISOString().split('T')[0],
      end_date: '',
      reason: '',
      notes: '',
      status: 'active'
    });
    setIsEditing(false);
    setSelectedAssignment(null);
  };

  const filteredAssignments = assignments.filter(assignment => {
    const matchesSearch =
      assignment.employee_name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      assignment.to_value.toLowerCase().includes(searchTerm.toLowerCase()) ||
      assignment.from_value?.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesType = typeFilter === 'all' || assignment.assignment_type === typeFilter;
    const matchesStatus = statusFilter === 'all' || assignment.status === statusFilter;

    return matchesSearch && matchesType && matchesStatus;
  });

  const getTypeInfo = (type: string) => {
    return assignmentTypes.find(t => t.value === type) || {
      label: type,
      icon: Users,
      color: 'gray'
    };
  };

  const getStatusBadge = (status: string) => {
    const statusConfig: Record<string, { label: string; className: string }> = {
      active: { label: 'En cours', className: 'bg-green-100 text-green-800' },
      completed: { label: 'Terminée', className: 'bg-blue-100 text-blue-800' },
      cancelled: { label: 'Annulée', className: 'bg-red-100 text-red-800' }
    };

    const config = statusConfig[status] || { label: status, className: 'bg-gray-100 text-gray-800' };

    return (
      <span className={`px-2 py-1 text-xs font-semibold rounded-full ${config.className}`}>
        {config.label}
      </span>
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-lg font-semibold text-gray-900">Affectations des Employés</h3>
          <p className="text-sm text-gray-600">
            {isEmployeeView ? 'Consulter vos affectations' : 'Historique des mutations et affectations'}
          </p>
        </div>
        {!isEmployeeView && (
          <button
            onClick={() => {
              resetForm();
              setShowModal(true);
            }}
            className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={20} />
            <span>Nouvelle affectation</span>
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>

        <select
          value={typeFilter}
          onChange={(e) => setTypeFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Tous les types</option>
          {assignmentTypes.map(type => (
            <option key={type.value} value={type.value}>{type.label}</option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Tous les statuts</option>
          <option value="active">En cours</option>
          <option value="completed">Terminées</option>
          <option value="cancelled">Annulées</option>
        </select>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="min-w-full divide-y divide-gray-200">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Employé
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Type
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  De → Vers
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Période
                </th>
                <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Statut
                </th>
                <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="bg-white divide-y divide-gray-200">
              {filteredAssignments.map((assignment) => {
                const typeInfo = getTypeInfo(assignment.assignment_type);
                const TypeIcon = typeInfo.icon;

                return (
                  <tr key={assignment.id}>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm font-medium text-gray-900">
                        {assignment.employee_name}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="flex items-center gap-2">
                        <TypeIcon size={18} className={`text-${typeInfo.color}-600`} />
                        <span className="text-sm text-gray-900">{typeInfo.label}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4">
                      <div className="text-sm">
                        {assignment.from_value && (
                          <span className="text-gray-500">{assignment.from_value} → </span>
                        )}
                        <span className="font-medium text-gray-900">{assignment.to_value}</span>
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      <div className="text-sm text-gray-900">
                        {new Date(assignment.start_date).toLocaleDateString('fr-FR')}
                        {assignment.end_date && (
                          <> → {new Date(assignment.end_date).toLocaleDateString('fr-FR')}</>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap">
                      {getStatusBadge(assignment.status)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                      <div className="flex items-center justify-end gap-2">
                        <button
                          onClick={() => {
                            setSelectedAssignment(assignment);
                            setShowDetailsModal(true);
                          }}
                          className="text-blue-600 hover:text-blue-900"
                          title="Détails"
                        >
                          <Eye size={18} />
                        </button>
                        {!isEmployeeView && assignment.status === 'active' && (
                          <>
                            <button
                              onClick={() => handleEdit(assignment)}
                              className="text-gray-600 hover:text-gray-900"
                              title="Modifier"
                            >
                              <Edit size={18} />
                            </button>
                            <button
                              onClick={() => handleComplete(assignment.id)}
                              className="text-green-600 hover:text-green-900"
                              title="Terminer"
                            >
                              <UserCheck size={18} />
                            </button>
                          </>
                        )}
                        {!isEmployeeView && (
                          <button
                            onClick={() => handleDelete(assignment.id)}
                            className="text-red-600 hover:text-red-900"
                            title="Supprimer"
                          >
                            <Trash2 size={18} />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          {filteredAssignments.length === 0 && (
            <div className="text-center py-12">
              <Users className="mx-auto h-12 w-12 text-gray-400" />
              <h3 className="mt-2 text-sm font-medium text-gray-900">Aucune affectation</h3>
              <p className="mt-1 text-sm text-gray-500">Commencez par créer une affectation.</p>
            </div>
          )}
        </div>
      </div>

      {showModal && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {isEditing ? 'Modifier l\'affectation' : 'Nouvelle affectation'}
              </h3>
              <button
                onClick={() => {
                  setShowModal(false);
                  resetForm();
                }}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Employé *
                </label>
                <select
                  required
                  value={formData.employee_id}
                  onChange={(e) => setFormData({ ...formData, employee_id: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  <option value="">Sélectionner un employé</option>
                  {employees.map(emp => (
                    <option key={emp.id} value={emp.id}>
                      {emp.first_name} {emp.last_name} - {emp.employee_number}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Type d'affectation *
                </label>
                <select
                  required
                  value={formData.assignment_type}
                  onChange={(e) => setFormData({ ...formData, assignment_type: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                >
                  {assignmentTypes.map(type => (
                    <option key={type.value} value={type.value}>
                      {type.label}
                    </option>
                  ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    De (ancienne valeur)
                  </label>
                  <input
                    type="text"
                    value={formData.from_value}
                    onChange={(e) => setFormData({ ...formData, from_value: e.target.value })}
                    placeholder="Ex: Comptable"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Vers (nouvelle valeur) *
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.to_value}
                    onChange={(e) => setFormData({ ...formData, to_value: e.target.value })}
                    placeholder="Ex: Chef comptable"
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de début *
                  </label>
                  <input
                    type="date"
                    required
                    value={formData.start_date}
                    onChange={(e) => setFormData({ ...formData, start_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Date de fin
                  </label>
                  <input
                    type="date"
                    value={formData.end_date}
                    onChange={(e) => setFormData({ ...formData, end_date: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  />
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Raison du changement
                </label>
                <input
                  type="text"
                  value={formData.reason}
                  onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
                  placeholder="Ex: Promotion, Restructuration, etc."
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Notes
                </label>
                <textarea
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  rows={3}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  placeholder="Notes ou remarques supplémentaires"
                />
              </div>

              {isEditing && (
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Statut
                  </label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                  >
                    <option value="active">En cours</option>
                    <option value="completed">Terminée</option>
                    <option value="cancelled">Annulée</option>
                  </select>
                </div>
              )}

              <div className="flex justify-end gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => {
                    setShowModal(false);
                    resetForm();
                  }}
                  className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {isEditing ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDetailsModal && selectedAssignment && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-lg max-w-2xl w-full">
            <div className="flex items-center justify-between p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">Détails de l'affectation</h3>
              <button
                onClick={() => setShowDetailsModal(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-gray-500">Employé</label>
                <p className="text-gray-900">{selectedAssignment.employee_name}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-gray-500">Type</label>
                <p className="text-gray-900">{getTypeInfo(selectedAssignment.assignment_type).label}</p>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">De</label>
                  <p className="text-gray-900">{selectedAssignment.from_value || '-'}</p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Vers</label>
                  <p className="text-gray-900">{selectedAssignment.to_value}</p>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-gray-500">Date de début</label>
                  <p className="text-gray-900">
                    {new Date(selectedAssignment.start_date).toLocaleDateString('fr-FR')}
                  </p>
                </div>

                <div>
                  <label className="text-sm font-medium text-gray-500">Date de fin</label>
                  <p className="text-gray-900">
                    {selectedAssignment.end_date
                      ? new Date(selectedAssignment.end_date).toLocaleDateString('fr-FR')
                      : 'En cours'
                    }
                  </p>
                </div>
              </div>

              {selectedAssignment.reason && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Raison</label>
                  <p className="text-gray-900">{selectedAssignment.reason}</p>
                </div>
              )}

              {selectedAssignment.notes && (
                <div>
                  <label className="text-sm font-medium text-gray-500">Notes</label>
                  <p className="text-gray-900">{selectedAssignment.notes}</p>
                </div>
              )}

              <div>
                <label className="text-sm font-medium text-gray-500">Statut</label>
                <div className="mt-1">{getStatusBadge(selectedAssignment.status)}</div>
              </div>
            </div>

            <div className="flex justify-end gap-3 p-6 border-t border-gray-200">
              <button
                onClick={() => setShowDetailsModal(false)}
                className="px-4 py-2 text-gray-700 bg-gray-100 rounded-lg hover:bg-gray-200"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
