import { useState } from 'react';
import ClientList from './ClientList';
import ClientForm from './ClientForm';

interface Client {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  company_name: string | null;
  address: string | null;
  city: string | null;
  postal_code: string | null;
  country: string | null;
  tax_id: string | null;
  website: string | null;
  notes: string | null;
  contact_person: string | null;
  type: 'individual' | 'company';
  status: 'prospect' | 'client' | 'inactive';
  created_at: string;
  client_code: string | null;
  supplier_code: string | null;
  sales_rep: string | null;
  third_party_nature: string;
  account_status: string;
}

export default function ClientManager() {
  const [showForm, setShowForm] = useState(false);
  const [selectedClient, setSelectedClient] = useState<Client | undefined>(undefined);
  const [refreshKey, setRefreshKey] = useState(0);

  const handleAddClient = () => {
    setSelectedClient(undefined);
    setShowForm(true);
  };

  const handleEditClient = (client: Client) => {
    setSelectedClient(client);
    setShowForm(true);
  };

  const handleCloseForm = () => {
    setShowForm(false);
    setSelectedClient(undefined);
  };

  const handleSave = () => {
    setRefreshKey(prev => prev + 1);
  };

  return (
    <>
      <ClientList
        key={refreshKey}
        onAddClient={handleAddClient}
        onEditClient={handleEditClient}
      />
      {showForm && (
        <ClientForm
          client={selectedClient}
          onClose={handleCloseForm}
          onSave={handleSave}
        />
      )}
    </>
  );
}
