import { useState, useEffect } from 'react';
import { StickyNote, Plus, Trash2, Edit2, Pin, Search, Tag } from 'lucide-react';
import { supabase } from '../../lib/supabase';
import { useAuth } from '../../contexts/AuthContext';

interface Note {
  id: string;
  title: string;
  content: string;
  category: string;
  tags: string[];
  is_pinned: boolean;
  color: string;
  created_at: string;
  updated_at: string;
}

const NOTE_COLORS = [
  { name: 'Jaune', value: 'yellow', class: 'bg-yellow-100 border-yellow-300' },
  { name: 'Bleu', value: 'blue', class: 'bg-blue-100 border-blue-300' },
  { name: 'Vert', value: 'green', class: 'bg-green-100 border-green-300' },
  { name: 'Rose', value: 'pink', class: 'bg-pink-100 border-pink-300' },
  { name: 'Violet', value: 'purple', class: 'bg-purple-100 border-purple-300' },
  { name: 'Orange', value: 'orange', class: 'bg-orange-100 border-orange-300' },
];

const CATEGORIES = [
  { value: 'marketing', label: 'Marketing' },
  { value: 'sales', label: 'Ventes' },
  { value: 'ideas', label: 'Idées' },
  { value: 'strategy', label: 'Stratégie' },
  { value: 'campaigns', label: 'Campagnes' },
  { value: 'general', label: 'Général' },
];

