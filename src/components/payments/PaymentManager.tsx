import { useState } from 'react';
import { Plus } from 'lucide-react';
import PaymentList from './PaymentList';

export default function PaymentManager() {
  const [view, setView] = useState<'list'>('list');

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Règlements Client</h1>
          <p className="text-gray-600">
            Gérez et suivez tous les règlements de vos clients
          </p>
        </div>
      </div>

      <PaymentList />
    </div>
  );
}
