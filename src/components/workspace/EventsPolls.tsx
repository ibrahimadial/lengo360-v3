import { useState } from 'react';
import { Calendar, BarChart3 } from 'lucide-react';
import EventsCalendar from './EventsCalendar';
import PollsManager from './PollsManager';

interface EventsPollsProps {
  team: any;
}

export default function EventsPolls({ team }: EventsPollsProps) {
  const [activeTab, setActiveTab] = useState<'events' | 'polls'>('events');

  return (
    <div className="h-full flex flex-col">
      <div className="bg-white border-b border-gray-200 px-6 py-4">
        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('events')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              activeTab === 'events'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <Calendar size={18} />
            Événements
          </button>

          <button
            onClick={() => setActiveTab('polls')}
            className={`flex items-center gap-2 px-4 py-2 rounded-lg ${
              activeTab === 'polls'
                ? 'bg-blue-600 text-white'
                : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
            }`}
          >
            <BarChart3 size={18} />
            Sondages
          </button>
        </div>
      </div>

      <div className="flex-1 overflow-hidden">
        {activeTab === 'events' && <EventsCalendar team={team} />}
        {activeTab === 'polls' && <PollsManager team={team} />}
      </div>
    </div>
  );
}
