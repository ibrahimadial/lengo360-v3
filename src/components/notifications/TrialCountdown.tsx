import { Clock, AlertCircle } from 'lucide-react';
import { useSubscription } from '../../hooks/useSubscription';

export default function TrialCountdown() {
  const { subscription, loading } = useSubscription();

  if (loading || subscription.status !== 'trial' || subscription.daysRemaining === null) {
    return null;
  }

  const daysLeft = subscription.daysRemaining;
  const isUrgent = daysLeft <= 2;
  const isWarning = daysLeft <= 3 && daysLeft > 2;

  return (
    <div
      className={`flex items-center gap-2 px-3 py-2 rounded-lg text-sm font-semibold transition-all ${
        isUrgent
          ? 'bg-red-100 text-red-700 animate-pulse'
          : isWarning
          ? 'bg-orange-100 text-orange-700'
          : 'bg-blue-100 text-blue-700'
      }`}
      title={`Votre essai gratuit expire dans ${daysLeft} jour${daysLeft > 1 ? 's' : ''}`}
    >
      {isUrgent ? (
        <AlertCircle size={18} className="animate-bounce" />
      ) : (
        <Clock size={18} />
      )}
      <span className="hidden sm:inline">
        {daysLeft === 0 ? (
          'Expire aujourd\'hui'
        ) : daysLeft === 1 ? (
          'Expire demain'
        ) : (
          `${daysLeft} jours restants`
        )}
      </span>
      <span className="sm:hidden font-bold">
        {daysLeft}j
      </span>
    </div>
  );
}
