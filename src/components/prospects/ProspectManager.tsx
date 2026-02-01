import { useState } from 'react';
import { Plus } from 'lucide-react';
import ProspectList from './ProspectList';
import ProspectForm from './ProspectForm';

export default function ProspectManager() {
  const [showForm, setShowForm] = useState(false);
  const [editingProspect, setEditingProspect] = useState<any>(null);
  const [refreshTrigger, setRefreshTrigger] = useState(0);

  const handleAddProspect = () => {
    setEditingProspect(null);
    setShowForm(true);
  };

  const handleEditProspect = (prospect: any) => {
    setEditingProspect(prospect);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setEditingProspect(null);
  };

  const handleSaveSuccess = () => {
    setShowForm(false);
    setEditingProspect(null);
    setRefreshTrigger(prev => prev + 1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-black text-dark mb-2">Gestion des Prospects</h1>
          <p className="text-gray-600">Gérez vos prospects et opportunités commerciales</p>
        </div>
        <button
          onClick={handleAddProspect}
          className="flex items-center gap-2 px-6 py-3 bg-primary text-white rounded-lg hover:bg-primary/90 transition-colors font-semibold shadow-lg hover:shadow-xl"
        >
          <Plus size={20} />
          Nouveau Prospect
        </button>
      </div>

      {showForm ? (
        <ProspectForm
          prospect={editingProspect}
          onClose={handleCloseForm}
          onSave={handleSaveSuccess}
        />
      ) : (
        <ProspectList
          onEdit={handleEditProspect}
          refreshTrigger={refreshTrigger}
        />
      )}
    </div>
  );
}
