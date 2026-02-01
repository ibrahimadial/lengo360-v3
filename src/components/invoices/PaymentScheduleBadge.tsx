import { Calendar, CheckCircle, Clock } from 'lucide-react';
import { usePaymentSchedules } from '../../hooks/usePaymentSchedules';

interface PaymentScheduleBadgeProps {
  invoiceId: string;
}

export default function PaymentScheduleBadge({ invoiceId }: PaymentScheduleBadgeProps) {
  const { schedules, getScheduleStats } = usePaymentSchedules(invoiceId);

  if (schedules.length === 0) {
    return null;
  }

  const stats = getScheduleStats();

  return (
    <div className="flex items-center gap-2 text-xs">
      <div className="flex items-center gap-1 bg-blue-50 text-blue-700 px-2 py-1 rounded-full">
        <Calendar className="w-3 h-3" />
        <span className="font-medium">{stats.totalCount} tranches</span>
      </div>
      {stats.paidCount > 0 && (
        <div className="flex items-center gap-1 bg-green-50 text-green-700 px-2 py-1 rounded-full">
          <CheckCircle className="w-3 h-3" />
          <span>{stats.paidCount} payées</span>
        </div>
      )}
      {stats.totalCount - stats.paidCount > 0 && (
        <div className="flex items-center gap-1 bg-orange-50 text-orange-700 px-2 py-1 rounded-full">
          <Clock className="w-3 h-3" />
          <span>{stats.totalCount - stats.paidCount} restantes</span>
        </div>
      )}
    </div>
  );
}
