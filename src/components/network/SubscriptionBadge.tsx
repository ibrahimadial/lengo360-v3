import { Check, X } from 'lucide-react';

interface SubscriptionBadgeProps {
  active: boolean;
  plan?: string;
  className?: string;
}

export default function SubscriptionBadge({ active, plan = 'Basic', className = '' }: SubscriptionBadgeProps) {
  return (
    <div className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-full text-sm font-medium ${className} ${
      active
        ? 'bg-green-100 text-green-700 border border-green-200'
        : 'bg-gray-100 text-gray-600 border border-gray-200'
    }`}>
      {active ? (
        <>
          <Check size={14} className="flex-shrink-0" />
          <span>Abonné {plan}</span>
        </>
      ) : (
        <>
          <X size={14} className="flex-shrink-0" />
          <span>Non abonné</span>
        </>
      )}
    </div>
  );
}
