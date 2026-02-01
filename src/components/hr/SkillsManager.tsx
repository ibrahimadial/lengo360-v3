import { useState, useEffect } from 'react';
import { Plus, Award, Trash2, Tag, Search, UserPlus, Eye, X, Calendar, FileText } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Employee {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
}

interface CatalogSkill {
  id: string;
  name: string;
  category: string;
  description: string;
}

interface EmployeeSkill {
  id: string;
  employee_id: string;
  skill_id: string;
  proficiency_level: string;
  years_of_experience: number | null;
  created_at: string;
  skills?: {
    id: string;
    name: string;
    category: string;
  };
}

interface EmployeeWithSkills {
  id: string;
  first_name: string;
  last_name: string;
  position: string;
  skills: EmployeeSkill[];
}

interface SkillLevel {
  id: string;
  company_id: string;
  code: string;
  label: string;
  color_class: string;
  order_index: number;
  is_default: boolean;
}

export default function SkillsManager() {
  const [employees, setEmployees] = useState<Employee[]>([]);
  const [catalogSkills, setCatalogSkills] = useState<CatalogSkill[]>([]);
  const [employeeSkills, setEmployeeSkills] = useState<EmployeeSkill[]>([]);
  const [skillLevels, setSkillLevels] = useState<SkillLevel[]>([]);
  const [loading, setLoading] = useState(true);
  const [showSkillForm, setShowSkillForm] = useState(false);
  const [showAssignForm, setShowAssignForm] = useState(false);
  const [showSkillsModal, setShowSkillsModal] = useState(false);
  const [showLevelsManager, setShowLevelsManager] = useState(false);
  const [selectedEmployee, setSelectedEmployee] = useState<EmployeeWithSkills | null>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [levelFormData, setLevelFormData] = useState({
    code: '',
    label: '',
    color_class: 'bg-gray-100 text-gray-800',
    order_index: 1
  });
  const [editingLevel, setEditingLevel] = useState<SkillLevel | null>(null);
  const { user } = useAuth();

  const [skillFormData, setSkillFormData] = useState({
    name: '',
    category: 'Technique',
    description: ''
  });

  const [assignFormData, setAssignFormData] = useState({
    employee_id: '',
    skill_id: '',
    proficiency_level: 'beginner',
    years_of_experience: 0
  });

  const categories = [
    'Technique',
    'Soft Skills',
    'Management',
    'Commercial',
    'Créativité',
    'Langues',
    'Outils & Logiciels',
    'Général'
  ];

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
        // Charger d'abord les employés
        const employeesRes = await supabase
          .from('employees')
          .select('id, first_name, last_name, position')
          .eq('company_id', profileData.company_id)
          .eq('status', 'active')
          .order('first_name');

        const employeeIds = (employeesRes.data || []).map(e => e.id);

        // Puis charger les compétences, les skills et les niveaux
        const [catalogRes, skillsRes, levelsRes] = await Promise.all([
          supabase
            .from('skills')
            .select('*')
            .eq('company_id', profileData.company_id)
            .order('category', { ascending: true })
            .order('name', { ascending: true }),
          employeeIds.length > 0
            ? supabase
                .from('employee_skills')
                .select(`
                  *,
                  skills(id, name, category)
                `)
                .in('employee_id', employeeIds)
                .order('created_at', { ascending: false })
            : Promise.resolve({ data: [], error: null }),
          supabase
            .from('skill_levels')
            .select('*')
            .eq('company_id', profileData.company_id)
            .order('order_index')
        ]);


        setEmployees(employeesRes.data || []);
        setCatalogSkills(catalogRes.data || []);
        setEmployeeSkills(skillsRes.data || []);
        setSkillLevels(levelsRes.data || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { error } = await supabase
        .from('skills')
        .insert([{ ...skillFormData, company_id: profileData.company_id }]);

      if (error) throw error;
      fetchData();
      resetSkillForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleAssignSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { error } = await supabase
        .from('employee_skills')
        .insert([assignFormData]);

      if (error) throw error;
      fetchData();
      resetAssignForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleDeleteCatalogSkill = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette compétence du catalogue?')) return;

    try {
      const { error } = await supabase
        .from('skills')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleDeleteEmployeeSkill = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir retirer cette compétence?')) return;

    try {
      const { error } = await supabase
        .from('employee_skills')
        .delete()
        .eq('id', id);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const resetSkillForm = () => {
    setSkillFormData({
      name: '',
      category: 'Technique',
      description: ''
    });
    setShowSkillForm(false);
  };

  const resetAssignForm = () => {
    setAssignFormData({
      employee_id: '',
      skill_id: '',
      proficiency_level: 'beginner',
      years_of_experience: 0
    });
    setShowAssignForm(false);
  };

  const handleViewSkills = (employee: EmployeeWithSkills) => {
    setSelectedEmployee(employee);
    setShowSkillsModal(true);
  };

  const handleCloseSkillsModal = () => {
    setShowSkillsModal(false);
    setSelectedEmployee(null);
  };

  const handleAddLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const { data: profileData } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user?.id)
        .maybeSingle();

      if (!profileData?.company_id) return;

      const { error } = await supabase
        .from('skill_levels')
        .insert([{ ...levelFormData, company_id: profileData.company_id }]);

      if (error) throw error;
      fetchData();
      resetLevelForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleUpdateLevel = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingLevel) return;

    try {
      const { error } = await supabase
        .from('skill_levels')
        .update({
          label: levelFormData.label,
          color_class: levelFormData.color_class,
          order_index: levelFormData.order_index
        })
        .eq('id', editingLevel.id);

      if (error) throw error;
      fetchData();
      resetLevelForm();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleDeleteLevel = async (levelId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer ce niveau ?')) return;

    try {
      const { error } = await supabase
        .from('skill_levels')
        .delete()
        .eq('id', levelId);

      if (error) throw error;
      fetchData();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const handleEditLevel = (level: SkillLevel) => {
    setEditingLevel(level);
    setLevelFormData({
      code: level.code,
      label: level.label,
      color_class: level.color_class,
      order_index: level.order_index
    });
  };

  const resetLevelForm = () => {
    setLevelFormData({
      code: '',
      label: '',
      color_class: 'bg-gray-100 text-gray-800',
      order_index: 1
    });
    setEditingLevel(null);
  };

  const getEmployeesWithSkills = (): EmployeeWithSkills[] => {
    const result = employees.map(emp => {
      const empSkills = employeeSkills.filter(s => s.employee_id === emp.id);
      return {
        ...emp,
        skills: empSkills
      };
    });
    return result;
  };

  const filteredCatalogSkills = catalogSkills.filter(skill =>
    skill.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
    skill.category.toLowerCase().includes(searchTerm.toLowerCase())
  );

  const getSkillsByCategory = () => {
    const grouped: { [key: string]: CatalogSkill[] } = {};
    filteredCatalogSkills.forEach(skill => {
      if (!grouped[skill.category]) {
        grouped[skill.category] = [];
      }
      grouped[skill.category].push(skill);
    });
    return grouped;
  };

  const formatPosition = (position: string) => {
    if (!position) return '';
    return position
      .split('_')
      .map(word => word.charAt(0).toUpperCase() + word.slice(1))
      .join(' ');
  };

  const getLevelLabel = (level: string) => {
    const levelObj = skillLevels.find(l => l.code === level);
    if (levelObj) return levelObj.label;

    // Fallback si pas encore chargé
    const labels: { [key: string]: string } = {
      'expert': 'Expert',
      'advanced': 'Avancé',
      'intermediate': 'Intermédiaire',
      'beginner': 'Débutant'
    };
    return labels[level] || level;
  };

  const getLevelColor = (level: string) => {
    const levelObj = skillLevels.find(l => l.code === level);
    if (levelObj) return levelObj.color_class;

    // Fallback si pas encore chargé
    const colors: { [key: string]: string } = {
      'expert': 'bg-green-100 text-green-800',
      'advanced': 'bg-blue-100 text-blue-800',
      'intermediate': 'bg-yellow-100 text-yellow-800',
      'beginner': 'bg-gray-100 text-gray-800'
    };
    return colors[level] || 'bg-gray-100 text-gray-800';
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  const employeesWithSkills = getEmployeesWithSkills();
  const groupedSkills = getSkillsByCategory();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="text-2xl font-bold text-gray-900">Gestion des Compétences</h3>
          <p className="text-gray-600 mt-1">Gérez le catalogue des compétences et leur attribution aux employés</p>
        </div>
        <button
          onClick={() => setShowLevelsManager(true)}
          className="px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 flex items-center gap-2"
        >
          <Award size={18} />
          Gérer les Niveaux
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* GAUCHE: Catalogue des compétences */}
        <div className="lg:col-span-1">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 p-4">
              <div className="flex items-center justify-between mb-3">
                <h4 className="text-lg font-bold text-white flex items-center gap-2">
                  <Tag size={20} />
                  Catalogue des Compétences
                </h4>
                <button
                  onClick={() => setShowSkillForm(true)}
                  className="p-2 bg-white text-blue-600 rounded-lg hover:bg-blue-50"
                  title="Ajouter une compétence au catalogue"
                >
                  <Plus size={18} />
                </button>
              </div>
              <div className="relative">
                <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
                <input
                  type="text"
                  placeholder="Rechercher..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 rounded-lg text-sm"
                />
              </div>
            </div>

            <div className="max-h-[600px] overflow-y-auto p-4 space-y-3">
              {Object.keys(groupedSkills).length === 0 ? (
                <div className="text-center py-8">
                  <Tag size={32} className="mx-auto text-gray-400 mb-2" />
                  <p className="text-gray-500 text-sm">Aucune compétence</p>
                </div>
              ) : (
                Object.entries(groupedSkills).map(([category, skills]) => (
                  <div key={category} className="space-y-2">
                    <h5 className="text-xs font-semibold text-gray-500 uppercase tracking-wider">
                      {category} ({skills.length})
                    </h5>
                    {skills.map((skill) => (
                      <div
                        key={skill.id}
                        className="bg-gray-50 rounded-lg p-3 hover:bg-gray-100 transition-colors group"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div className="flex-1 min-w-0">
                            <p className="font-medium text-gray-900 text-sm">{skill.name}</p>
                            {skill.description && (
                              <p className="text-xs text-gray-600 mt-1 line-clamp-2">{skill.description}</p>
                            )}
                          </div>
                          <button
                            onClick={() => handleDeleteCatalogSkill(skill.id)}
                            className="opacity-0 group-hover:opacity-100 p-1 text-red-600 hover:bg-red-50 rounded transition-opacity"
                          >
                            <Trash2 size={14} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                ))
              )}
            </div>
          </div>
        </div>

        {/* DROITE: Tableau des employés avec leurs compétences */}
        <div className="lg:col-span-2">
          <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
            <div className="bg-gradient-to-r from-green-600 to-green-700 p-4">
              <div className="flex items-center justify-between">
                <h4 className="text-lg font-bold text-white flex items-center gap-2">
                  <Award size={20} />
                  Compétences des Employés
                </h4>
                <button
                  onClick={() => setShowAssignForm(true)}
                  className="flex items-center gap-2 px-4 py-2 bg-white text-green-600 rounded-lg hover:bg-green-50"
                >
                  <UserPlus size={18} />
                  Attribuer une compétence
                </button>
              </div>
            </div>

            <div className="max-h-[600px] overflow-auto">
              <table className="w-full">
                <thead className="bg-gray-50 sticky top-0">
                  <tr>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Employé</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Poste</th>
                    <th className="px-4 py-3 text-left text-xs font-semibold text-gray-700 uppercase">Compétences</th>
                    <th className="px-4 py-3 text-center text-xs font-semibold text-gray-700 uppercase">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-200">
                  {employeesWithSkills.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="px-4 py-12 text-center">
                        <Award size={32} className="mx-auto text-gray-400 mb-2" />
                        <p className="text-gray-500">Aucun employé</p>
                      </td>
                    </tr>
                  ) : (
                    employeesWithSkills.map((employee) => (
                      <tr key={employee.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3">
                          <p className="font-medium text-gray-900 text-sm">
                            {employee.first_name} {employee.last_name}
                          </p>
                        </td>
                        <td className="px-4 py-3">
                          <p className="text-sm text-gray-600">{formatPosition(employee.position)}</p>
                        </td>
                        <td className="px-4 py-3">
                          {employee.skills.length === 0 ? (
                            <span className="text-xs text-gray-400 italic">Aucune compétence</span>
                          ) : (
                            <span className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-blue-50 text-blue-900 rounded-lg text-sm font-medium">
                              <Award size={14} />
                              {employee.skills.length} {employee.skills.length > 1 ? 'compétences' : 'compétence'}
                            </span>
                          )}
                        </td>
                        <td className="px-4 py-3 text-center">
                          {employee.skills.length > 0 ? (
                            <button
                              onClick={() => handleViewSkills(employee)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-green-600 text-white rounded-lg hover:bg-green-700 transition-colors text-sm font-medium"
                              title="Voir les détails"
                            >
                              <Eye size={14} />
                              Voir
                            </button>
                          ) : (
                            <span className="text-xs text-gray-400">-</span>
                          )}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Modal: Ajouter une compétence au catalogue */}
      {showSkillForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-lg w-full">
            <div className="p-6 border-b border-gray-200 bg-blue-600">
              <h2 className="text-xl font-bold text-white">Ajouter une compétence au catalogue</h2>
            </div>

            <form onSubmit={handleAddSkill} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de la compétence *
                </label>
                <input
                  type="text"
                  required
                  value={skillFormData.name}
                  onChange={(e) => setSkillFormData({ ...skillFormData, name: e.target.value })}
                  placeholder="Ex: React, Leadership..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Catégorie *
                </label>
                <select
                  required
                  value={skillFormData.category}
                  onChange={(e) => setSkillFormData({ ...skillFormData, category: e.target.value })}
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  {categories.map(cat => (
                    <option key={cat} value={cat}>{cat}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description
                </label>
                <textarea
                  value={skillFormData.description}
                  onChange={(e) => setSkillFormData({ ...skillFormData, description: e.target.value })}
                  rows={3}
                  placeholder="Description de la compétence..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={resetSkillForm}
                  className="flex-1 px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2.5 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Ajouter
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Attribuer une compétence à un employé */}
      {showAssignForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200 bg-green-600 sticky top-0">
              <h2 className="text-xl font-bold text-white">Attribuer une compétence à un employé</h2>
            </div>

            <form onSubmit={handleAssignSkill} className="p-6">
              <div className="space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Employé *
                    </label>
                    <select
                      required
                      value={assignFormData.employee_id}
                      onChange={(e) => setAssignFormData({ ...assignFormData, employee_id: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">Sélectionner un employé</option>
                      {employees.map(emp => (
                        <option key={emp.id} value={emp.id}>
                          {emp.first_name} {emp.last_name} - {formatPosition(emp.position)}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Compétence *
                    </label>
                    <select
                      required
                      value={assignFormData.skill_id}
                      onChange={(e) => setAssignFormData({ ...assignFormData, skill_id: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      <option value="">Sélectionnez une compétence...</option>
                      {catalogSkills.map(skill => (
                        <option key={skill.id} value={skill.id}>
                          {skill.name} ({skill.category})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Niveau de compétence *
                    </label>
                    <select
                      required
                      value={assignFormData.proficiency_level}
                      onChange={(e) => setAssignFormData({ ...assignFormData, proficiency_level: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                    >
                      {skillLevels.map(level => (
                        <option key={level.id} value={level.code}>{level.label}</option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">
                      Années d'expérience
                    </label>
                    <input
                      type="number"
                      min="0"
                      step="0.5"
                      value={assignFormData.years_of_experience}
                      onChange={(e) => setAssignFormData({ ...assignFormData, years_of_experience: parseFloat(e.target.value) || 0 })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-green-500"
                      placeholder="Ex: 2.5"
                    />
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-6 pt-4 border-t border-gray-200">
                <button
                  type="button"
                  onClick={resetAssignForm}
                  className="flex-1 px-6 py-2.5 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-2.5 bg-green-600 text-white rounded-lg hover:bg-green-700"
                >
                  Attribuer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal: Gestion des niveaux */}
      {showLevelsManager && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-4xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-5 border-b border-gray-200 bg-gradient-to-r from-purple-600 to-purple-700 flex-shrink-0">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-white flex items-center gap-2">
                  <Award size={22} />
                  Gestion des Niveaux de Compétences
                </h2>
                <button
                  onClick={() => {
                    setShowLevelsManager(false);
                    resetLevelForm();
                  }}
                  className="p-2 bg-white text-purple-600 rounded-lg hover:bg-purple-50 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            <div className="flex-1 overflow-y-auto p-5">
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* Formulaire d'ajout/modification */}
                <div className="bg-gray-50 rounded-lg p-4 border border-gray-200">
                  <h3 className="text-md font-bold text-gray-900 mb-4">
                    {editingLevel ? 'Modifier le niveau' : 'Ajouter un niveau'}
                  </h3>
                  <form onSubmit={editingLevel ? handleUpdateLevel : handleAddLevel} className="space-y-4">
                    {!editingLevel && (
                      <div>
                        <label className="block text-sm font-medium text-gray-700 mb-2">
                          Code *
                        </label>
                        <input
                          type="text"
                          required
                          value={levelFormData.code}
                          onChange={(e) => setLevelFormData({ ...levelFormData, code: e.target.value })}
                          className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                          placeholder="Ex: expert"
                        />
                        <p className="text-xs text-gray-500 mt-1">Code technique (en minuscules, sans espaces)</p>
                      </div>
                    )}

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Libellé *
                      </label>
                      <input
                        type="text"
                        required
                        value={levelFormData.label}
                        onChange={(e) => setLevelFormData({ ...levelFormData, label: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                        placeholder="Ex: Expert"
                      />
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Couleur (classes CSS)
                      </label>
                      <select
                        value={levelFormData.color_class}
                        onChange={(e) => setLevelFormData({ ...levelFormData, color_class: e.target.value })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                      >
                        <option value="bg-green-100 text-green-800">Vert (Expert)</option>
                        <option value="bg-blue-100 text-blue-800">Bleu (Avancé)</option>
                        <option value="bg-yellow-100 text-yellow-800">Jaune (Intermédiaire)</option>
                        <option value="bg-gray-100 text-gray-800">Gris (Débutant)</option>
                        <option value="bg-red-100 text-red-800">Rouge</option>
                        <option value="bg-orange-100 text-orange-800">Orange</option>
                        <option value="bg-purple-100 text-purple-800">Violet</option>
                        <option value="bg-pink-100 text-pink-800">Rose</option>
                        <option value="bg-indigo-100 text-indigo-800">Indigo</option>
                      </select>
                    </div>

                    <div>
                      <label className="block text-sm font-medium text-gray-700 mb-2">
                        Ordre d'affichage
                      </label>
                      <input
                        type="number"
                        min="1"
                        required
                        value={levelFormData.order_index}
                        onChange={(e) => setLevelFormData({ ...levelFormData, order_index: parseInt(e.target.value) || 1 })}
                        className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-purple-500"
                      />
                    </div>

                    <div className="flex gap-2">
                      <button
                        type="submit"
                        className="flex-1 px-4 py-2 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium"
                      >
                        {editingLevel ? 'Modifier' : 'Ajouter'}
                      </button>
                      {editingLevel && (
                        <button
                          type="button"
                          onClick={resetLevelForm}
                          className="px-4 py-2 bg-gray-200 text-gray-700 rounded-lg hover:bg-gray-300"
                        >
                          Annuler
                        </button>
                      )}
                    </div>
                  </form>
                </div>

                {/* Liste des niveaux existants */}
                <div>
                  <h3 className="text-md font-bold text-gray-900 mb-4">Niveaux existants</h3>
                  <div className="space-y-2">
                    {skillLevels.map((level) => (
                      <div
                        key={level.id}
                        className="bg-white rounded-lg p-3 border border-gray-200 flex items-center justify-between hover:shadow-md transition-shadow"
                      >
                        <div className="flex-1">
                          <div className="flex items-center gap-3 mb-2">
                            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-semibold ${level.color_class}`}>
                              {level.label}
                            </span>
                            <span className="text-xs text-gray-500">Code: {level.code}</span>
                            {level.is_default && (
                              <span className="text-xs bg-blue-100 text-blue-800 px-2 py-0.5 rounded">Par défaut</span>
                            )}
                          </div>
                          <p className="text-xs text-gray-600">Ordre: {level.order_index}</p>
                        </div>
                        <div className="flex gap-1">
                          <button
                            onClick={() => handleEditLevel(level)}
                            className="p-2 text-purple-600 hover:bg-purple-50 rounded-lg transition-colors"
                            title="Modifier"
                          >
                            <FileText size={16} />
                          </button>
                          {!level.is_default && (
                            <button
                              onClick={() => handleDeleteLevel(level.id)}
                              className="p-2 text-red-600 hover:bg-red-50 rounded-lg transition-colors"
                              title="Supprimer"
                            >
                              <Trash2 size={16} />
                            </button>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            <div className="p-4 border-t border-gray-200 bg-gray-50 flex-shrink-0">
              <button
                onClick={() => {
                  setShowLevelsManager(false);
                  resetLevelForm();
                }}
                className="w-full px-6 py-2.5 bg-purple-600 text-white rounded-lg hover:bg-purple-700 font-medium transition-colors"
              >
                Fermer
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal: Voir les compétences détaillées */}
      {showSkillsModal && selectedEmployee && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="rounded-2xl shadow-2xl max-w-5xl w-full max-h-[90vh] overflow-hidden flex flex-col" style={{ background: 'linear-gradient(to bottom, #2362B0, white)' }}>
            {/* Header - fixe */}
            <div className="p-5 border-b border-white border-opacity-30 flex-shrink-0">
              <div className="flex items-center justify-between">
                <div>
                  <h2 className="text-lg font-bold text-white flex items-center gap-2">
                    <Award size={22} />
                    Compétences de {selectedEmployee.first_name} {selectedEmployee.last_name}
                  </h2>
                  <p className="text-white text-opacity-90 text-sm mt-1">
                    {formatPosition(selectedEmployee.position)} - {selectedEmployee.skills.length} {selectedEmployee.skills.length > 1 ? 'compétences' : 'compétence'}
                  </p>
                </div>
                <button
                  onClick={handleCloseSkillsModal}
                  className="p-2 bg-white bg-opacity-20 text-white rounded-lg hover:bg-opacity-30 transition-colors"
                >
                  <X size={20} />
                </button>
              </div>
            </div>

            {/* Contenu - scrollable */}
            <div className="flex-1 overflow-y-auto p-5">
              {selectedEmployee.skills.length === 0 ? (
                <div className="text-center py-12">
                  <Award size={48} className="mx-auto text-white text-opacity-40 mb-4" />
                  <p className="text-white text-opacity-70">Aucune compétence attribuée</p>
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                  {selectedEmployee.skills.map((skill) => (
                    <div
                      key={skill.id}
                      className="group rounded-lg p-3 hover:shadow-lg transition-all border-2 bg-white bg-opacity-10 backdrop-blur-sm"
                      style={{ borderColor: 'rgba(255, 255, 255, 0.3)' }}
                    >
                      <div className="flex items-start justify-between mb-2">
                        <div className="flex-1 min-w-0">
                          <h3 className="text-sm font-bold mb-1.5 truncate" style={{ color: '#FFFFFF' }} title={skill.skills?.name || 'Compétence inconnue'}>
                            {skill.skills?.name || 'Compétence inconnue'}
                          </h3>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold ${getLevelColor(skill.proficiency_level)}`}>
                              {getLevelLabel(skill.proficiency_level)}
                            </span>
                            {skill.skills?.category && (
                              <span className="inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-semibold bg-white bg-opacity-20 truncate" style={{ color: '#FFFFFF' }}>
                                {skill.skills.category}
                              </span>
                            )}
                          </div>
                        </div>
                        <button
                          onClick={() => {
                            handleDeleteEmployeeSkill(skill.id);
                            handleCloseSkillsModal();
                          }}
                          className="p-1.5 rounded-lg transition-colors flex-shrink-0 ml-2"
                          style={{ color: '#FFFFFF' }}
                          onMouseEnter={(e) => e.currentTarget.style.backgroundColor = 'rgba(255, 255, 255, 0.2)'}
                          onMouseLeave={(e) => e.currentTarget.style.backgroundColor = 'transparent'}
                          title="Retirer cette compétence"
                        >
                          <Trash2 size={14} />
                        </button>
                      </div>

                      <div className="space-y-1.5 text-xs">
                        {skill.years_of_experience !== null && skill.years_of_experience > 0 && (
                          <div className="flex items-center gap-1.5" style={{ color: '#FFFFFF' }}>
                            <Calendar size={12} style={{ color: '#FFFFFF' }} />
                            <span className="font-medium">Exp:</span>
                            <span>{skill.years_of_experience} {skill.years_of_experience > 1 ? 'ans' : 'an'}</span>
                          </div>
                        )}

                        <div className="pt-1.5" style={{ borderTop: '1px solid rgba(255, 255, 255, 0.2)' }}>
                          <p className="text-[10px]" style={{ color: 'rgba(255, 255, 255, 0.7)' }}>
                            {new Date(skill.created_at).toLocaleDateString('fr-FR', {
                              day: 'numeric',
                              month: 'short',
                              year: 'numeric'
                            })}
                          </p>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Footer - fixe */}
            <div className="p-4 border-t border-white border-opacity-30 flex-shrink-0 flex justify-center">
              <button
                onClick={handleCloseSkillsModal}
                className="px-8 py-2.5 text-white rounded-lg font-medium hover:opacity-90 transition-opacity"
                style={{ backgroundColor: '#2362B0' }}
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
