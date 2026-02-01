import { useState, useEffect } from 'react';
import { Plus, UserPlus, Briefcase } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

export default function RecruitmentManager() {
  const [jobPostings, setJobPostings] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [selectedJob, setSelectedJob] = useState<string | null>(null);
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    job_title: '',
    department: '',
    location: 'Casablanca',
    contract_type: 'CDI',
    salary_range: '',
    description: '',
    requirements: '',
    responsibilities: ''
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
        const { data: jobsData } = await supabase
          .from('job_postings')
          .select('*')
          .eq('company_id', profileData.company_id)
          .order('created_at', { ascending: false });

        const { data: appsData } = await supabase
          .from('job_applications')
          .select(`
            *,
            job_postings (job_title)
          `)
          .order('created_at', { ascending: false });

        setJobPostings(jobsData || []);
        setApplications(appsData || []);
      }
    } catch (error: any) {
    } finally {
      setLoading(false);
    }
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

      const { error } = await supabase
        .from('job_postings')
        .insert([{
          ...formData,
          company_id: profileData.company_id,
          status: 'published',
          posted_date: new Date().toISOString().split('T')[0]
        }]);

      if (error) throw error;

      fetchData();
      setShowForm(false);
      setFormData({
        job_title: '',
        department: '',
        location: 'Casablanca',
        contract_type: 'CDI',
        salary_range: '',
        description: '',
        requirements: '',
        responsibilities: ''
      });
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    }
  };

  const getApplicationsByJob = (jobId: string) => {
    return applications.filter(app => app.job_posting_id === jobId);
  };

  if (loading) {
    return <div className="flex items-center justify-center h-64"><div className="text-gray-500">Chargement...</div></div>;
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="text-xl font-bold text-gray-900">Recrutement</h3>
          <p className="text-gray-600 mt-1">Gérez vos offres d'emploi et candidatures</p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="flex items-center gap-2 px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
        >
          <Plus size={20} />
          Nouvelle offre
        </button>
      </div>

      <div className="grid gap-4">
        {jobPostings.map((job) => {
          const jobApplications = getApplicationsByJob(job.id);
          return (
            <div key={job.id} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-start gap-4 flex-1">
                  <div className="p-3 bg-indigo-100 rounded-lg">
                    <Briefcase size={24} className="text-indigo-600" />
                  </div>
                  <div className="flex-1">
                    <h4 className="font-semibold text-gray-900 text-lg mb-1">{job.job_title}</h4>
                    <div className="flex items-center gap-4 text-sm text-gray-600 mb-2">
                      {job.department && <span>📁 {job.department}</span>}
                      {job.location && <span>📍 {job.location}</span>}
                      <span className="px-2 py-1 bg-blue-100 text-blue-800 rounded-full text-xs font-medium">
                        {job.contract_type}
                      </span>
                    </div>
                    {job.salary_range && (
                      <p className="text-sm text-gray-600 mb-2">💰 {job.salary_range}</p>
                    )}
                    <p className="text-sm text-gray-600 line-clamp-2">{job.description}</p>
                  </div>
                </div>
                <span className={`px-3 py-1 text-sm font-semibold rounded-full ${
                  job.status === 'published' ? 'bg-green-100 text-green-800' :
                  job.status === 'closed' ? 'bg-gray-100 text-gray-800' :
                  'bg-yellow-100 text-yellow-800'
                }`}>
                  {job.status === 'published' ? 'Publié' :
                   job.status === 'closed' ? 'Fermé' :
                   'Brouillon'}
                </span>
              </div>

              {jobApplications.length > 0 && (
                <div className="border-t border-gray-200 pt-4">
                  <div className="flex items-center gap-2 text-sm text-gray-600 mb-3">
                    <UserPlus size={16} />
                    <span className="font-medium">{jobApplications.length} candidature(s)</span>
                  </div>
                  <div className="grid gap-2">
                    {jobApplications.slice(0, 3).map((app) => (
                      <div key={app.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="font-medium text-gray-900 text-sm">
                            {app.first_name} {app.last_name}
                          </p>
                          <p className="text-xs text-gray-500">{app.email}</p>
                        </div>
                        <span className={`px-2 py-1 text-xs font-semibold rounded-full ${
                          app.status === 'hired' ? 'bg-green-100 text-green-800' :
                          app.status === 'offered' ? 'bg-blue-100 text-blue-800' :
                          app.status === 'interview' ? 'bg-yellow-100 text-yellow-800' :
                          app.status === 'rejected' ? 'bg-red-100 text-red-800' :
                          'bg-gray-100 text-gray-800'
                        }`}>
                          {app.status === 'hired' ? 'Embauché' :
                           app.status === 'offered' ? 'Offre envoyée' :
                           app.status === 'interview' ? 'Entretien' :
                           app.status === 'rejected' ? 'Rejeté' :
                           app.status === 'screening' ? 'Présélection' :
                           'Nouveau'}
                        </span>
                      </div>
                    ))}
                  </div>
                  {jobApplications.length > 3 && (
                    <button className="w-full mt-2 py-2 text-sm text-blue-600 hover:bg-blue-50 rounded-lg">
                      Voir toutes les candidatures ({jobApplications.length})
                    </button>
                  )}
                </div>
              )}
            </div>
          );
        })}

        {jobPostings.length === 0 && (
          <div className="text-center py-12 bg-gray-50 rounded-xl">
            <Briefcase size={48} className="mx-auto text-gray-400 mb-3" />
            <p className="text-gray-600">Aucune offre d'emploi</p>
          </div>
        )}
      </div>

      {showForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-hidden flex flex-col">
            <div className="p-6 border-b border-gray-200" style={{ backgroundColor: '#2362B0' }}>
              <h2 className="text-2xl font-bold text-white">Nouvelle offre d'emploi</h2>
            </div>

            <form onSubmit={handleSubmit} className="flex-1 overflow-y-auto p-6">
              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Titre du poste *</label>
                  <input
                    type="text"
                    required
                    value={formData.job_title}
                    onChange={(e) => setFormData({ ...formData, job_title: e.target.value })}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Ex: Développeur Full Stack"
                  />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Département</label>
                    <input
                      type="text"
                      value={formData.department}
                      onChange={(e) => setFormData({ ...formData, department: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Localisation</label>
                    <select
                      value={formData.location}
                      onChange={(e) => setFormData({ ...formData, location: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="Casablanca">Casablanca</option>
                      <option value="Rabat">Rabat</option>
                      <option value="Marrakech">Marrakech</option>
                      <option value="Fès">Fès</option>
                      <option value="Tanger">Tanger</option>
                      <option value="Agadir">Agadir</option>
                      <option value="Meknès">Meknès</option>
                      <option value="Oujda">Oujda</option>
                      <option value="Kenitra">Kenitra</option>
                      <option value="Tétouan">Tétouan</option>
                      <option value="Safi">Safi</option>
                      <option value="Mohammedia">Mohammedia</option>
                      <option value="El Jadida">El Jadida</option>
                      <option value="Nador">Nador</option>
                      <option value="Beni Mellal">Beni Mellal</option>
                      <option value="Télétravail">Télétravail</option>
                      <option value="Hybride">Hybride</option>
                    </select>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Type de contrat *</label>
                    <select
                      required
                      value={formData.contract_type}
                      onChange={(e) => setFormData({ ...formData, contract_type: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="CDI">CDI</option>
                      <option value="CDD">CDD</option>
                      <option value="Stage">Stage</option>
                      <option value="Freelance">Freelance</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-sm font-medium text-gray-700 mb-2">Fourchette salariale</label>
                    <input
                      type="text"
                      value={formData.salary_range}
                      onChange={(e) => setFormData({ ...formData, salary_range: e.target.value })}
                      className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                      placeholder="Ex: 8 000 - 12 000 MAD"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Description *</label>
                  <textarea
                    required
                    value={formData.description}
                    onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                    rows={4}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Description du poste..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Exigences</label>
                  <textarea
                    value={formData.requirements}
                    onChange={(e) => setFormData({ ...formData, requirements: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Compétences et expériences requises..."
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-2">Responsabilités</label>
                  <textarea
                    value={formData.responsibilities}
                    onChange={(e) => setFormData({ ...formData, responsibilities: e.target.value })}
                    rows={3}
                    className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                    placeholder="Missions principales..."
                  />
                </div>
              </div>

              <div className="flex gap-4 mt-6">
                <button
                  type="button"
                  onClick={() => setShowForm(false)}
                  className="flex-1 px-6 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  type="submit"
                  className="flex-1 px-6 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  Publier
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
