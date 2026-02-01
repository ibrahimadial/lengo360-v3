import { useState, useEffect } from 'react';
import { Building2, Plus, Edit, Trash2, Search, Eye, EyeOff, Check, X, AlertCircle } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Department {
  id: string;
  name: string;
  description: string | null;
  manager_id: string | null;
  is_default: boolean;
  active: boolean;
  created_at: string;
  manager?: {
    first_name: string;
    last_name: string;
  };
}

export default function DepartmentManagement() {
  const [departments, setDepartments] = useState<Department[]>([]);
  const [filteredDepartments, setFilteredDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [selectedDepartment, setSelectedDepartment] = useState<Department | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [employees, setEmployees] = useState<any[]>([]);
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'inactive'>('all');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    name: '',
    description: '',
    manager_id: '',
    active: true
  });

  useEffect(() => {
    fetchDepartments();
    fetchEmployees();
  }, []);

  useEffect(() => {
    filterDepartments();
  }, [departments, searchTerm, statusFilter]);

  const fetchDepartments = async () => {
    if (!user) return;

    try {
      setLoading(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (profileData?.company_id) {
        const { data, error } = await supabase
          .from('departments')
          .select(`
            *,
            manager:profiles!departments_manager_id_fkey(first_name, last_name)
          `)
          .eq('company_id', profileData.company_id)
          .order('is_default', { ascending: false })
          .order('name', { ascending: true });

        if (error) throw error;

        // Si aucun département n'existe, les créer automatiquement
        if (!data || data.length === 0) {
          const { data: result } = await supabase
            .rpc('rpc_create_departments_for_my_company');

          if (result?.success) {
            // Recharger les départements après création
            const { data: newData } = await supabase
              .from('departments')
              .select(`
                *,
                manager:profiles!departments_manager_id_fkey(first_name, last_name)
              `)
              .eq('company_id', profileData.company_id)
              .order('is_default', { ascending: false })
              .order('name', { ascending: true });

            setDepartments(newData || []);
          }
        } else {
          setDepartments(data);
        }
      }
    } catch (error) {
      console.error('Erreur lors du chargement des départements:', error);
    } finally {
      setLoading(false);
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
          .select('id, first_name, last_name, position, user_id')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
          .order('first_name', { ascending: true });

        setEmployees(data || []);
      }
    } catch (error) {
      console.error('Erreur lors du chargement des employés:', error);
    }
  };

  const filterDepartments = () => {
    let filtered = departments;

    if (searchTerm) {
      filtered = filtered.filter(dept =>
        dept.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
        dept.description?.toLowerCase().includes(searchTerm.toLowerCase())
      );
    }

    if (statusFilter !== 'all') {
      filtered = filtered.filter(dept =>
        statusFilter === 'active' ? dept.active : !dept.active
      );
    }

    setFilteredDepartments(filtered);
  };

  const getActiveCount = () => departments.filter(d => d.active).length;
  const getInactiveCount = () => departments.filter(d => !d.active).length;
  const getDefaultCount = () => departments.filter(d => d.is_default).length;
  const getCustomCount = () => departments.filter(d => !d.is_default).length;

  const handleEdit = (department: Department) => {
    setSelectedDepartment(department);
    setFormData({
      name: department.name,
      description: department.description || '',
      manager_id: department.manager_id || '',
      active: department.active
    });
    setShowForm(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user) return;

    try {
      setIsSubmitting(true);
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Erreur: Entreprise non trouvée');
        return;
      }

      if (selectedDepartment) {
        // Modification avec double filtre : id ET company_id pour la sécurité
        const { error } = await supabase
          .from('departments')
          .update({
            name: formData.name,
            description: formData.description || null,
            manager_id: formData.manager_id || null,
            active: formData.active,
            updated_at: new Date().toISOString()
          })
          .eq('id', selectedDepartment.id)
          .eq('company_id', profileData.company_id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('departments')
          .insert([{
            company_id: profileData.company_id,
            name: formData.name,
            description: formData.description || null,
            manager_id: formData.manager_id || null,
            active: formData.active,
            is_default: false
          }]);

        if (error) throw error;
      }

      await fetchDepartments();
      resetForm();
    } catch (error: any) {
      console.error('Erreur lors de la sauvegarde:', error);
      alert(error.message || 'Erreur lors de la sauvegarde du département');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleActive = async (department: Department) => {
    const action = department.active ? 'désactiver' : 'activer';
    const message = department.is_default
      ? `Êtes-vous sûr de vouloir ${action} le département par défaut "${department.name}" ?`
      : `Êtes-vous sûr de vouloir ${action} le département "${department.name}" ?`;

    if (!confirm(message)) {
      return;
    }

    try {
      // Récupérer l'entreprise de l'utilisateur
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Impossible de récupérer les informations de l\'entreprise');
        return;
      }

      // Mise à jour avec double filtre : id ET company_id pour la sécurité
      const { error } = await supabase
        .from('departments')
        .update({ active: !department.active })
        .eq('id', department.id)
        .eq('company_id', profileData.company_id);

      if (error) throw error;
      await fetchDepartments();
    } catch (error: any) {
      console.error('Erreur lors de la modification:', error);
      alert(error.message || 'Erreur lors de la modification du département');
    }
  };

  const handleDelete = async (department: Department) => {
    const confirmMessage = department.is_default
      ? `Êtes-vous sûr de vouloir supprimer le département par défaut "${department.name}" ?\n\nLes employés assignés à ce département seront automatiquement transférés vers "Direction générale".`
      : `Êtes-vous sûr de vouloir supprimer le département "${department.name}" ?`;

    if (!confirm(confirmMessage)) {
      return;
    }

    try {
      // Récupérer le département "Direction générale" de l'entreprise
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profileData?.company_id) {
        alert('Impossible de récupérer les informations de l\'entreprise');
        return;
      }

      const { data: directionGenerale, error: deptError } = await supabase
        .from('departments')
        .select('id')
        .eq('company_id', profileData.company_id)
        .eq('name', 'Direction générale')
        .maybeSingle();

      if (deptError) {
        console.error('Erreur lors de la recherche de Direction générale:', deptError);
      }

      // Vérifier s'il y a des employés dans ce département (filtre par company_id pour la sécurité)
      const { data: employeesInDept, error: empError } = await supabase
        .from('employees')
        .select('id')
        .eq('department_id', department.id)
        .eq('company_id', profileData.company_id);

      if (empError) throw empError;

      // Si des employés existent et que Direction générale existe, les réassigner
      if (employeesInDept && employeesInDept.length > 0 && directionGenerale) {
        const { error: updateError } = await supabase
          .from('employees')
          .update({ department_id: directionGenerale.id })
          .eq('department_id', department.id)
          .eq('company_id', profileData.company_id);

        if (updateError) throw updateError;

        alert(`${employeesInDept.length} employé(s) ont été transférés vers "Direction générale".`);
      } else if (employeesInDept && employeesInDept.length > 0 && !directionGenerale) {
        // Si Direction générale n'existe pas, mettre department_id à null
        const { error: updateError } = await supabase
          .from('employees')
          .update({ department_id: null })
          .eq('department_id', department.id)
          .eq('company_id', profileData.company_id);

        if (updateError) throw updateError;

        alert(`${employeesInDept.length} employé(s) ont été retirés du département (aucun département "Direction générale" trouvé).`);
      }

      // Supprimer le département (double filtre pour la sécurité)
      const { error } = await supabase
        .from('departments')
        .delete()
        .eq('id', department.id)
        .eq('company_id', profileData.company_id);

      if (error) throw error;

      await fetchDepartments();
      alert(`Le département "${department.name}" a été supprimé avec succès.`);
    } catch (error: any) {
      console.error('Erreur lors de la suppression:', error);
      alert(error.message || 'Erreur lors de la suppression du département');
    }
  };

  const resetForm = () => {
    setFormData({
      name: '',
      description: '',
      manager_id: '',
      active: true
    });
    setSelectedDepartment(null);
    setShowForm(false);
  };

  const handleCreateDefaultDepartments = async () => {
    if (!confirm('Voulez-vous créer les 40 départements prédéfinis pour votre entreprise ?')) {
      return;
    }

    try {
      setLoading(true);
      const { data: result, error } = await supabase
        .rpc('rpc_create_departments_for_my_company');

      if (error) throw error;

      if (result?.success) {
        if (result.departments_created > 0) {
          alert(`${result.departments_created} départements ont été créés avec succès !`);
        } else if (result.departments_before > 0) {
          alert(`Votre entreprise a déjà ${result.departments_before} départements. Aucun département supplémentaire n'a été créé.`);
        } else {
          alert('Aucun département n\'a pu être créé.');
        }
        await fetchDepartments();
      }
    } catch (error: any) {
      console.error('Erreur lors de la création des départements:', error);
      alert(error.message || 'Erreur lors de la création des départements');
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Building2 className="text-blue-600" size={28} />
              Gestion des Départements
            </h2>
            <p className="text-sm text-gray-600 mt-1">
              Gérez les départements de votre entreprise et activez/désactivez-les selon vos besoins
            </p>
          </div>
          <div className="flex items-center gap-3">
            {departments.length < 15 && (
              <button
                onClick={handleCreateDefaultDepartments}
                className="flex items-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors"
              >
                <Plus size={20} />
                Créer les 40 départements
              </button>
            )}
            <button
              onClick={() => {
                resetForm();
                setShowForm(true);
              }}
              className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors"
            >
              <Plus size={20} />
              Nouveau département
            </button>
          </div>
        </div>

        {/* Message d'information */}
        <div className="mb-6 bg-blue-50 border border-blue-200 rounded-lg p-4">
          <div className="flex gap-3">
            <AlertCircle className="text-blue-600 flex-shrink-0 mt-0.5" size={20} />
            <div className="text-sm text-blue-900">
              <p className="font-medium mb-2">Gestion des départements :</p>
              <ul className="space-y-1 text-blue-800">
                <li>• <strong>40 départements prédéfinis</strong> créés automatiquement pour couvrir tous les besoins</li>
                <li>• Les départements <strong>actifs</strong> apparaissent dans toutes les sélections de l'application</li>
                <li>• Les départements <strong>désactivés</strong> sont masqués mais conservent l'historique des données</li>
                <li>• Les départements <strong>par défaut</strong> ne peuvent pas être désactivés ou supprimés</li>
                <li>• Vous pouvez créer vos propres départements personnalisés en plus des départements prédéfinis</li>
              </ul>
            </div>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <div className="flex-1 relative">
            <Search size={20} className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" />
            <input
              type="text"
              placeholder="Rechercher un département..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value as 'all' | 'active' | 'inactive')}
            className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
          >
            <option value="all">Tous les départements ({departments.length})</option>
            <option value="active">Départements actifs ({getActiveCount()})</option>
            <option value="inactive">Départements inactifs ({getInactiveCount()})</option>
          </select>
        </div>

        {/* Statistiques */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
          <div className="bg-gradient-to-br from-blue-50 to-blue-100 rounded-lg p-4 border border-blue-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-blue-600 font-medium">Total</p>
                <p className="text-2xl font-bold text-blue-900">{departments.length}</p>
                <p className="text-xs text-blue-600 mt-1">Départements</p>
              </div>
              <Building2 className="text-blue-600 opacity-50" size={32} />
            </div>
          </div>

          <div className="bg-gradient-to-br from-purple-50 to-purple-100 rounded-lg p-4 border border-purple-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-purple-600 font-medium">Par défaut</p>
                <p className="text-2xl font-bold text-purple-900">{getDefaultCount()}</p>
                <p className="text-xs text-purple-600 mt-1">Prédéfinis</p>
              </div>
              <Check className="text-purple-600 opacity-50" size={32} />
            </div>
          </div>

          <div className="bg-gradient-to-br from-green-50 to-green-100 rounded-lg p-4 border border-green-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-green-600 font-medium">Actifs</p>
                <p className="text-2xl font-bold text-green-900">{getActiveCount()}</p>
                <p className="text-xs text-green-600 mt-1">Visibles</p>
              </div>
              <Eye className="text-green-600 opacity-50" size={32} />
            </div>
          </div>

          <div className="bg-gradient-to-br from-gray-50 to-gray-100 rounded-lg p-4 border border-gray-200">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sm text-gray-600 font-medium">Inactifs</p>
                <p className="text-2xl font-bold text-gray-900">{getInactiveCount()}</p>
                <p className="text-xs text-gray-600 mt-1">Masqués</p>
              </div>
              <EyeOff className="text-gray-600 opacity-50" size={32} />
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredDepartments.map((dept) => (
            <div
              key={dept.id}
              className={`relative border rounded-xl p-4 transition-all ${
                dept.active
                  ? 'bg-white border-gray-200 hover:border-blue-300 hover:shadow-md'
                  : 'bg-gray-50 border-gray-300 opacity-75'
              }`}
            >
              <div className="absolute top-2 right-2 flex gap-2">
                {!dept.active && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-red-100 text-red-800 text-xs font-medium rounded-full">
                    <EyeOff size={12} />
                    Désactivé
                  </span>
                )}
                {dept.is_default && (
                  <span className="inline-flex items-center gap-1 px-2 py-1 bg-blue-100 text-blue-800 text-xs font-medium rounded-full">
                    <Check size={12} />
                    Par défaut
                  </span>
                )}
              </div>

              <div className="space-y-3">
                <div>
                  <h3 className={`text-lg font-semibold flex items-center gap-2 ${
                    dept.active ? 'text-gray-900' : 'text-gray-500'
                  }`}>
                    {dept.name}
                    {dept.active ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-green-100 text-green-800 text-xs font-medium rounded-full">
                        <Eye size={12} />
                        Actif
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 bg-gray-200 text-gray-600 text-xs font-medium rounded-full">
                        <EyeOff size={12} />
                        Inactif
                      </span>
                    )}
                  </h3>
                  {dept.description && (
                    <p className={`text-sm mt-1 ${
                      dept.active ? 'text-gray-600' : 'text-gray-500'
                    }`}>{dept.description}</p>
                  )}
                </div>

                {dept.manager && (
                  <div className="flex items-center gap-2 text-sm text-gray-600">
                    <Building2 size={14} />
                    <span>
                      Manager: {dept.manager.first_name} {dept.manager.last_name}
                    </span>
                  </div>
                )}

                <div className="flex gap-2 pt-2 border-t border-gray-200">
                  <button
                    onClick={() => handleEdit(dept)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-blue-50 text-blue-700 rounded-lg hover:bg-blue-100 transition-colors text-sm"
                  >
                    <Edit size={14} />
                    Modifier
                  </button>

                  <button
                    onClick={() => handleToggleActive(dept)}
                    className={`flex-1 flex items-center justify-center gap-1 px-3 py-2 rounded-lg transition-colors text-sm ${
                      dept.active
                        ? 'bg-orange-50 text-orange-700 hover:bg-orange-100'
                        : 'bg-green-50 text-green-700 hover:bg-green-100'
                    }`}
                  >
                    {dept.active ? (
                      <>
                        <EyeOff size={14} />
                        Désactiver
                      </>
                    ) : (
                      <>
                        <Eye size={14} />
                        Activer
                      </>
                    )}
                  </button>

                  <button
                    onClick={() => handleDelete(dept)}
                    className="flex items-center justify-center gap-1 px-3 py-2 bg-red-50 text-red-700 rounded-lg hover:bg-red-100 transition-colors text-sm"
                    title="Supprimer"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>

        {filteredDepartments.length === 0 && (
          <div className="text-center py-12">
            <AlertCircle size={48} className="mx-auto text-gray-400 mb-4" />
            {departments.length === 0 ? (
              <div>
                <p className="text-gray-900 font-semibold text-lg mb-2">Aucun département dans votre entreprise</p>
                <p className="text-gray-600 mb-4">
                  Créez vos départements pour mieux organiser vos équipes et gérer les permissions
                </p>
                <button
                  onClick={handleCreateDefaultDepartments}
                  className="inline-flex items-center gap-2 px-6 py-3 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors font-medium"
                >
                  <Plus size={20} />
                  Créer les 40 départements prédéfinis
                </button>
              </div>
            ) : (
              <p className="text-gray-600">Aucun département ne correspond à vos critères de recherche</p>
            )}
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 flex items-center justify-between">
              <h3 className="text-xl font-bold text-white">
                {selectedDepartment ? 'Modifier le département' : 'Nouveau département'}
              </h3>
              <button
                onClick={resetForm}
                className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
              >
                <X size={24} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="p-6 space-y-6">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom du département *
                </label>
                <input
                  type="text"
                  required
                  value={formData.name}
                  onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Ressources Humaines"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={formData.description}
                  onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                  rows={3}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Description du département..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Manager du département
                </label>
                <select
                  value={formData.manager_id}
                  onChange={(e) => setFormData({ ...formData, manager_id: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="">Aucun manager assigné</option>
                  {employees
                    .filter(emp => emp.user_id)
                    .map((emp) => (
                      <option key={emp.id} value={emp.user_id}>
                        {emp.first_name} {emp.last_name} - {emp.position}
                      </option>
                    ))}
                </select>
              </div>

              <div className="flex items-center gap-3 p-4 bg-gray-50 rounded-lg">
                <input
                  type="checkbox"
                  id="active"
                  checked={formData.active}
                  onChange={(e) => setFormData({ ...formData, active: e.target.checked })}
                  className="w-5 h-5 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="active" className="text-sm font-medium text-gray-700">
                  Département actif
                </label>
              </div>

              <div className="flex gap-3 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={resetForm}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 transition-colors"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors disabled:bg-gray-400 disabled:cursor-not-allowed"
                >
                  {isSubmitting ? 'Enregistrement...' : selectedDepartment ? 'Mettre à jour' : 'Créer'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
