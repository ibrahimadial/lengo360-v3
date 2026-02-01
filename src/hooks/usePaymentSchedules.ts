import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';

export interface PaymentSchedule {
  id: string;
  invoice_id: string;
  installment_number: number;
  due_date: string;
  amount: number;
  status: 'pending' | 'paid' | 'overdue' | 'cancelled';
  payment_id?: string;
  notes?: string;
}

export function usePaymentSchedules(invoiceId: string | null) {
  const [schedules, setSchedules] = useState<PaymentSchedule[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (invoiceId) {
      fetchSchedules();
    } else {
      setSchedules([]);
    }
  }, [invoiceId]);

  const fetchSchedules = async () => {
    if (!invoiceId) return;

    try {
      setLoading(true);
      setError(null);

      const { data, error: fetchError } = await supabase
        .from('payment_schedules')
        .select('*')
        .eq('invoice_id', invoiceId)
        .order('installment_number');

      if (fetchError) throw fetchError;
      setSchedules(data || []);
    } catch (err: any) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const updateScheduleStatus = async (scheduleId: string, status: PaymentSchedule['status']) => {
    try {
      const { error: updateError } = await supabase
        .from('payment_schedules')
        .update({ status })
        .eq('id', scheduleId);

      if (updateError) throw updateError;
      await fetchSchedules();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const markScheduleAsPaid = async (scheduleId: string, paymentId: string) => {
    try {
      const { error: updateError } = await supabase
        .from('payment_schedules')
        .update({ status: 'paid', payment_id: paymentId })
        .eq('id', scheduleId);

      if (updateError) throw updateError;
      await fetchSchedules();
    } catch (err: any) {
      setError(err.message);
      throw err;
    }
  };

  const getScheduleStats = () => {
    const total = schedules.reduce((sum, s) => sum + s.amount, 0);
    const paid = schedules.filter(s => s.status === 'paid').reduce((sum, s) => sum + s.amount, 0);
    const pending = schedules.filter(s => s.status === 'pending').reduce((sum, s) => sum + s.amount, 0);
    const overdue = schedules.filter(s => s.status === 'overdue').reduce((sum, s) => sum + s.amount, 0);

    return {
      total,
      paid,
      pending,
      overdue,
      paidCount: schedules.filter(s => s.status === 'paid').length,
      totalCount: schedules.length
    };
  };

  return {
    schedules,
    loading,
    error,
    updateScheduleStatus,
    markScheduleAsPaid,
    getScheduleStats,
    refetch: fetchSchedules
  };
}
