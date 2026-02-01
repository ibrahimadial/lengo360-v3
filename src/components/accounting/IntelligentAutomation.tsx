import { useState, useEffect } from 'react';
import { Bot, Zap, Settings, CheckCircle, XCircle, Play, Pause, Plus, Trash2, Edit2, Save, X, FileText, DollarSign, Link2, Sparkles, Clock } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';
import { useCompanyCurrency } from '../../hooks/useCompanyCurrency';

interface AutomationRule {
  id: string;
  name: string;
  description: string;
  type: 'categorization' | 'lettrage' | 'reconciliation' | 'journal_entry';
  trigger: string;
  conditions: RuleCondition[];
  actions: RuleAction[];
  is_active: boolean;
  execution_count: number;
  last_executed: string | null;
  created_at: string;
}

interface RuleCondition {
  field: string;
  operator: string;
  value: string;
}

interface RuleAction {
  type: string;
  account_id?: string;
  label?: string;
  amount?: number;
}

interface AutomationLog {
  id: string;
  rule_id: string;
  rule_name: string;
  status: 'success' | 'error';
  message: string;
  executed_at: string;
}

export default function IntelligentAutomation() {
  const { user } = useAuth();
  const { currency } = useCompanyCurrency();
  const [loading, setLoading] = useState(true);
  const [rules, setRules] = useState<AutomationRule[]>([]);
  const [logs, setLogs] = useState<AutomationLog[]>([]);
  const [activeTab, setActiveTab] = useState<'rules' | 'logs'>('rules');
  const [showRuleForm, setShowRuleForm] = useState(false);
  const [editingRule, setEditingRule] = useState<AutomationRule | null>(null);

  const [newRule, setNewRule] = useState({
    name: '',
    description: '',
    type: 'categorization' as const,
    trigger: 'on_invoice_creation',
    is_active: true,
  });

  useEffect(() => {
    if (user) {
      fetchAutomationData();
    }
  }, [user]);

  const fetchAutomationData = async () => {
    try {
      setRules(generateDemoRules());
      setLogs(generateDemoLogs());
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const generateDemoRules = (): AutomationRule[] => {
    return [
      {
        id: '1',
        name: 'Comptabilisation automatique des ventes',
        description: 'Crée automatiquement les écritures comptables lors de la création d\'une facture',
        type: 'journal_entry',
        trigger: 'on_invoice_creation',
        conditions: [
          { field: 'invoice.status', operator: 'equals', value: 'validated' },
        ],
        actions: [
          { type: 'create_journal_entry', account_id: '411', label: 'Clients' },
          { type: 'create_journal_entry', account_id: '707', label: 'Ventes' },
        ],
        is_active: true,
        execution_count: 156,
        last_executed: new Date(Date.now() - 3600000).toISOString(),
        created_at: new Date(Date.now() - 30 * 24 * 3600000).toISOString(),
      },
      {
        id: '2',
        name: 'Lettrage automatique des paiements',
        description: 'Rapproche automatiquement les paiements avec les factures correspondantes',
        type: 'lettrage',
        trigger: 'on_payment_received',
        conditions: [
          { field: 'payment.reference', operator: 'contains', value: 'INV-' },
        ],
        actions: [
          { type: 'match_invoice', label: 'Recherche par référence' },
          { type: 'update_status', label: 'Marquer comme payé' },
        ],
        is_active: true,
        execution_count: 89,
        last_executed: new Date(Date.now() - 7200000).toISOString(),
        created_at: new Date(Date.now() - 60 * 24 * 3600000).toISOString(),
      },
      {
        id: '3',
        name: 'Catégorisation des dépenses',
        description: 'Classe automatiquement les dépenses dans les bonnes catégories comptables',
        type: 'categorization',
        trigger: 'on_expense_creation',
        conditions: [
          { field: 'expense.description', operator: 'contains', value: 'transport|carburant|taxi' },
        ],
        actions: [
          { type: 'assign_account', account_id: '6251', label: 'Frais de déplacement' },
        ],
        is_active: true,
        execution_count: 234,
        last_executed: new Date(Date.now() - 14400000).toISOString(),
        created_at: new Date(Date.now() - 45 * 24 * 3600000).toISOString(),
      },
      {
        id: '4',
        name: 'Rapprochement bancaire assisté',
        description: 'Suggère automatiquement les correspondances entre relevés bancaires et écritures',
        type: 'reconciliation',
        trigger: 'on_bank_statement_import',
        conditions: [
          { field: 'transaction.amount', operator: 'matches', value: 'journal_entry.amount' },
        ],
        actions: [
          { type: 'suggest_match', label: 'Proposer rapprochement' },
        ],
        is_active: false,
        execution_count: 42,
        last_executed: new Date(Date.now() - 86400000).toISOString(),
        created_at: new Date(Date.now() - 20 * 24 * 3600000).toISOString(),
      },
    ];
  };

  const generateDemoLogs = (): AutomationLog[] => {
    return [
      {
        id: '1',
        rule_id: '1',
        rule_name: 'Comptabilisation automatique des ventes',
        status: 'success',
        message: 'Écritures comptables créées pour la facture INV-2025-0142',
        executed_at: new Date(Date.now() - 3600000).toISOString(),
      },
      {
        id: '2',
        rule_id: '2',
        rule_name: 'Lettrage automatique des paiements',
        status: 'success',
        message: 'Paiement rapproché avec la facture INV-2025-0141',
        executed_at: new Date(Date.now() - 7200000).toISOString(),
      },
      {
        id: '3',
        rule_id: '3',
        rule_name: 'Catégorisation des dépenses',
        status: 'success',
        message: 'Dépense "Taxi aéroport" classée en compte 6251',
        executed_at: new Date(Date.now() - 14400000).toISOString(),
      },
      {
        id: '4',
        rule_id: '1',
        rule_name: 'Comptabilisation automatique des ventes',
        status: 'error',
        message: 'Échec : compte de vente non configuré pour ce type de produit',
        executed_at: new Date(Date.now() - 21600000).toISOString(),
      },
      {
        id: '5',
        rule_id: '2',
        rule_name: 'Lettrage automatique des paiements',
        status: 'success',
        message: 'Paiement rapproché avec la facture INV-2025-0139',
        executed_at: new Date(Date.now() - 28800000).toISOString(),
      },
    ];
  };

  const toggleRuleStatus = (ruleId: string) => {
    setRules(rules.map(rule =>
      rule.id === ruleId ? { ...rule, is_active: !rule.is_active } : rule
    ));
  };

  const deleteRule = (ruleId: string) => {
    if (confirm('Êtes-vous sûr de vouloir supprimer cette règle ?')) {
      setRules(rules.filter(rule => rule.id !== ruleId));
    }
  };

  const handleSaveRule = () => {
    if (!newRule.name || !newRule.description) {
      alert('Veuillez remplir tous les champs obligatoires');
      return;
    }

    const rule: AutomationRule = {
      id: Date.now().toString(),
      ...newRule,
      conditions: [],
      actions: [],
      execution_count: 0,
      last_executed: null,
      created_at: new Date().toISOString(),
    };

    setRules([...rules, rule]);
    setShowRuleForm(false);
    setNewRule({
      name: '',
      description: '',
      type: 'categorization',
      trigger: 'on_invoice_creation',
      is_active: true,
    });
  };

  const getRuleTypeLabel = (type: string) => {
    const labels = {
      categorization: 'Catégorisation',
      lettrage: 'Lettrage',
      reconciliation: 'Rapprochement',
      journal_entry: 'Écriture comptable',
    };
    return labels[type as keyof typeof labels] || type;
  };

  const getRuleTypeBadge = (type: string) => {
    const colors = {
      categorization: 'bg-blue-100 text-blue-800',
      lettrage: 'bg-green-100 text-green-800',
      reconciliation: 'bg-purple-100 text-purple-800',
      journal_entry: 'bg-orange-100 text-orange-800',
    };
    return colors[type as keyof typeof colors] || 'bg-gray-100 text-gray-800';
  };

  const formatCondition = (condition: RuleCondition) => {
    const fieldLabels: Record<string, string> = {
      'invoice.status': 'Statut de la facture',
      'invoice.amount': 'Montant de la facture',
      'payment.reference': 'Référence du paiement',
      'payment.amount': 'Montant du paiement',
      'expense.description': 'Description de la dépense',
      'expense.amount': 'Montant de la dépense',
      'transaction.amount': 'Montant de la transaction',
    };

    const operatorLabels: Record<string, string> = {
      'equals': 'est égal à',
      'not_equals': 'n\'est pas égal à',
      'contains': 'contient',
      'not_contains': 'ne contient pas',
      'greater_than': 'est supérieur à',
      'less_than': 'est inférieur à',
      'matches': 'correspond à',
    };

    const valueLabels: Record<string, string> = {
      'validated': 'Validée',
      'draft': 'Brouillon',
      'paid': 'Payée',
      'journal_entry.amount': 'le montant de l\'écriture',
    };

    const field = fieldLabels[condition.field] || condition.field;
    const operator = operatorLabels[condition.operator] || condition.operator;
    const value = valueLabels[condition.value] || condition.value;

    return { field, operator, value };
  };

  const formatAction = (action: RuleAction) => {
    const typeLabels: Record<string, string> = {
      'create_journal_entry': 'Créer une écriture comptable',
      'match_invoice': 'Rapprocher avec une facture',
      'update_status': 'Mettre à jour le statut',
      'assign_account': 'Affecter au compte',
      'suggest_match': 'Suggérer un rapprochement',
    };

    const type = typeLabels[action.type] || action.type;

    return { type, details: action.label || action.account_id || '' };
  };

  const formatTrigger = (trigger: string) => {
    const triggerLabels: Record<string, string> = {
      'on_invoice_creation': 'À la création d\'une facture',
      'on_payment_received': 'À la réception d\'un paiement',
      'on_expense_creation': 'À la création d\'une dépense',
      'on_bank_statement_import': 'À l\'import d\'un relevé bancaire',
      'manual': 'Manuel',
    };

    return triggerLabels[trigger] || trigger;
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
      {/* En-tête */}
      <div className="flex justify-between items-start">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Automatisation intelligente</h2>
          <p className="text-gray-600 mt-1">Configurez des règles pour automatiser vos tâches comptables</p>
        </div>
        <button
          onClick={() => setShowRuleForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle règle
        </button>
      </div>

      {/* Statistiques */}
      <div className="grid md:grid-cols-4 gap-6">
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Règles actives</span>
            <Zap className="text-blue-500" size={20} />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {rules.filter(r => r.is_active).length}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Total règles</span>
            <Settings className="text-gray-500" size={20} />
          </div>
          <div className="text-3xl font-bold text-gray-900">{rules.length}</div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Exécutions réussies</span>
            <CheckCircle className="text-green-500" size={20} />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {logs.filter(l => l.status === 'success').length}
          </div>
        </div>

        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex items-center justify-between mb-2">
            <span className="text-sm text-gray-600">Échecs</span>
            <XCircle className="text-red-500" size={20} />
          </div>
          <div className="text-3xl font-bold text-gray-900">
            {logs.filter(l => l.status === 'error').length}
          </div>
        </div>
      </div>

      {/* Onglets */}
      <div className="flex gap-2 border-b border-gray-200">
        <button
          onClick={() => setActiveTab('rules')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'rules'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <Settings size={18} />
            Règles d'automatisation
          </div>
        </button>
        <button
          onClick={() => setActiveTab('logs')}
          className={`px-6 py-3 font-medium text-sm transition-colors ${
            activeTab === 'logs'
              ? 'border-b-2 border-blue-600 text-blue-600'
              : 'text-gray-600 hover:text-gray-900'
          }`}
        >
          <div className="flex items-center gap-2">
            <FileText size={18} />
            Historique d'exécution
          </div>
        </button>
      </div>

      {/* Formulaire de création de règle */}
      {showRuleForm && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="sticky top-0 bg-white border-b border-gray-200 px-6 py-4 flex justify-between items-center">
              <h3 className="text-xl font-bold text-gray-900">Nouvelle règle d'automatisation</h3>
              <button
                onClick={() => setShowRuleForm(false)}
                className="text-gray-400 hover:text-gray-600"
              >
                <X size={24} />
              </button>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Nom de la règle *
                </label>
                <input
                  type="text"
                  value={newRule.name}
                  onChange={(e) => setNewRule({ ...newRule, name: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  placeholder="Ex: Comptabilisation des achats"
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Description *
                </label>
                <textarea
                  value={newRule.description}
                  onChange={(e) => setNewRule({ ...newRule, description: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                  rows={3}
                  placeholder="Décrivez ce que fait cette règle..."
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Type d'automatisation *
                </label>
                <select
                  value={newRule.type}
                  onChange={(e) => setNewRule({ ...newRule, type: e.target.value as any })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="categorization">Catégorisation automatique</option>
                  <option value="lettrage">Lettrage automatique</option>
                  <option value="reconciliation">Rapprochement bancaire</option>
                  <option value="journal_entry">Écriture comptable automatique</option>
                </select>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Déclencheur
                </label>
                <select
                  value={newRule.trigger}
                  onChange={(e) => setNewRule({ ...newRule, trigger: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="on_invoice_creation">À la création d'une facture</option>
                  <option value="on_payment_received">À la réception d'un paiement</option>
                  <option value="on_expense_creation">À la création d'une dépense</option>
                  <option value="on_bank_statement_import">À l'import d'un relevé bancaire</option>
                  <option value="manual">Manuel</option>
                </select>
              </div>

              <div className="flex items-center gap-2">
                <input
                  type="checkbox"
                  id="is_active"
                  checked={newRule.is_active}
                  onChange={(e) => setNewRule({ ...newRule, is_active: e.target.checked })}
                  className="w-4 h-4 text-blue-600 rounded focus:ring-2 focus:ring-blue-500"
                />
                <label htmlFor="is_active" className="text-sm text-gray-700">
                  Activer cette règle immédiatement
                </label>
              </div>

              <div className="flex justify-end gap-3 pt-4">
                <button
                  onClick={() => setShowRuleForm(false)}
                  className="px-4 py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors"
                >
                  Annuler
                </button>
                <button
                  onClick={handleSaveRule}
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
                >
                  <Save size={18} />
                  Créer la règle
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Contenu des onglets */}
      {activeTab === 'rules' && (
        <div className="space-y-4">
          {rules.length === 0 ? (
            <div className="bg-white rounded-xl border border-gray-200 p-8 text-center">
              <Bot className="mx-auto text-gray-400 mb-4" size={64} />
              <h3 className="text-xl font-bold text-gray-900 mb-2">Aucune règle configurée</h3>
              <p className="text-gray-600 mb-4">
                Commencez par créer votre première règle d'automatisation pour gagner du temps.
              </p>
              <button
                onClick={() => setShowRuleForm(true)}
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors inline-flex items-center gap-2"
              >
                <Plus size={20} />
                Créer une règle
              </button>
            </div>
          ) : (
            rules.map((rule) => (
              <div key={rule.id} className="bg-white rounded-xl border border-gray-200 p-6">
                <div className="flex items-start justify-between mb-4">
                  <div className="flex-1">
                    <div className="flex items-center gap-3 mb-2">
                      <h3 className="text-lg font-bold text-gray-900">{rule.name}</h3>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${getRuleTypeBadge(rule.type)}`}>
                        {getRuleTypeLabel(rule.type)}
                      </span>
                      <span className={`px-3 py-1 rounded-full text-xs font-medium ${rule.is_active ? 'bg-green-100 text-green-800' : 'bg-gray-100 text-gray-800'}`}>
                        {rule.is_active ? 'Active' : 'Inactive'}
                      </span>
                    </div>
                    <p className="text-gray-600 mb-3">{rule.description}</p>
                    <div className="flex items-center gap-4 flex-wrap">
                      <div className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-100 rounded-full text-xs text-indigo-700">
                        <Clock size={12} />
                        <span className="font-medium">Déclencheur:</span>
                        <span>{formatTrigger(rule.trigger)}</span>
                      </div>
                      <div className="flex items-center gap-1 text-sm text-gray-500">
                        <Sparkles size={14} />
                        <span>{rule.execution_count} exécutions</span>
                      </div>
                      {rule.last_executed && (
                        <div className="text-sm text-gray-500">
                          Dernière exécution : {new Date(rule.last_executed).toLocaleString('fr-FR')}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      onClick={() => toggleRuleStatus(rule.id)}
                      className={`p-2 rounded-lg transition-colors ${
                        rule.is_active
                          ? 'bg-yellow-100 text-yellow-700 hover:bg-yellow-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                      title={rule.is_active ? 'Désactiver' : 'Activer'}
                    >
                      {rule.is_active ? <Pause size={18} /> : <Play size={18} />}
                    </button>
                    <button
                      onClick={() => deleteRule(rule.id)}
                      className="p-2 bg-red-100 text-red-700 rounded-lg hover:bg-red-200 transition-colors"
                      title="Supprimer"
                    >
                      <Trash2 size={18} />
                    </button>
                  </div>
                </div>

                {/* Conditions et actions */}
                <div className="grid md:grid-cols-2 gap-4 pt-4 border-t border-gray-200">
                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Link2 size={16} className="text-purple-500" />
                      Conditions ({rule.conditions.length})
                    </h4>
                    {rule.conditions.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">Aucune condition définie</p>
                    ) : (
                      <div className="space-y-2">
                        {rule.conditions.map((condition, index) => {
                          const formatted = formatCondition(condition);
                          return (
                            <div key={index} className="bg-purple-50 border border-purple-200 rounded-lg p-3">
                              <div className="text-xs text-purple-600 font-medium mb-1">SI</div>
                              <div className="text-sm text-gray-900">
                                <span className="font-semibold">{formatted.field}</span>
                                {' '}<span className="text-purple-600">{formatted.operator}</span>{' '}
                                <span className="font-medium text-purple-700">"{formatted.value}"</span>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold text-gray-700 mb-3 flex items-center gap-2">
                      <Zap size={16} className="text-blue-500" />
                      Actions ({rule.actions.length})
                    </h4>
                    {rule.actions.length === 0 ? (
                      <p className="text-sm text-gray-500 italic">Aucune action définie</p>
                    ) : (
                      <div className="space-y-2">
                        {rule.actions.map((action, index) => {
                          const formatted = formatAction(action);
                          return (
                            <div key={index} className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                              <div className="text-xs text-blue-600 font-medium mb-1">ALORS</div>
                              <div className="text-sm text-gray-900">
                                <div className="font-semibold text-blue-700">{formatted.type}</div>
                                {formatted.details && (
                                  <div className="text-gray-600 mt-1">→ {formatted.details}</div>
                                )}
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {activeTab === 'logs' && (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Date</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Règle</th>
                  <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Message</th>
                  <th className="text-center py-3 px-4 text-sm font-semibold text-gray-700">Statut</th>
                </tr>
              </thead>
              <tbody>
                {logs.length === 0 ? (
                  <tr>
                    <td colSpan={4} className="text-center py-8 text-gray-500">
                      Aucun historique d'exécution
                    </td>
                  </tr>
                ) : (
                  logs.map((log) => (
                    <tr key={log.id} className="border-b border-gray-100 hover:bg-gray-50">
                      <td className="py-3 px-4 text-sm text-gray-900">
                        {new Date(log.executed_at).toLocaleString('fr-FR')}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-900 font-medium">
                        {log.rule_name}
                      </td>
                      <td className="py-3 px-4 text-sm text-gray-600">{log.message}</td>
                      <td className="py-3 px-4 text-center">
                        <span className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-medium ${
                          log.status === 'success'
                            ? 'bg-green-100 text-green-800'
                            : 'bg-red-100 text-red-800'
                        }`}>
                          {log.status === 'success' ? (
                            <><CheckCircle size={14} /> Succès</>
                          ) : (
                            <><XCircle size={14} /> Échec</>
                          )}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Guide d'utilisation */}
      <div className="bg-gradient-to-r from-blue-50 to-purple-50 border border-blue-200 rounded-xl p-6">
        <div className="flex items-start gap-4">
          <Bot className="text-blue-600 flex-shrink-0" size={32} />
          <div>
            <h4 className="font-bold text-gray-900 mb-3">Comment utiliser l'automatisation intelligente ?</h4>
            <div className="grid md:grid-cols-2 gap-4 text-sm text-gray-700">
              <div>
                <strong>1. Créez des règles :</strong> Définissez les conditions et actions pour automatiser vos tâches répétitives.
              </div>
              <div>
                <strong>2. Testez en mode manuel :</strong> Vérifiez que votre règle fonctionne correctement avant de l'activer.
              </div>
              <div>
                <strong>3. Activez l'automatisation :</strong> Une fois validée, la règle s'exécutera automatiquement.
              </div>
              <div>
                <strong>4. Surveillez les logs :</strong> Consultez l'historique pour vérifier les exécutions et détecter les erreurs.
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
