import { useState, useEffect } from 'react';
import { Calendar, CheckCircle, Clock, XCircle, AlertCircle, DollarSign } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { formatCurrency } from '../../utils/formatCurrency';

interface PaymentSchedule {
  id: string;
  installment_number: number;
  due_date: string;
  amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  notes?: string;
  payment_id?: string;
}

interface PaymentScheduleViewProps {
  invoiceId: string;
  currency: string;
}

export default function PaymentScheduleView({ invoiceId, currency }: PaymentScheduleViewProps) {
  const [schedules, setSchedules] = useState<PaymentSchedule[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSchedules();
  }, [invoiceId]);

  const fetchSchedules = async () => {
    try {
      setLoading(true);
      const { data, error } = await supabase
        .from('payment_schedules')
        .select('*')
        .eq('invoice_id', invoiceId)
        .order('installment_number');

      if (error) throw error;
      setSchedules(data || []);
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const getStatusIcon = (status: string) => {
    switch (status) {
      case 'paid':
        return <CheckCircle className="w-5 h-5 text-green-600" />;
      case 'pending':
        return <Clock className="w-5 h-5 text-yellow-600" />;
      case 'overdue':
        return <AlertCircle className="w-5 h-5 text-red-600" />;
      case 'cancelled':
        return <XCircle className="w-5 h-5 text-gray-600" />;
      default:
        return <Clock className="w-5 h-5 text-gray-600" />;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Payé';
      case 'pending':
        return 'En attente';
      case 'overdue':
        return 'En retard';
      case 'cancelled':
        return 'Annulé';
      default:
        return status;
    }
  };

  const getStatusBgColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-50 border-green-200';
      case 'pending':
        return 'bg-yellow-50 border-yellow-200';
      case 'overdue':
        return 'bg-red-50 border-red-200';
      case 'cancelled':
        return 'bg-gray-50 border-gray-200';
      default:
        return 'bg-gray-50 border-gray-200';
    }
  };

  const formatDate = (dateString: string) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('fr-FR', {
      day: '2-digit',
      month: 'short',
      year: 'numeric'
    });
  };

  const totalAmount = schedules.reduce((sum, s) => sum + s.amount, 0);
  const paidAmount = schedules
    .filter(s => s.status === 'paid')
    .reduce((sum, s) => sum + s.amount, 0);
  const remainingAmount = totalAmount - paidAmount;

  if (loading) {
    return (
      <div className="flex items-center justify-center py-8">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
      </div>
    );
  }

  if (schedules.length === 0) {
    return null;
  }

  return (
    <div className="bg-white rounded-lg border p-4">
      <div className="flex items-center justify-between mb-4">
        <h3 className="text-lg font-semibold flex items-center gap-2">
          <Calendar className="w-5 h-5 text-blue-600" />
          Échéancier de paiement
        </h3>
        <div className="text-right">
          <div className="text-sm text-gray-600">Progression</div>
          <div className="text-lg font-semibold text-blue-600">
            {schedules.filter(s => s.status === 'paid').length} / {schedules.length} tranches
          </div>
        </div>
      </div>

      <div className="space-y-3 mb-4">
        {schedules.map((schedule) => (
          <div
            key={schedule.id}
            className={`flex items-center justify-between p-3 rounded-lg border ${getStatusBgColor(schedule.status)}`}
          >
            <div className="flex items-center gap-3">
              {getStatusIcon(schedule.status)}
              <div>
                <div className="font-medium">
                  Tranche #{schedule.installment_number}
                  <span className="ml-2 text-sm text-gray-600">
                    - {getStatusLabel(schedule.status)}
                  </span>
                </div>
                <div className="text-sm text-gray-600 flex items-center gap-2 mt-1">
                  <Calendar className="w-4 h-4" />
                  Échéance: {formatDate(schedule.due_date)}
                </div>
                {schedule.notes && (
                  <div className="text-xs text-gray-500 mt-1">{schedule.notes}</div>
                )}
              </div>
            </div>
            <div className="text-right">
              <div className="text-lg font-semibold">
                {formatCurrency(schedule.amount, currency)}
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="border-t pt-4 grid grid-cols-3 gap-4">
        <div className="bg-blue-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600 mb-1">Total facture</div>
          <div className="text-lg font-semibold text-blue-600">
            {formatCurrency(totalAmount, currency)}
          </div>
        </div>
        <div className="bg-green-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600 mb-1">Déjà payé</div>
          <div className="text-lg font-semibold text-green-600">
            {formatCurrency(paidAmount, currency)}
          </div>
        </div>
        <div className="bg-orange-50 p-3 rounded-lg">
          <div className="text-sm text-gray-600 mb-1">Reste à payer</div>
          <div className="text-lg font-semibold text-orange-600">
            {formatCurrency(remainingAmount, currency)}
          </div>
        </div>
      </div>
    </div>
  );
}
