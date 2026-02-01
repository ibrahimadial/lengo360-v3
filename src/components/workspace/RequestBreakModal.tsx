import { useState, useEffect } from 'react';
import { X, Clock, Send, User, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface RequestBreakModalProps {
  onClose: () => void;
  onSuccess: () => void;
}

const BREAK_TYPES = [
  { id: 'commercial_visit', label: 'Visite client', icon: '🤝', color: 'blue' },
  { id: 'commercial_travel', label: 'Déplacement commercial', icon: '🚗', color: 'green' },
  { id: 'bank_errand', label: 'Course bancaire', icon: '🏦', color: 'purple' },
  { id: 'medical_appointment', label: 'Rendez-vous médical', icon: '🏥', color: 'red' },
  { id: 'administrative', label: 'Démarche administrative', icon: '📋', color: 'orange' },
  { id: 'personal_emergency', label: 'Urgence personnelle', icon: '⚠️', color: 'red' },
  { id: 'training', label: 'Formation externe', icon: '🎓', color: 'indigo' },
  { id: 'supplier_meeting', label: 'Rendez-vous fournisseur', icon: '📦', color: 'teal' },
  { id: 'site_visit', label: 'Visite de chantier', icon: '🏗️', color: 'yellow' },
  { id: 'other', label: 'Autre motif', icon: '📝', color: 'gray' }
];

export default function RequestBreakModal({ onClose, onSuccess }: RequestBreakModalProps) {
  const { user } = useAuth();
  const [loading, setLoading] = useState(false);
  const [managers, setManagers] = useState<any[]>([]);
  const [employees, setEmployees] = useState<any[]>([]);
  const [companyId, setCompanyId] = useState('');
  const [currentEmployeeId, setCurrentEmployeeId] = useState('');

  const [formData, setFormData] = useState({
    breakType: '',
    managerId: '',
    reason: '',
    startTime: '',
    endTime: ''
  });

  useEffect(() => {
    loadData();
  }, [user]);

  const loadData = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      // Récupérer l'ID de l'employé actuel
      const { data: currentEmp } = await supabase
        .from('employees')
        .select('id, manager_id')
        .eq('user_id', user.id)
        .eq('company_id', profile.company_id)
        .maybeSingle();

      if (currentEmp) {
        setCurrentEmployeeId(currentEmp.id);
        // Pré-sélectionner le manager direct si disponible
        if (currentEmp.manager_id) {
          setFormData(prev => ({ ...prev, managerId: currentEmp.manager_id }));
        }
      }

      // Charger tous les employés pour la liste des managers
      const { data: empData } = await supabase
        .from('employees')
        .select('id, first_name, last_name, position, user_id')
        .eq('company_id', profile.company_id)
        .eq('status', 'active')
        .order('first_name');

      if (empData) {
        setEmployees(empData);

        // Filtrer les managers (ceux qui ne sont pas l'utilisateur actuel)
        const managersList = empData.filter(emp => emp.user_id !== user.id);
        setManagers(managersList);
      }

      // Définir l'heure actuelle par défaut
      const now = new Date();
      const startTime = now.toISOString().slice(0, 16);
      const endTime = new Date(now.getTime() + 60 * 60 * 1000).toISOString().slice(0, 16);

      setFormData(prev => ({
        ...prev,
        startTime,
        endTime
      }));
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !companyId) return;

    if (!formData.breakType) {
      alert('Veuillez sélectionner un type de pause');
      return;
    }

    if (!formData.managerId) {
      alert('Veuillez sélectionner un responsable');
      return;
    }

    if (new Date(formData.endTime) <= new Date(formData.startTime)) {
      alert('L\'heure de fin doit être après l\'heure de début');
      return;
    }

    setLoading(true);
    try {
      const breakType = BREAK_TYPES.find(t => t.id === formData.breakType);

      const { error } = await supabase
        .from('break_requests')
        .insert([{
          company_id: companyId,
          employee_id: currentEmployeeId || null,
          requested_by: user.id,
          manager_id: formData.managerId,
          break_type: breakType?.label || formData.breakType,
          reason: formData.reason,
          start_time: formData.startTime,
          end_time: formData.endTime,
          status: 'pending'
        }]);

      if (error) throw error;

      alert('Demande de pause envoyée avec succès');
      onSuccess();
      onClose();
    } catch (error: any) {
      console.error('Error creating break request:', error);
      alert('Erreur: ' + error.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="sticky top-0 bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-xl flex items-center justify-between">
          <div>
            <h3 className="text-xl font-bold text-white">Demander une pause</h3>
            <p className="text-blue-100 text-sm mt-1">Informez votre responsable de votre absence temporaire</p>
          </div>
          <button
            onClick={onClose}
            className="text-white hover:bg-white/20 rounded-lg p-2 transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 space-y-6">
          {/* Type de pause */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Type de pause *
            </label>
            <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
              {BREAK_TYPES.map((type) => {
                const isSelected = formData.breakType === type.id;
                return (
                  <button
                    key={type.id}
                    type="button"
                    onClick={() => setFormData({ ...formData, breakType: type.id })}
                    className={`p-3 rounded-lg border-2 transition-all text-left ${
                      isSelected
                        ? 'border-blue-500 bg-blue-50'
                        : 'border-gray-200 hover:border-gray-300'
                    }`}
                  >
                    <div className="text-2xl mb-1">{type.icon}</div>
                    <div className="text-sm font-medium text-gray-900">{type.label}</div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Responsable */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              <User size={16} className="inline mr-2" />
              Responsable à notifier *
            </label>
            <select
              required
              value={formData.managerId}
              onChange={(e) => setFormData({ ...formData, managerId: e.target.value })}
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
            >
              <option value="">Sélectionner un responsable</option>
              {managers.map((manager) => (
                <option key={manager.id} value={manager.id}>
                  {manager.first_name} {manager.last_name} {manager.position ? `- ${manager.position}` : ''}
                </option>
              ))}
            </select>
          </div>

          {/* Période */}
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Calendar size={16} className="inline mr-2" />
                Début *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.startTime}
                onChange={(e) => setFormData({ ...formData, startTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                <Clock size={16} className="inline mr-2" />
                Fin *
              </label>
              <input
                type="datetime-local"
                required
                value={formData.endTime}
                onChange={(e) => setFormData({ ...formData, endTime: e.target.value })}
                className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
              />
            </div>
          </div>

          {/* Durée estimée */}
          {formData.startTime && formData.endTime && (
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
              <p className="text-sm text-blue-900">
                <Clock size={16} className="inline mr-2" />
                Durée estimée: {' '}
                <span className="font-semibold">
                  {Math.round((new Date(formData.endTime).getTime() - new Date(formData.startTime).getTime()) / (1000 * 60))} minutes
                </span>
              </p>
            </div>
          )}

          {/* Raison détaillée */}
          <div>
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Raison détaillée (optionnel)
            </label>
            <textarea
              value={formData.reason}
              onChange={(e) => setFormData({ ...formData, reason: e.target.value })}
              rows={3}
              placeholder="Ajoutez des détails supplémentaires sur votre demande..."
              className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
            />
          </div>

          {/* Informations */}
          <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-4">
            <p className="text-sm text-yellow-900">
              <span className="font-medium">Note:</span> Votre responsable recevra une notification et pourra approuver ou rejeter votre demande.
              Le temps sera comptabilisé en pause une fois la demande approuvée.
            </p>
          </div>

          {/* Actions */}
          <div className="flex gap-3 pt-4 border-t">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 px-4 py-3 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50 font-medium"
            >
              Annuler
            </button>
            <button
              type="submit"
              disabled={loading || !formData.breakType || !formData.managerId}
              className="flex-1 px-4 py-3 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:bg-gray-400 flex items-center justify-center gap-2 font-medium"
            >
              <Send size={18} />
              {loading ? 'Envoi...' : 'Envoyer la demande'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
