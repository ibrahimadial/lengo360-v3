import { useState, useEffect } from 'react';
import { ChevronLeft, ChevronRight, Calendar as CalendarIcon } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function CalendarView() {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [tasks, setTasks] = useState<any[]>([]);
  const [interactions, setInteractions] = useState<any[]>([]);
  const [selectedDate, setSelectedDate] = useState<Date | null>(null);

  useEffect(() => {
    fetchEvents();
  }, [currentDate]);

  const fetchEvents = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const startOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth(), 1);
      const endOfMonth = new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 0);

      const [tasksResult, interactionsResult] = await Promise.all([
        supabase
          .from('crm_tasks')
          .select('*, contact:crm_contacts!inner(first_name, last_name, organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .gte('due_date', startOfMonth.toISOString())
          .lte('due_date', endOfMonth.toISOString()),
        supabase
          .from('crm_interactions')
          .select('*, contact:crm_contacts!inner(first_name, last_name, organization)')
          .eq('company_id', profile.company_id)
          .neq('contact.organization', 'Lengo360 Platform')
          .eq('status', 'scheduled')
          .gte('scheduled_at', startOfMonth.toISOString())
          .lte('scheduled_at', endOfMonth.toISOString())
      ]);

      setTasks(tasksResult.data || []);
      setInteractions(interactionsResult.data || []);
    } catch (error) {
    }
  };

  const getDaysInMonth = () => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }
    for (let i = 1; i <= daysInMonth; i++) {
      days.push(new Date(year, month, i));
    }
    return days;
  };

  const getEventsForDate = (date: Date) => {
    const dateStr = date.toISOString().split('T')[0];
    const dateTasks = tasks.filter(t => t.due_date?.startsWith(dateStr));
    const dateInteractions = interactions.filter(i => i.scheduled_at?.startsWith(dateStr));
    return [...dateTasks, ...dateInteractions];
  };

  const previousMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() - 1, 1));
  };

  const nextMonth = () => {
    setCurrentDate(new Date(currentDate.getFullYear(), currentDate.getMonth() + 1, 1));
  };

  const days = getDaysInMonth();
  const monthNames = ['Janvier', 'Février', 'Mars', 'Avril', 'Mai', 'Juin', 'Juillet', 'Août', 'Septembre', 'Octobre', 'Novembre', 'Décembre'];
  const dayNames = ['Dim', 'Lun', 'Mar', 'Mer', 'Jeu', 'Ven', 'Sam'];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-gray-900">Calendrier CRM</h2>
        <p className="text-gray-600 mt-1">Planifiez et suivez vos activités</p>
      </div>

      <div className="bg-white rounded-xl border border-gray-200 p-6">
        <div className="flex items-center justify-between mb-6">
          <h3 className="text-xl font-bold text-gray-900">
            {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
          </h3>
          <div className="flex gap-2">
            <button
              onClick={previousMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronLeft size={20} />
            </button>
            <button
              onClick={nextMonth}
              className="p-2 hover:bg-gray-100 rounded-lg transition-colors"
            >
              <ChevronRight size={20} />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-7 gap-2">
          {dayNames.map(day => (
            <div key={day} className="text-center font-semibold text-gray-600 text-sm py-2">
              {day}
            </div>
          ))}

          {days.map((day, index) => {
            if (!day) {
              return <div key={`empty-${index}`} className="aspect-square" />;
            }

            const events = getEventsForDate(day);
            const isToday = day.toDateString() === new Date().toDateString();
            const isSelected = selectedDate && day.toDateString() === selectedDate.toDateString();

            return (
              <button
                key={index}
                onClick={() => setSelectedDate(day)}
                className={`aspect-square p-2 rounded-lg border transition-all ${
                  isToday
                    ? 'border-blue-600 bg-blue-600/10'
                    : isSelected
                    ? 'border-blue-600 bg-blue-600/5'
                    : 'border-gray-200 hover:border-gray-300 hover:bg-gray-50'
                }`}
              >
                <div className="text-sm font-medium text-gray-900 mb-1">
                  {day.getDate()}
                </div>
                {events.length > 0 && (
                  <div className="flex flex-col gap-1">
                    {events.slice(0, 2).map((event, idx) => (
                      <div
                        key={idx}
                        className={`text-xs px-1 py-0.5 rounded truncate ${
                          event.type ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                        }`}
                      >
                        {event.title || event.subject}
                      </div>
                    ))}
                    {events.length > 2 && (
                      <div className="text-xs text-gray-500">
                        +{events.length - 2}
                      </div>
                    )}
                  </div>
                )}
              </button>
            );
          })}
        </div>
      </div>

      {selectedDate && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <h3 className="text-lg font-bold text-gray-900 mb-4 flex items-center gap-2">
            <CalendarIcon size={20} className="text-blue-600" />
            Événements du {selectedDate.toLocaleDateString('fr-FR')}
          </h3>
          <div className="space-y-3">
            {getEventsForDate(selectedDate).map((event, idx) => (
              <div key={idx} className="p-4 bg-gray-50 rounded-lg">
                <h4 className="font-semibold text-gray-900 mb-1">
                  {event.title || event.subject}
                </h4>
                {event.contact && (
                  <p className="text-sm text-gray-600">
                    Contact: {event.contact.first_name} {event.contact.last_name}
                  </p>
                )}
                {event.description && (
                  <p className="text-sm text-gray-600 mt-2">{event.description}</p>
                )}
                <span className={`inline-block mt-2 px-2 py-1 text-xs rounded ${
                  event.type ? 'bg-blue-100 text-blue-700' : 'bg-orange-100 text-orange-700'
                }`}>
                  {event.type || 'Tâche'}
                </span>
              </div>
            ))}
            {getEventsForDate(selectedDate).length === 0 && (
              <p className="text-gray-500 text-center py-8">Aucun événement ce jour</p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
