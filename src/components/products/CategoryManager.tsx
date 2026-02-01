import { useState, useEffect } from 'react';
import { Plus, FolderOpen, Edit2, Trash2, X, Package, Briefcase } from 'lucide-react';
import { supabase } from '../../lib/supabase';

interface Category {
  id: string;
  name: string;
  description: string | null;
  created_at: string;
  count?: number;
}

type CategoryType = 'product' | 'service';

interface CategoryManagerProps {
  type?: CategoryType;
}

export default function CategoryManager({ type = 'product' }: CategoryManagerProps) {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [formData, setFormData] = useState({
    name: '',
    description: ''
  });

  useEffect(() => {
    fetchCategories();
  }, [type]);

  const getTableName = (type: CategoryType) => {
    return type === 'product' ? 'product_categories' : 'service_categories';
  };

  const getCategoryFieldName = (type: CategoryType) => {
    return type === 'product' ? 'category_id' : 'service_category_id';
  };

  const fetchCategories = async () => {
    try {
      setLoading(true);
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) return;

      const tableName = getTableName(type);
      const { data: categoriesData } = await supabase
        .from(tableName)
        .select('*')
        .eq('company_id', profile.company_id)
        .order('name');

      if (categoriesData) {
        const categoryField = getCategoryFieldName(type);
        const categoriesWithCount = await Promise.all(
          categoriesData.map(async (category) => {
            const { count } = await supabase
              .from('products')
              .select('*', { count: 'exact', head: true })
              .eq(categoryField, category.id);

            return {
              ...category,
              count: count || 0
            };
          })
        );

        setCategories(categoriesWithCount);
      }
    } catch (error) {
    } finally {
      setLoading(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) return;

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        alert('Vous devez avoir une entreprise associée à votre compte');
        return;
      }

      const tableName = getTableName(type);

      if (editingCategory) {
        const { error } = await supabase
          .from(tableName)
          .update({
            name: formData.name,
            description: formData.description || null
          })
          .eq('id', editingCategory.id);

        if (error) throw error;
        alert('Catégorie mise à jour avec succès');
      } else {
        const { error } = await supabase
          .from(tableName)
          .insert([
            {
              company_id: profile.company_id,
              name: formData.name,
              description: formData.description || null
            }
          ]);

        if (error) throw error;
        alert('Catégorie créée avec succès');
      }

      setFormData({ name: '', description: '' });
      setShowForm(false);
      setEditingCategory(null);
      await fetchCategories();
    } catch (error) {
      alert('Erreur lors de la sauvegarde de la catégorie');
    }
  };

  const handleEdit = (category: Category) => {
    setEditingCategory(category);
    setFormData({
      name: category.name,
      description: category.description || ''
    });
    setShowForm(true);
  };

  const handleDelete = async (category: Category) => {
    if (category.count && category.count > 0) {
      alert(`Impossible de supprimer cette catégorie car elle contient ${category.count} ${type === 'product' ? 'produit(s)' : 'service(s)'}`);
      return;
    }

    if (!confirm(`Êtes-vous sûr de vouloir supprimer la catégorie "${category.name}" ?`)) {
      return;
    }

    try {
      const tableName = getTableName(type);
      const { error } = await supabase
        .from(tableName)
        .delete()
        .eq('id', category.id);

      if (error) throw error;

      alert('Catégorie supprimée avec succès');
      await fetchCategories();
    } catch (error) {
      alert('Erreur lors de la suppression de la catégorie');
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingCategory(null);
    setFormData({ name: '', description: '' });
  };

  const tabLabel = type === 'product' ? 'Produits' : 'Services';
  const TabIcon = type === 'product' ? Package : Briefcase;

  return (
    <div className="space-y-6">
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">
            Catégories de {tabLabel}
          </h2>
          <p className="text-gray-600 mt-1">
            Gestion des catégories de {tabLabel.toLowerCase()}
          </p>
        </div>
        <button
          onClick={() => setShowForm(true)}
          className="bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors flex items-center gap-2"
        >
          <Plus size={20} />
          Nouvelle catégorie de {tabLabel.toLowerCase()}
        </button>
      </div>

      {showForm && (
        <div className="bg-white rounded-xl border border-gray-200 p-6">
          <div className="flex justify-between items-center mb-4">
            <h3 className="text-lg font-semibold text-gray-900">
              {editingCategory ? 'Modifier la catégorie' : 'Nouvelle catégorie'} de {tabLabel.toLowerCase()}
            </h3>
            <button
              onClick={handleCancel}
              className="text-gray-400 hover:text-gray-600 transition-colors"
            >
              <X size={20} />
            </button>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Nom de la catégorie *
              </label>
              <input
                type="text"
                value={formData.name}
                onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                placeholder={type === 'product' ? 'Ex: Électronique, Mobilier...' : 'Ex: Consulting, Formation...'}
                required
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-gray-700 mb-2">
                Description
              </label>
              <textarea
                value={formData.description}
                onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent"
                rows={3}
                placeholder="Description de la catégorie..."
              />
            </div>

            <div className="flex gap-3 justify-end">
              <button
                type="button"
                onClick={handleCancel}
                className="px-4 py-2 border border-gray-300 rounded-lg hover:bg-gray-50 transition-colors"
              >
                Annuler
              </button>
              <button
                type="submit"
                className="bg-blue-600 text-white px-6 py-2 rounded-lg hover:bg-blue-700 transition-colors"
              >
                {editingCategory ? 'Mettre à jour' : 'Créer'}
              </button>
            </div>
          </form>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 overflow-hidden">
        <div className="p-6 border-b bg-gray-50 flex items-center gap-2">
          <TabIcon className="text-blue-600" size={20} />
          <h3 className="font-semibold text-gray-900">Catégories de {tabLabel}</h3>
        </div>

        {loading ? (
          <div className="p-8 text-center">
            <div className="text-gray-500">Chargement...</div>
          </div>
        ) : categories.length === 0 ? (
          <div className="p-8 text-center text-gray-500">
            <FolderOpen className="mx-auto text-gray-400 mb-4" size={64} />
            <p className="mb-2">Aucune catégorie de {tabLabel.toLowerCase()} enregistrée</p>
            <p className="text-sm">
              Créez des catégories pour mieux organiser vos {tabLabel.toLowerCase()}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-6">
            {categories.map((category) => (
              <div
                key={category.id}
                className="border border-gray-200 rounded-lg p-4 hover:shadow-md transition-shadow"
              >
                <div className="flex items-start justify-between mb-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                      <FolderOpen className="text-blue-600" size={20} />
                    </div>
                    <div>
                      <h4 className="font-semibold text-gray-900">{category.name}</h4>
                      <p className="text-xs text-gray-500">
                        {category.count} {type === 'product' ? 'produit(s)' : 'service(s)'}
                      </p>
                    </div>
                  </div>
                </div>

                {category.description && (
                  <p className="text-sm text-gray-600 mb-3 line-clamp-2">
                    {category.description}
                  </p>
                )}

                <div className="flex gap-2 pt-3 border-t border-gray-200">
                  <button
                    onClick={() => handleEdit(category)}
                    className="flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm text-blue-600 bg-blue-50 rounded-lg hover:bg-blue-100 transition-colors"
                  >
                    <Edit2 size={14} />
                    Modifier
                  </button>
                  <button
                    onClick={() => handleDelete(category)}
                    disabled={category.count ? category.count > 0 : false}
                    className={`flex-1 flex items-center justify-center gap-1 px-3 py-1.5 text-sm rounded-lg transition-colors ${
                      category.count && category.count > 0
                        ? 'text-gray-400 bg-gray-100 cursor-not-allowed'
                        : 'text-red-600 bg-red-50 hover:bg-red-100'
                    }`}
                  >
                    <Trash2 size={14} />
                    Supprimer
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