export default function NotePro() {
  const [notes, setNotes] = useState<Note[]>([]);
  const [filteredNotes, setFilteredNotes] = useState<Note[]>([]);
  const [showNoteForm, setShowNoteForm] = useState(false);
  const [editingNote, setEditingNote] = useState<Note | null>(null);
  const [loading, setLoading] = useState(true);
  const [companyId, setCompanyId] = useState<string>('');
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const { user } = useAuth();

  const [formData, setFormData] = useState({
    title: '',
    content: '',
    category: 'general',
    tags: '',
    color: 'yellow',
  });

  useEffect(() => {
    loadNotes();
  }, [user]);

  useEffect(() => {
    filterNotes();
  }, [notes, searchTerm, selectedCategory]);

  const loadNotes = async () => {
    if (!user) return;

    try {
      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;
      setCompanyId(profile.company_id);

      const { data, error } = await supabase
        .from('professional_notes')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('is_pinned', { ascending: false })
        .order('updated_at', { ascending: false });

      if (error) {
        return;
      }

      setNotes(data || []);
      setLoading(false);
    } catch (error) {
      setLoading(false);
    }
  };

  const filterNotes = () => {
    let filtered = [...notes];

    if (searchTerm) {
      filtered = filtered.filter(note =>
        note.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.content.toLowerCase().includes(searchTerm.toLowerCase()) ||
        note.tags.some(tag => tag.toLowerCase().includes(searchTerm.toLowerCase()))
      );
    }

    if (selectedCategory !== 'all') {
      filtered = filtered.filter(note => note.category === selectedCategory);
    }

    setFilteredNotes(filtered);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user) return;

    const { data: employee } = await supabase
      .from('employees')
      .select('id')
      .eq('user_id', user.id)
      .eq('company_id', companyId)
      .maybeSingle();

    const noteData = {
      company_id: companyId,
      title: formData.title,
      content: formData.content,
      category: formData.category,
      tags: formData.tags.split(',').map(t => t.trim()).filter(t => t),
      color: formData.color,
      created_by: employee?.id || null,
      updated_at: new Date().toISOString(),
    };

    if (editingNote) {
      const { error } = await supabase
        .from('professional_notes')
        .update(noteData)
        .eq('id', editingNote.id);

      if (error) {
        alert('Erreur lors de la mise à jour de la note');
        return;
      }
    } else {
      const { error } = await supabase
        .from('professional_notes')
        .insert([noteData]);

      if (error) {
        alert('Erreur lors de la création de la note');
        return;
      }
    }

    setFormData({
      title: '',
      content: '',
      category: 'general',
      tags: '',
      color: 'yellow',
    });
    setEditingNote(null);
    setShowNoteForm(false);
    loadNotes();
  };

  const handleTogglePin = async (note: Note) => {
    const { error } = await supabase
      .from('professional_notes')
      .update({ is_pinned: !note.is_pinned })
      .eq('id', note.id);

    if (error) {
      alert('Erreur lors de la mise à jour de la note');
      return;
    }

    loadNotes();
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Êtes-vous sûr de vouloir supprimer cette note ?')) return;

    const { error } = await supabase
      .from('professional_notes')
      .delete()
      .eq('id', id);

    if (error) {
      alert('Erreur lors de la suppression de la note');
      return;
    }

    loadNotes();
  };

  const getColorClass = (color: string) => {
    const colorObj = NOTE_COLORS.find(c => c.value === color);
    return colorObj?.class || 'bg-yellow-100 border-yellow-300';
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Chargement...</div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 bg-yellow-100 rounded-lg flex items-center justify-center">
            <StickyNote className="text-yellow-600" size={20} />
          </div>
          <div>
            <h2 className="text-xl font-bold text-gray-900">Note Pro</h2>
            <p className="text-sm text-gray-600">Notes professionnelles pour vos idées marketing</p>
          </div>
        </div>
        <button
          onClick={() => {
            setEditingNote(null);
            setFormData({
              title: '',
              content: '',
              category: 'general',
              tags: '',
              color: 'yellow',
            });
            setShowNoteForm(true);
          }}
          className="px-4 py-2 bg-yellow-500 text-white rounded-lg hover:bg-yellow-600 flex items-center gap-2"
        >
          <Plus size={16} />
          Nouvelle note
        </button>
      </div>

      <div className="bg-white rounded-lg border border-gray-200 p-4">
        <div className="flex flex-col md:flex-row gap-4">
          <div className="flex-1 relative">
            <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400" size={18} />
            <input
              type="text"
              placeholder="Rechercher dans les notes..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg"
            />
          </div>
          <select
            value={selectedCategory}
            onChange={(e) => setSelectedCategory(e.target.value)}
            className="px-4 py-2 border border-gray-300 rounded-lg"
          >
            <option value="all">Toutes les catégories</option>
            {CATEGORIES.map(cat => (
              <option key={cat.value} value={cat.value}>{cat.label}</option>
            ))}
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredNotes.length === 0 ? (
          <div className="col-span-full text-center py-12">
            <StickyNote className="mx-auto text-gray-300 mb-3" size={48} />
            <p className="text-gray-500">
              {searchTerm || selectedCategory !== 'all'
                ? 'Aucune note trouvée avec ces critères'
                : 'Aucune note. Créez votre première note professionnelle !'}
            </p>
          </div>
        ) : (
          filteredNotes.map((note) => (
            <div
              key={note.id}
              className={`${getColorClass(note.color)} border-2 rounded-lg p-4 shadow-sm hover:shadow-md transition-shadow relative`}
            >
              <div className="absolute top-2 right-2 flex items-center gap-1">
                <button
                  onClick={() => handleTogglePin(note)}
                  className={`p-1 rounded hover:bg-white/50 ${
                    note.is_pinned ? 'text-red-600' : 'text-gray-400'
                  }`}
                >
                  <Pin size={16} />
                </button>
                <button
                  onClick={() => {
                    setEditingNote(note);
                    setFormData({
                      title: note.title,
                      content: note.content,
                      category: note.category,
                      tags: note.tags.join(', '),
                      color: note.color,
                    });
                    setShowNoteForm(true);
                  }}
                  className="p-1 rounded hover:bg-white/50 text-gray-600"
                >
                  <Edit2 size={16} />
                </button>
                <button
                  onClick={() => handleDelete(note.id)}
                  className="p-1 rounded hover:bg-white/50 text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              </div>

              <h3 className="font-bold text-gray-900 mb-2 pr-20">{note.title}</h3>

              <p className="text-sm text-gray-700 mb-3 line-clamp-4 whitespace-pre-wrap">
                {note.content}
              </p>

              <div className="space-y-2">
                <div className="text-xs text-gray-600 bg-white/50 rounded px-2 py-1 inline-block">
                  {CATEGORIES.find(c => c.value === note.category)?.label || note.category}
                </div>

                {note.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1">
                    {note.tags.map((tag, idx) => (
                      <span
                        key={idx}
                        className="inline-flex items-center gap-1 text-xs bg-white/70 text-gray-700 px-2 py-1 rounded"
                      >
                        <Tag size={10} />
                        {tag}
                      </span>
                    ))}
                  </div>
                )}

                <div className="text-xs text-gray-500 mt-2">
                  {new Date(note.updated_at).toLocaleDateString('fr-FR', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric'
                  })}
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {showNoteForm && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-2xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6 border-b border-gray-200">
              <h3 className="text-lg font-semibold text-gray-900">
                {editingNote ? 'Modifier la note' : 'Nouvelle note'}
              </h3>
            </div>
            <form onSubmit={handleSubmit} className="p-6 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Titre *
                </label>
                <input
                  type="text"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Contenu *
                </label>
                <textarea
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  rows={8}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Catégorie *
                  </label>
                  <select
                    value={formData.category}
                    onChange={(e) => setFormData({ ...formData, category: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    {CATEGORIES.map(cat => (
                      <option key={cat.value} value={cat.value}>{cat.label}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">
                    Couleur *
                  </label>
                  <select
                    value={formData.color}
                    onChange={(e) => setFormData({ ...formData, color: e.target.value })}
                    className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  >
                    {NOTE_COLORS.map(color => (
                      <option key={color.value} value={color.value}>{color.name}</option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">
                  Tags (séparés par des virgules)
                </label>
                <input
                  type="text"
                  value={formData.tags}
                  onChange={(e) => setFormData({ ...formData, tags: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-lg"
                  placeholder="urgent, idée, campagne..."
                />
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  type="submit"
                  className="flex-1 bg-yellow-500 text-white py-2 rounded-lg hover:bg-yellow-600"
                >
                  {editingNote ? 'Mettre à jour' : 'Créer la note'}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setShowNoteForm(false);
                    setEditingNote(null);
                  }}
                  className="flex-1 bg-gray-100 text-gray-700 py-2 rounded-lg hover:bg-gray-200"
                >
                  Annuler
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
