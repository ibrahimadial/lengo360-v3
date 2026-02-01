import { useState, useEffect } from 'react';
import { Users, Check, X, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useSubscription } from '../../hooks/useSubscription';
import { navigateToPage } from '../../utils/navigation';
import PaywallCard from './PaywallCard';
import SubscriptionBadge from './SubscriptionBadge';

export default function ConnectionManager() {
  const [connections, setConnections] = useState<any[]>([]);
  const [currentCompanyId, setCurrentCompanyId] = useState<string>('');
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<string>('all');
  const [hasNetworkPack, setHasNetworkPack] = useState(false);
  const { subscription, startSubscription } = useSubscription();

  useEffect(() => {
    checkNetworkPack();
    fetchConnections();
  }, []);

  const checkNetworkPack = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const { data: packData } = await supabase
        .from('company_network_packs')
        .select(`
          *,
          network_packs!inner(slug, name)
        `)
        .eq('company_id', profile.company_id)
        .in('status', ['active', 'cancelled'])
        .gte('expires_at', new Date().toISOString())
        .maybeSingle();

      const packSlug = packData?.network_packs?.slug;
      setHasNetworkPack(packSlug === 'bate' || packSlug === 'nimba-verified');
    } catch (error) {
    }
  };

  const fetchConnections = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      setCurrentCompanyId(profile.company_id);

      const { data, error } = await supabase
        .from('network_connections')
        .select(`
          *,
          requester:companies!network_connections_requester_company_id_fkey(id, name, logo_url, business_sector),
          receiver:companies!network_connections_receiver_company_id_fkey(id, name, logo_url, business_sector)
        `)
        .or(`requester_company_id.eq.${profile.company_id},receiver_company_id.eq.${profile.company_id}`)
        .order('created_at', { ascending: false });

      if (error) throw error;
      setConnections(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleAccept = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('network_connections')
        .update({
          status: 'accepted',
          connected_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        })
        .eq('id', connectionId);

      if (error) throw error;
      await fetchConnections();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de l\'acceptation');
    }
  };

  const handleReject = async (connectionId: string) => {
    try {
      const { error } = await supabase
        .from('network_connections')
        .update({
          status: 'rejected',
          updated_at: new Date().toISOString()
        })
        .eq('id', connectionId);

      if (error) throw error;
      await fetchConnections();
    } catch (error: any) {
      alert(error.message || 'Erreur lors du rejet');
    }
  };

  const handleRemove = async (connectionId: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette connexion ?')) return;

    try {
      const { error } = await supabase
        .from('network_connections')
        .delete()
        .eq('id', connectionId);

      if (error) throw error;
      await fetchConnections();
    } catch (error: any) {
      alert(error.message || 'Erreur lors de la suppression');
    }
  };

  const filteredConnections = connections.filter(conn => {
    if (filter === 'all') return true;
    if (filter === 'pending') return conn.status === 'pending' && conn.receiver_company_id === currentCompanyId;
    if (filter === 'sent') return conn.status === 'pending' && conn.requester_company_id === currentCompanyId;
    if (filter === 'accepted') return conn.status === 'accepted';
    return true;
  });

  const pendingRequests = connections.filter(
    c => c.status === 'pending' && c.receiver_company_id === currentCompanyId
  ).length;

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  if (!hasNetworkPack) {
    return (
      <div className="space-y-6">
        <div className="bg-gradient-to-br from-blue-50 to-cyan-50 rounded-2xl p-12 text-center border border-blue-100">
          <div className="max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-gradient-to-br from-blue-500 to-cyan-600 rounded-full flex items-center justify-center mx-auto mb-6">
              <Users className="text-white" size={40} />
            </div>
            <h2 className="text-3xl font-bold text-gray-900 mb-4">
              Système de mise en relation
            </h2>
            <p className="text-lg text-gray-600 mb-8">
              Développez votre réseau professionnel en vous connectant directement avec d'autres entreprises membres de Lengo 360.
            </p>
            <div className="bg-white rounded-xl p-6 mb-8 text-left">
              <h3 className="font-semibold text-gray-900 mb-4 text-center">Avec le Pack Batè, vous pouvez :</h3>
              <ul className="space-y-3">
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Envoyer des demandes de mise en relation illimitées</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Gérer vos connexions professionnelles</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Accéder aux coordonnées complètes des entreprises</span>
                </li>
                <li className="flex items-start gap-3">
                  <Check className="text-green-500 flex-shrink-0 mt-1" size={20} />
                  <span className="text-gray-700">Profil vérifié avec badge "Membre Connect"</span>
                </li>
              </ul>
            </div>
            <button
              onClick={() => {
                console.log('Bouton cliqué - Navigation vers Pack Network');
                navigateToPage('Pack Network');
              }}
              className="px-8 py-4 bg-gradient-to-r from-blue-600 to-cyan-600 text-white rounded-xl font-semibold hover:from-blue-700 hover:to-cyan-700 transition-all transform hover:scale-105 shadow-lg"
            >
              Découvrir les packs réseau
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Mes Connexions</h2>
          <p className="text-gray-600 mt-1">Gérez vos connexions professionnelles</p>
        </div>
        <SubscriptionBadge active={subscription.active} plan={subscription.plan} />
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-4">
        <div className="flex gap-2">
          <button
            onClick={() => setFilter('all')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'all' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Toutes ({connections.length})
          </button>
          <button
            onClick={() => setFilter('pending')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'pending' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Demandes reçues ({pendingRequests})
          </button>
          <button
            onClick={() => setFilter('sent')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'sent' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Demandes envoyées
          </button>
          <button
            onClick={() => setFilter('accepted')}
            className={`px-4 py-2 rounded-lg ${
              filter === 'accepted' ? 'bg-blue-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            Acceptées
          </button>
        </div>
      </div>

      <div className="space-y-4">
        {filteredConnections.map((connection) => {
          const isReceiver = connection.receiver_company_id === currentCompanyId;
          const otherCompany = isReceiver ? connection.requester : connection.receiver;
          const isPending = connection.status === 'pending';

          return (
            <div key={connection.id} className="bg-white rounded-xl border border-gray-200 p-6">
              <div className="flex items-start justify-between">
                <div className="flex items-center gap-4 flex-1">
                  {otherCompany?.logo_url ? (
                    <img src={otherCompany.logo_url} alt={otherCompany.name} className="w-16 h-16 rounded-lg object-cover" />
                  ) : (
                    <div className="w-16 h-16 bg-blue-100 rounded-lg flex items-center justify-center">
                      <Users className="text-blue-600" size={32} />
                    </div>
                  )}
                  <div className="flex-1">
                    <h3 className="font-semibold text-gray-900">{otherCompany?.name}</h3>
                    {otherCompany?.business_sector && (
                      <p className="text-sm text-gray-600">{otherCompany.business_sector}</p>
                    )}
                    {connection.message && (
                      <p className="text-sm text-gray-600 mt-2 italic">"{connection.message}"</p>
                    )}
                    <p className="text-xs text-gray-500 mt-2">
                      {new Date(connection.created_at).toLocaleDateString('fr-FR')}
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  {connection.status === 'accepted' && (
                    <>
                      <span className="px-3 py-1 bg-green-100 text-green-700 text-sm rounded-full flex items-center gap-1">
                        <Check size={14} />
                        Connecté
                      </span>
                      <button
                        onClick={() => handleRemove(connection.id)}
                        className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        Supprimer
                      </button>
                    </>
                  )}

                  {isPending && isReceiver && (
                    <>
                      <button
                        onClick={() => handleAccept(connection.id)}
                        className="px-4 py-2 bg-green-600 text-white rounded-lg hover:bg-green-700 flex items-center gap-2"
                      >
                        <Check size={16} />
                        Accepter
                      </button>
                      <button
                        onClick={() => handleReject(connection.id)}
                        className="px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 flex items-center gap-2"
                      >
                        <X size={16} />
                        Refuser
                      </button>
                    </>
                  )}

                  {isPending && !isReceiver && (
                    <>
                      <span className="px-3 py-1 bg-orange-100 text-orange-700 text-sm rounded-full flex items-center gap-1">
                        <Clock size={14} />
                        En attente
                      </span>
                      <button
                        onClick={() => handleRemove(connection.id)}
                        className="px-3 py-1 text-red-600 hover:bg-red-50 rounded-lg"
                      >
                        Annuler
                      </button>
                    </>
                  )}

                  {connection.status === 'rejected' && (
                    <span className="px-3 py-1 bg-red-100 text-red-700 text-sm rounded-full flex items-center gap-1">
                      <X size={14} />
                      Refusée
                    </span>
                  )}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {filteredConnections.length === 0 && (
        <div className="text-center py-12 bg-white rounded-xl border border-gray-200">
          <Users className="mx-auto text-gray-400 mb-4" size={48} />
          <p className="text-gray-500">Aucune connexion trouvée</p>
        </div>
      )}
    </div>
  );
}
