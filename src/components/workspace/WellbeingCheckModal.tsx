import { useState } from 'react';
import { Heart, Send } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface WellbeingCheckModalProps {
  userId: string;
  companyId: string;
  userFullName: string;
  onComplete: () => void;
}

const MOOD_OPTIONS = [
  { value: 5, emoji: '😄', label: 'Excellent' },
  { value: 4, emoji: '🙂', label: 'Bien' },
  { value: 3, emoji: '😐', label: 'Neutre' },
  { value: 2, emoji: '😔', label: 'Fatigué' },
  { value: 1, emoji: '😞', label: 'Difficile' },
];

export default function WellbeingCheckModal({ userId, companyId, userFullName, onComplete }: WellbeingCheckModalProps) {
  const [selectedMood, setSelectedMood] = useState<number | null>(null);
  const [comment, setComment] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  const handleSubmit = async () => {
    if (selectedMood === null) return;

    setIsSubmitting(true);
    try {
      const { error } = await supabase
        .from('work_health')
        .insert({
          employee_id: userId,
          company_id: companyId,
          date: new Date().toISOString().split('T')[0],
          mood: selectedMood,
          comment: comment.trim() || null,
        });

      if (error) throw error;
      onComplete();
    } catch (error) {
      alert('Erreur lors de l\'enregistrement. Veuillez réessayer.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black bg-opacity-60 backdrop-blur-sm flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-3xl shadow-2xl max-w-2xl w-full max-h-[90vh] overflow-y-auto">
        <div className="p-8 rounded-t-3xl" style={{ backgroundColor: '#2362B0' }}>
          <div className="flex items-center gap-3 mb-3">
            <div className="p-3 bg-white rounded-xl shadow-sm">
              <Heart size={28} className="text-blue-600" />
            </div>
            <div>
              <h2 className="text-2xl font-bold text-white">Indicateur de bien-être</h2>
              <p className="text-blue-50 text-sm">Prends soin de toi</p>
            </div>
          </div>
        </div>

        <div className="p-8">
          <div className="mb-8">
            <p className="text-gray-700 mb-4">
              Bonjour <span className="font-semibold text-blue-600">{userFullName}</span>, comment te sens-tu ce matin ?
            </p>
            <p className="text-sm text-gray-500">
              Ton ressenti nous aide à créer un environnement de travail équilibré.
            </p>
          </div>

          <div className="mb-8">
            <h3 className="text-sm font-medium text-gray-700 mb-6 text-center">
              Comment te sens-tu ce matin ?
            </h3>
            <div className="flex justify-center items-center gap-2">
              {MOOD_OPTIONS.map((option) => (
                <button
                  key={option.value}
                  onClick={() => setSelectedMood(option.value)}
                  className={`flex flex-col items-center justify-center p-3 rounded-xl transition-all ${
                    selectedMood === option.value
                      ? 'bg-blue-50 ring-2 ring-blue-500 shadow-lg scale-105'
                      : 'bg-gray-50 hover:bg-gray-100 hover:shadow-md'
                  }`}
                  title={option.label}
                >
                  <span className="text-3xl mb-2">{option.emoji}</span>
                  <span className="text-xs font-medium text-gray-700 text-center whitespace-nowrap">{option.label}</span>
                </button>
              ))}
            </div>
          </div>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-3">
              Commentaire optionnel
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              placeholder="Souhaites-tu partager quelque chose de particulier ? (facultatif)"
              className="w-full px-4 py-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none text-sm"
              rows={3}
            />
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-gray-200">
            <p className="text-xs text-gray-500 flex items-center gap-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Réponses confidentielles
            </p>
            <button
              onClick={handleSubmit}
              disabled={selectedMood === null || isSubmitting}
              className={`px-8 py-3 rounded-xl font-medium flex items-center gap-2 transition-all ${
                selectedMood === null
                  ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                  : 'bg-blue-600 text-white hover:bg-blue-700 hover:shadow-lg'
              }`}
            >
              {isSubmitting ? (
                <>
                  <div className="w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
                  Envoi...
                </>
              ) : (
                <>
                  <Send size={18} />
                  Valider
                </>
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
