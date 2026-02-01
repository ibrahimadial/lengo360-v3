import { useState, useEffect } from 'react';
import { Plus, Search, FolderKanban } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import ProjectForm from './ProjectForm';
import ProjectList from './ProjectList';

export default function ProjectManager() {
  const [projects, setProjects] = useState<any[]>([]);
  const [customers, setCustomers] = useState<any[]>([]);
  const [users, setUsers] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingProject, setEditingProject] = useState<any>(null);
  const [searchTerm, setSearchTerm] = useState('');
  const [filterStatus, setFilterStatus] = useState<string>('all');

  useEffect(() => {
    fetchData();
  }, []);

  const fetchData = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const [projectsRes, customersRes, employeesRes] = await Promise.all([
        supabase
          .from('projects')
          .select('*, customers(company_name)')
          .eq('company_id', profile.company_id)
          .order('created_at', { ascending: false }),
        supabase
          .from('customers')
          .select('id, company_name')
          .eq('company_id', profile.company_id)
          .eq('status', 'client')
          .order('company_name'),
        supabase
          .from('employees')
          .select('id, first_name, last_name, email, position')
          .eq('company_id', profile.company_id)
          .order('first_name')
      ]);

      if (projectsRes.data) {
        setProjects(projectsRes.data);
      }
      if (customersRes.data) setCustomers(customersRes.data);
      if (employeesRes.data) {
        const usersData = employeesRes.data.map(emp => {
          const fullName = `${emp.first_name || ''} ${emp.last_name || ''}`.trim() || `Employé ${emp.id.slice(0, 8)}`;
          return {
            id: emp.id,
            full_name: fullName,
            email: emp.email,
            position: emp.position
          };
        });
        setUsers(usersData);
      }
    } catch (error) {
      alert('Erreur lors du chargement des données');
    } finally {
      setLoading(false);
    }
  };

  const handleSave = async (project: any) => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      const projectData: any = {
        company_id: profile.company_id,
        name: project.name,
        description: project.description,
        status: project.status,
        priority: project.priority,
        start_date: project.start_date || null,
        end_date: project.end_date || null,
        budget: project.budget,
        actual_cost: project.actual_cost || 0,
        progress: project.progress,
        customer_id: project.customer_id || null,
        manager_id: project.manager_id || null,
        tags: project.tags,
        color: project.color,
        notes: project.notes,
        created_by: user.id
      };

      if (editingProject?.id) {
        const { error } = await supabase
          .from('projects')
          .update({
            ...projectData,
            updated_at: new Date().toISOString()
          })
          .eq('id', editingProject.id);

        if (error) throw error;
      } else {
        const { error } = await supabase
          .from('projects')
          .insert([projectData]);

        if (error) throw error;
      }

      await fetchData();
      setShowForm(false);
      setEditingProject(null);
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'enregistrement du projet');
    }
  };

  const handleEdit = (project: any) => {
    setEditingProject(project);
    setShowForm(true);
  };

  const handleDelete = async (project: any) => {
    if (!confirm(`Êtes-vous sûr de vouloir supprimer le projet "${project.name}" ?`)) {
      return;
    }

    try {
      const { error } = await supabase
        .from('projects')
        .delete()
        .eq('id', project.id);

      if (error) throw error;
      await fetchData();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression du projet');
    }
  };

  const handleView = (project: any) => {
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingProject(null);
  };

  const filteredProjects = projects.filter(project => {
    const matchesSearch = project.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                         project.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = filterStatus === 'all' || project.status === filterStatus;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
            <FolderKanban className="text-blue-600" size={32} />
            Gestion des Projets
          </h2>
          <p className="text-gray-600 mt-1">
            Gérez tous vos projets en un seul endroit
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 flex items-center gap-2"
        >
          <Plus size={20} />
          Nouveau projet
        </button>
      </div>

      <div className="flex flex-col md:flex-row gap-4">
        <div className="flex-1 relative">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={20} />
          <input
            type="text"
            placeholder="Rechercher un projet..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
          />
        </div>
        <select
          value={filterStatus}
          onChange={(e) => setFilterStatus(e.target.value)}
          className="px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
        >
          <option value="all">Tous les statuts</option>
          <option value="draft">Brouillon</option>
          <option value="planning">Planification</option>
          <option value="active">Actif</option>
          <option value="in_progress">En cours</option>
          <option value="on_hold">En pause</option>
          <option value="completed">Terminé</option>
          <option value="cancelled">Annulé</option>
        </select>
      </div>

      <ProjectList
        projects={filteredProjects}
        onEdit={handleEdit}
        onDelete={handleDelete}
        onView={handleView}
        onUpdate={fetchData}
      />

      {showForm && (
        <ProjectForm
          project={editingProject}
          customers={customers}
          users={users}
          onSave={handleSave}
          onCancel={handleCancel}
        />
      )}
    </div>
  );
}
