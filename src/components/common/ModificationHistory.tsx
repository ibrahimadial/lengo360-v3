import { useState, useEffect } from 'react';
import { Clock, User, FileText, ChevronDown, ChevronUp } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface ModificationHistoryProps {
  tableName: 'quotes' | 'invoices' | 'crm_opportunities';
  recordId: string;
  showCompact?: boolean;
}

interface HistoryEntry {
  id: string;
  action: string;
  changes_summary: string;
  modified_by_name: string;
  modified_at: string;
}

export default function ModificationHistory({ tableName, recordId, showCompact = false }: ModificationHistoryProps) {
  const [history, setHistory] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [expanded, setExpanded] = useState(!showCompact);

  useEffect(() => {
    loadHistory();
  }, [tableName, recordId]);

  const loadHistory = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase.rpc('get_record_history', {
        p_table_name: tableName,
        p_record_id: recordId
      });

      if (error) throw error;
      setHistory(data || []);
    } catch (error) {
      console.error('Erreur chargement historique:', error);
    } finally {
      setLoading(false);
    }
  };

  const getActionColor = (action: string) => {
    switch (action) {
      case 'created':
      case 'insert':
        return 'bg-green-100 text-green-800 border-green-200';
      case 'updated':
      case 'update':
        return 'bg-blue-100 text-blue-800 border-blue-200';
      case 'deleted':
      case 'delete':
        return 'bg-red-100 text-red-800 border-red-200';
      default:
        return 'bg-gray-100 text-gray-800 border-gray-200';
    }
  };

  const getActionLabel = (action: string) => {
    switch (action) {
      case 'created':
      case 'insert':
        return 'Création';
      case 'updated':
      case 'update':
        return 'Modification';
      case 'deleted':
      case 'delete':
        return 'Suppression';
      default:
        return action;
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffInSeconds = Math.floor((now.getTime() - date.getTime()) / 1000);

    if (diffInSeconds < 60) return 'À l\'instant';
    if (diffInSeconds < 3600) return `Il y a ${Math.floor(diffInSeconds / 60)} min`;
    if (diffInSeconds < 86400) return `Il y a ${Math.floor(diffInSeconds / 3600)} h`;
    if (diffInSeconds < 604800) return `Il y a ${Math.floor(diffInSeconds / 86400)} j`;

    return new Intl.DateTimeFormat('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    }).format(date);
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center p-4">
        <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (history.length === 0) {
    return (
      <div className="text-center py-4 text-gray-500 text-sm">
        <FileText size={24} className="mx-auto mb-2 opacity-50" />
        Aucun historique disponible
      </div>
    );
  }

  if (showCompact && !expanded) {
    return (
      <div className="border rounded-lg p-3 bg-gray-50">
        <button
          onClick={() => setExpanded(true)}
          className="w-full flex items-center justify-between text-sm text-gray-700 hover:text-gray-900"
        >
          <div className="flex items-center gap-2">
            <Clock size={16} />
            <span className="font-medium">Historique des modifications</span>
            <span className="text-gray-500">({history.length})</span>
          </div>
          <ChevronDown size={16} />
        </button>
      </div>
    );
  }

  return (
    <div className="border rounded-lg bg-white">
      {/* En-tête */}
      <div className="border-b px-4 py-3 bg-gray-50 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Clock size={18} className="text-gray-600" />
          <h3 className="font-semibold text-gray-900">Historique des modifications</h3>
          <span className="text-sm text-gray-500">({history.length})</span>
        </div>
        {showCompact && (
          <button
            onClick={() => setExpanded(false)}
            className="text-gray-500 hover:text-gray-700"
          >
            <ChevronUp size={18} />
          </button>
        )}
      </div>

      {/* Timeline */}
      <div className="p-4">
        <div className="space-y-4">
          {history.map((entry, index) => (
            <div key={entry.id} className="relative">
              {/* Ligne de connexion */}
              {index < history.length - 1 && (
                <div className="absolute left-4 top-8 bottom-0 w-0.5 bg-gray-200"></div>
              )}

              {/* Entrée */}
              <div className="flex gap-3">
                {/* Icon avec badge d'action */}
                <div className="relative flex-shrink-0">
                  <div className={`w-8 h-8 rounded-full flex items-center justify-center border-2 ${getActionColor(entry.action)}`}>
                    <User size={14} />
                  </div>
                </div>

                {/* Contenu */}
                <div className="flex-1 min-w-0">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-gray-900 text-sm">
                          {entry.modified_by_name || 'Utilisateur inconnu'}
                        </span>
                        <span className={`inline-flex items-center px-2 py-0.5 rounded text-xs font-medium border ${getActionColor(entry.action)}`}>
                          {getActionLabel(entry.action)}
                        </span>
                      </div>
                      <p className="text-sm text-gray-600 mt-1">
                        {entry.changes_summary}
                      </p>
                    </div>
                    <span className="text-xs text-gray-500 whitespace-nowrap">
                      {formatDate(entry.modified_at)}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Pied avec info créateur */}
      {history.length > 0 && history[history.length - 1]?.action === 'created' && (
        <div className="border-t px-4 py-2 bg-gray-50 text-xs text-gray-600 flex items-center gap-1">
          <User size={12} />
          <span>
            Créé par <span className="font-medium">{history[history.length - 1].modified_by_name}</span>
          </span>
        </div>
      )}
    </div>
  );
}
