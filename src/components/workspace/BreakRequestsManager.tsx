import { useState, useEffect } from 'react';
import { Clock, Check, X, Eye, AlertCircle, Filter, Calendar } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface BreakRequest {
  id: string;
  employee_id: string;
  requested_by: string;
  manager_id: string;
  break_type: string;
  reason: string;
  start_time: string;
  end_time: string;
  duration_minutes: number;
  status: 'pending' | 'approved' | 'rejected';
  manager_response: string;
  reviewed_at: string;
  created_at: string;
  requester?: {
    first_name: string;
    last_name: string;
  };
}

export default function BreakRequestsManager() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [requests, setRequests] = useState<BreakRequest[]>([]);
  const [filter, setFilter] = useState<'all' | 'pending' | 'approved' | 'rejected'>('pending');
  const [selectedRequest, setSelectedRequest] = useState<BreakRequest | null>(null);
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [managerResponse, setManagerResponse] = useState('');
  const [processing, setProcessing] = useState(false);
  const [isManager, setIsManager] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    checkPermissions();
    loadRequests();
  }, [user, filter]);

  const checkPermissions = async () => {
    if (!user) return;

    try {
      // Vérifier si c'est un manager
      const { data: empData } = await supabase
        .from('employees')
        .select('id')
        .eq('user_id', user.id)
        .maybeSingle();

      if (empData) {
        const { count } = await supabase
          .from('employees')
          .select('id', { count: 'exact', head: true })
          .eq('manager_id', empData.id);

        setIsManager(count! > 0);
      }

      // Vérifier si c'est un admin
      const { data: profile } = await supabase
        .from('profiles')
        .select('role_id, roles(name)')
        .eq('id', user.id)
        .maybeSingle();

      if (profile?.roles?.name && ['Admin', 'Super Admin'].includes(profile.roles.name)) {
        setIsAdmin(true);
      }
    } catch (error) {
      console.error('Error checking permissions:', error);
    }
  };

  const loadRequests = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      let query = supabase
        .from('break_requests')
        .select(`
          *,
          requester:requested_by (
            first_name,
            last_name
          )
        `)
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });

      if (filter !== 'all') {
        query = query.eq('status', filter);
      }

      const { data, error } = await query;

      if (error) throw error;
      setRequests(data || []);
    } catch (error) {
      console.error('Error loading requests:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleReview = (request: BreakRequest) => {
    setSelectedRequest(request);
    setManagerResponse('');
    setShowReviewModal(true);
  };

  const handleApprove = async () => {
    if (!selectedRequest || !user) return;

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('break_requests')
        .update({
          status: 'approved',
          manager_response: managerResponse,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      alert('Demande approuvée avec succès');
      setShowReviewModal(false);
      loadRequests();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const handleReject = async () => {
    if (!selectedRequest || !user) return;

    if (!managerResponse.trim()) {
      alert('Veuillez indiquer la raison du rejet');
      return;
    }

    setProcessing(true);
    try {
      const { error } = await supabase
        .from('break_requests')
        .update({
          status: 'rejected',
          manager_response: managerResponse,
          reviewed_at: new Date().toISOString(),
          reviewed_by: user.id
        })
        .eq('id', selectedRequest.id);

      if (error) throw error;

      alert('Demande rejetée');
      setShowReviewModal(false);
      loadRequests();
    } catch (error: any) {
      alert('Erreur: ' + error.message);
    } finally {
      setProcessing(false);
    }
  };

  const getStatusBadge = (status: string) => {
    const styles = {
      pending: 'bg-yellow-100 text-yellow-800 border-yellow-300',
      approved: 'bg-green-100 text-green-800 border-green-300',
      rejected: 'bg-red-100 text-red-800 border-red-300'
    };

    const labels = {
      pending: 'En attente',
      approved: 'Approuvée',
      rejected: 'Rejetée'
    };

    return (
      <span className={`px-3 py-1 rounded-full text-xs font-medium border ${styles[status as keyof typeof styles]}`}>
        {labels[status as keyof typeof labels]}
      </span>
    );
  };

  if (!isManager && !isAdmin) {
    return (
      <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-6 text-center">
        <AlertCircle size={48} className="mx-auto text-yellow-600 mb-3" />
        <p className="text-yellow-900 font-medium">Accès réservé aux responsables et administrateurs</p>
        <p className="text-yellow-700 text-sm mt-2">Vous devez être manager ou admin pour gérer les demandes de pause.</p>
      </div>
    );
  }

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* En-tête et filtres */}
      <div className="bg-gradient-to-r from-blue-600 to-blue-700 rounded-xl p-6 text-white">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h2 className="text-2xl font-bold">Demandes de pause</h2>
            <p className="text-blue-100 mt-1">Gérez les demandes de votre équipe</p>
          </div>
          <div className="bg-white/20 rounded-lg px-4 py-2">
            <div className="text-3xl font-bold">{requests.length}</div>
            <div className="text-sm text-blue-100">Demande(s)</div>
          </div>
        </div>

        {/* Filtres */}
        <div className="flex gap-2">
          {[
            { value: 'all', label: 'Toutes' },
            { value: 'pending', label: 'En attente' },
            { value: 'approved', label: 'Approuvées' },
            { value: 'rejected', label: 'Rejetées' }
          ].map((f) => (
            <button
              key={f.value}
              onClick={() => setFilter(f.value as any)}
              className={`px-4 py-2 rounded-lg font-medium transition-colors ${
                filter === f.value
                  ? 'bg-white text-blue-600'
                  : 'bg-white/20 text-white hover:bg-white/30'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Liste des demandes */}
      {requests.length === 0 ? (
        <div className="bg-white rounded-xl border border-gray-200 p-12 text-center">
          <Clock size={48} className="mx-auto text-gray-400 mb-4" />
          <p className="text-gray-600 font-medium">Aucune demande de pause</p>
          <p className="text-gray-500 text-sm mt-2">
            {filter === 'pending'
              ? "Il n'y a aucune demande en attente pour le moment"
              : `Aucune demande ${filter}`
            }
          </p>
        </div>
      ) : (
        <div className="grid gap-4">
          {requests.map((request) => (
            <div
              key={request.id}
              className="bg-white rounded-xl border-2 border-gray-200 hover:border-blue-300 p-6 transition-all"
            >
              <div className="flex items-start justify-between mb-4">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                    <Clock className="text-blue-600" size={24} />
                  </div>
                  <div>
                    <h3 className="font-semibold text-gray-900">
                      {request.requester?.first_name} {request.requester?.last_name}
                    </h3>
                    <p className="text-sm text-gray-600">{request.break_type}</p>
                  </div>
                </div>
                {getStatusBadge(request.status)}
              </div>

              <div className="grid grid-cols-3 gap-4 mb-4">
                <div>
                  <p className="text-xs text-gray-500 mb-1">Début</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(request.start_time).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Fin</p>
                  <p className="text-sm font-medium text-gray-900">
                    {new Date(request.end_time).toLocaleString('fr-FR', {
                      day: '2-digit',
                      month: '2-digit',
                      hour: '2-digit',
                      minute: '2-digit'
                    })}
                  </p>
                </div>
                <div>
                  <p className="text-xs text-gray-500 mb-1">Durée</p>
                  <p className="text-sm font-medium text-gray-900">
                    {request.duration_minutes} min
                  </p>
                </div>
              </div>

              {request.reason && (
                <div className="bg-gray-50 rounded-lg p-3 mb-4">
                  <p className="text-sm text-gray-700">{request.reason}</p>
                </div>
              )}

              {request.manager_response && (
                <div className="bg-blue-50 rounded-lg p-3 mb-4">
                  <p className="text-xs text-blue-600 font-medium mb-1">Réponse du manager</p>
                  <p className="text-sm text-blue-900">{request.manager_response}</p>
                </div>
              )}

              {request.status === 'pending' && (
                <div className="flex gap-2 pt-4 border-t">
                  <button
                    onClick={() => handleReview(request)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 font-medium"
                  >
                    <Check size={18} />
                    Approuver
                  </button>
                  <button
                    onClick={() => handleReview(request)}
                    className="flex-1 flex items-center justify-center gap-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 font-medium"
                  >
                    <X size={18} />
                    Rejeter
                  </button>
                </div>
              )}
            </div>
          ))}
        </div>
      )}

      {/* Modal de révision */}
      {showReviewModal && selectedRequest && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl shadow-2xl max-w-lg w-full">
            <div className="bg-gradient-to-r from-blue-600 to-blue-700 px-6 py-4 rounded-t-xl">
              <h3 className="text-xl font-bold text-white">Examiner la demande</h3>
            </div>

            <div className="p-6 space-y-4">
              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-2">Employé</p>
                <p className="font-semibold text-gray-900">
                  {selectedRequest.requester?.first_name} {selectedRequest.requester?.last_name}
                </p>
              </div>

              <div className="bg-gray-50 rounded-lg p-4">
                <p className="text-sm text-gray-600 mb-2">Type de pause</p>
                <p className="font-semibold text-gray-900">{selectedRequest.break_type}</p>
              </div>

              {selectedRequest.reason && (
                <div className="bg-gray-50 rounded-lg p-4">
                  <p className="text-sm text-gray-600 mb-2">Raison</p>
                  <p className="text-gray-900">{selectedRequest.reason}</p>
                </div>
              )}

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Commentaire (optionnel pour approbation, requis pour rejet)
                </label>
                <textarea
                  value={managerResponse}
                  onChange={(e) => setManagerResponse(e.target.value)}
                  rows={3}
                  placeholder="Ajoutez un commentaire..."
                  className="w-full px-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 resize-none"
                />
              </div>

              <div className="flex gap-3 pt-4 border-t">
                <button
                  onClick={() => setShowReviewModal(false)}
                  className="flex-1 px-4 py-2 border border-gray-300 text-gray-700 rounded-lg hover:bg-gray-50"
                >
                  Annuler
                </button>
                <button
                  onClick={handleReject}
                  disabled={processing}
                  className="flex-1 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  <X size={18} />
                  Rejeter
                </button>
                <button
                  onClick={handleApprove}
                  disabled={processing}
                  className="flex-1 px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:bg-gray-400 flex items-center justify-center gap-2"
                >
                  <Check size={18} />
                  Approuver
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
