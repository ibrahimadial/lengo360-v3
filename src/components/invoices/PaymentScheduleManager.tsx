import { useState, useEffect } from 'react';
import { Calendar, Plus, Trash2, DollarSign, Clock, AlertCircle } from 'lucide-react';
import { useNumberInput } from '../../hooks/useNumberInput';
import { formatCurrency } from '../../utils/formatCurrency';

interface PaymentScheduleItem {
  installment_number: number;
  due_date: string;
  amount: number;
  notes?: string;
}

interface PaymentScheduleManagerProps {
  totalAmount: number;
  currency: string;
  issueDate: string;
  onScheduleChange: (schedules: PaymentScheduleItem[], paymentType: 'full' | 'installments', installmentPlan?: string) => void;
}

export default function PaymentScheduleManager({
  totalAmount,
  currency,
  issueDate,
  onScheduleChange
}: PaymentScheduleManagerProps) {
  const { handleFocus } = useNumberInput();
  const [paymentType, setPaymentType] = useState<'full' | 'installments'>('full');
  const [planType, setPlanType] = useState<'predefined' | 'custom'>('predefined');
  const [predefinedPlan, setPredefinedPlan] = useState<'2_equal' | '3_equal' | '4_equal' | 'monthly'>('2_equal');
  const [customSchedules, setCustomSchedules] = useState<PaymentScheduleItem[]>([]);
  const [monthlyDuration, setMonthlyDuration] = useState(6);

  useEffect(() => {
    if (paymentType === 'installments') {
      if (planType === 'predefined') {
        generatePredefinedSchedule();
      }
    } else {
      onScheduleChange([], 'full');
    }
  }, [paymentType, planType, predefinedPlan, totalAmount, issueDate, monthlyDuration]);

  useEffect(() => {
    if (planType === 'custom' && customSchedules.length > 0) {
      onScheduleChange(customSchedules, 'installments', 'custom');
    }
  }, [customSchedules]);

  const generatePredefinedSchedule = () => {
    if (totalAmount <= 0) return;

    const baseDate = new Date(issueDate || new Date());
    let schedules: PaymentScheduleItem[] = [];

    switch (predefinedPlan) {
      case '2_equal':
        schedules = [
          {
            installment_number: 1,
            due_date: addDays(baseDate, 0).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 2).toFixed(2)),
            notes: 'Premier versement (50%)'
          },
          {
            installment_number: 2,
            due_date: addMonths(baseDate, 1).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 2).toFixed(2)),
            notes: 'Deuxième versement (50%)'
          }
        ];
        break;

      case '3_equal':
        schedules = [
          {
            installment_number: 1,
            due_date: addDays(baseDate, 0).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 3).toFixed(2)),
            notes: 'Premier versement (33%)'
          },
          {
            installment_number: 2,
            due_date: addMonths(baseDate, 1).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 3).toFixed(2)),
            notes: 'Deuxième versement (33%)'
          },
          {
            installment_number: 3,
            due_date: addMonths(baseDate, 2).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 3).toFixed(2)),
            notes: 'Troisième versement (34%)'
          }
        ];
        break;

      case '4_equal':
        schedules = [
          {
            installment_number: 1,
            due_date: addDays(baseDate, 0).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 4).toFixed(2)),
            notes: 'Premier versement (25%)'
          },
          {
            installment_number: 2,
            due_date: addMonths(baseDate, 1).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 4).toFixed(2)),
            notes: 'Deuxième versement (25%)'
          },
          {
            installment_number: 3,
            due_date: addMonths(baseDate, 2).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 4).toFixed(2)),
            notes: 'Troisième versement (25%)'
          },
          {
            installment_number: 4,
            due_date: addMonths(baseDate, 3).toISOString().split('T')[0],
            amount: parseFloat((totalAmount / 4).toFixed(2)),
            notes: 'Quatrième versement (25%)'
          }
        ];
        break;

      case 'monthly':
        const monthlyAmount = parseFloat((totalAmount / monthlyDuration).toFixed(2));
        schedules = Array.from({ length: monthlyDuration }, (_, i) => ({
          installment_number: i + 1,
          due_date: addMonths(baseDate, i).toISOString().split('T')[0],
          amount: i === monthlyDuration - 1
            ? parseFloat((totalAmount - (monthlyAmount * (monthlyDuration - 1))).toFixed(2))
            : monthlyAmount,
          notes: `Mensualité ${i + 1}/${monthlyDuration}`
        }));
        break;
    }

    onScheduleChange(schedules, 'installments', predefinedPlan);
  };

  const addDays = (date: Date, days: number): Date => {
    const result = new Date(date);
    result.setDate(result.getDate() + days);
    return result;
  };

  const addMonths = (date: Date, months: number): Date => {
    const result = new Date(date);
    result.setMonth(result.getMonth() + months);
    return result;
  };

  const addCustomSchedule = () => {
    const newSchedule: PaymentScheduleItem = {
      installment_number: customSchedules.length + 1,
      due_date: new Date().toISOString().split('T')[0],
      amount: 0,
      notes: ''
    };
    setCustomSchedules([...customSchedules, newSchedule]);
  };

  const removeCustomSchedule = (index: number) => {
    const updated = customSchedules.filter((_, i) => i !== index);
    const reindexed = updated.map((item, i) => ({
      ...item,
      installment_number: i + 1
    }));
    setCustomSchedules(reindexed);
  };

  const updateCustomSchedule = (index: number, field: keyof PaymentScheduleItem, value: any) => {
    const updated = [...customSchedules];
    updated[index] = { ...updated[index], [field]: value };
    setCustomSchedules(updated);
  };

  const calculateTotalScheduled = () => {
    if (planType === 'custom') {
      return customSchedules.reduce((sum, schedule) => sum + (schedule.amount || 0), 0);
    }
    return totalAmount;
  };

  const scheduledTotal = calculateTotalScheduled();
  const difference = totalAmount - scheduledTotal;

  return (
    <div className="bg-gray-50 p-4 rounded-lg">
      <h3 className="text-lg font-semibold mb-4 flex items-center gap-2">
        <Clock className="w-5 h-5 text-blue-600" />
        Mode de paiement
      </h3>

      <div className="space-y-4">
        <div className="flex gap-4">
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              value="full"
              checked={paymentType === 'full'}
              onChange={(e) => setPaymentType(e.target.value as 'full')}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm font-medium">Paiement en une fois</span>
          </label>
          <label className="flex items-center gap-2 cursor-pointer">
            <input
              type="radio"
              value="installments"
              checked={paymentType === 'installments'}
              onChange={(e) => setPaymentType(e.target.value as 'installments')}
              className="w-4 h-4 text-blue-600"
            />
            <span className="text-sm font-medium">Paiement échelonné</span>
          </label>
        </div>

        {paymentType === 'installments' && (
          <div className="border-t pt-4 space-y-4">
            <div className="flex gap-4">
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="predefined"
                  checked={planType === 'predefined'}
                  onChange={(e) => setPlanType(e.target.value as 'predefined')}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm font-medium">Plans prédéfinis</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer">
                <input
                  type="radio"
                  value="custom"
                  checked={planType === 'custom'}
                  onChange={(e) => setPlanType(e.target.value as 'custom')}
                  className="w-4 h-4 text-blue-600"
                />
                <span className="text-sm font-medium">Plan personnalisé</span>
              </label>
            </div>

            {planType === 'predefined' && (
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-2">
                  Choisir un plan
                </label>
                <select
                  value={predefinedPlan}
                  onChange={(e) => setPredefinedPlan(e.target.value as any)}
                  className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                >
                  <option value="2_equal">2 versements égaux (50% - 50%)</option>
                  <option value="3_equal">3 versements égaux (33% - 33% - 34%)</option>
                  <option value="4_equal">4 versements égaux (25% x 4)</option>
                  <option value="monthly">Paiement mensuel</option>
                </select>

                {predefinedPlan === 'monthly' && (
                  <div className="mt-2">
                    <label className="block text-sm font-medium text-gray-700 mb-1">
                      Durée (mois)
                    </label>
                    <input
                      type="number"
                      min="2"
                      max="24"
                      value={monthlyDuration}
                      onChange={(e) => setMonthlyDuration(parseInt(e.target.value) || 6)}
                      className="w-full p-2 border rounded-lg focus:ring-2 focus:ring-blue-500"
                    />
                  </div>
                )}
              </div>
            )}

            {planType === 'custom' && (
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <label className="text-sm font-medium text-gray-700">
                    Échéancier personnalisé
                  </label>
                  <button
                    type="button"
                    onClick={addCustomSchedule}
                    className="flex items-center gap-1 px-3 py-1.5 bg-blue-600 text-white text-sm rounded-lg hover:bg-blue-700"
                  >
                    <Plus className="w-4 h-4" />
                    Ajouter une tranche
                  </button>
                </div>

                {customSchedules.map((schedule, index) => (
                  <div key={index} className="flex gap-2 items-start bg-white p-3 rounded-lg border">
                    <div className="flex-1 grid grid-cols-3 gap-2">
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Tranche #{schedule.installment_number}</label>
                        <div className="text-sm font-medium">Échéance</div>
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Date d'échéance</label>
                        <input
                          type="date"
                          value={schedule.due_date}
                          onChange={(e) => updateCustomSchedule(index, 'due_date', e.target.value)}
                          className="w-full p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                      <div>
                        <label className="block text-xs text-gray-600 mb-1">Montant ({currency})</label>
                        <input
                          type="number"
                          step="0.01"
                          value={schedule.amount || ''}
                          onChange={(e) => updateCustomSchedule(index, 'amount', parseFloat(e.target.value) || 0)}
                          onFocus={handleFocus}
                          className="w-full p-2 border rounded text-sm focus:ring-2 focus:ring-blue-500"
                        />
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => removeCustomSchedule(index)}
                      className="p-2 text-red-600 hover:bg-red-50 rounded"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}

                {customSchedules.length === 0 && (
                  <div className="text-center py-8 text-gray-500 text-sm">
                    Aucune tranche définie. Cliquez sur "Ajouter une tranche" pour commencer.
                  </div>
                )}

                {difference !== 0 && customSchedules.length > 0 && (
                  <div className={`flex items-center gap-2 p-3 rounded-lg ${difference > 0 ? 'bg-orange-50 text-orange-700' : 'bg-red-50 text-red-700'}`}>
                    <AlertCircle className="w-5 h-5" />
                    <div className="flex-1">
                      <p className="text-sm font-medium">
                        {difference > 0 ? 'Montant manquant' : 'Montant en trop'}: {formatCurrency(Math.abs(difference), currency)}
                      </p>
                      <p className="text-xs mt-1">
                        Total facture: {formatCurrency(totalAmount, currency)} | Total échéancier: {formatCurrency(scheduledTotal, currency)}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
