import { DollarSign, Users, ShoppingCart, TrendingUp, FileText } from 'lucide-react';
import { useState, useEffect } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import { formatCurrency } from '../utils/formatCurrency';
import { getMainUrl } from '../utils/navigation';
import WelcomeModal from '../components/WelcomeModal';

interface Customer {
  id: string;
  name: string;
  company_name: string | null;
  client_code: string | null;
  supplier_code: string | null;
  sales_rep: string | null;
  postal_code: string | null;
  type: string;
  phone: string | null;
  third_party_nature: string;
  status: string;
}

interface Invoice {
  id: string;
  invoice_number: string;
  customer_id: string;
  issue_date: string;
  due_date: string;
  total_amount: number;
  status: string;
  customers: {
    name: string;
    company_name: string | null;
    type: string;
  };
}

export default function Dashboard() {
  const { user } = useAuth();
  const [companyName, setCompanyName] = useState('');
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [invoices, setInvoices] = useState<Invoice[]>([]);
  const [companyId, setCompanyId] = useState<string | null>(null);
  const [showWelcome, setShowWelcome] = useState(false);

  useEffect(() => {
    const fetchData = async () => {
      if (!user) return;

      const { data: profileData, error: profileError } = await supabase
        .from('profiles')
        .select('first_name, last_name, company_id, has_seen_welcome, companies(name)')
        .eq('id', user.id)
        .single();

      if (profileError) {
        return;
      }

      if (profileData) {
        if (profileData.company_id && !profileData.companies) {
          await supabase.auth.signOut();
          window.location.href = '/login?error=company_deleted';
          return;
        }

        const fullName = `${profileData.first_name || ''} ${profileData.last_name || ''}`.trim();
        const name = profileData.companies?.name || fullName || 'Utilisateur';
        setCompanyName(name);
        setCompanyId(profileData.company_id);

        if (!profileData.has_seen_welcome) {
          setShowWelcome(true);
        }

        if (profileData.company_id) {
          const { data: customersData, error: customersError } = await supabase
            .from('customers')
            .select('id, name, company_name, client_code, supplier_code, sales_rep, postal_code, type, phone, third_party_nature, status')
            .eq('company_id', profileData.company_id)
            .order('created_at', { ascending: false })
            .limit(5);

          if (customersError) {
          } else {
            setCustomers(customersData || []);
          }

          const { data: invoicesData, error: invoicesError } = await supabase
            .from('invoices')
            .select(`
              id,
              invoice_number,
              customer_id,
              issue_date,
              due_date,
              total_amount,
              status,
              customers (
                name,
                company_name,
                type
              )
            `)
            .eq('company_id', profileData.company_id)
            .order('issue_date', { ascending: false })
            .limit(5);

          if (invoicesError) {
          } else {
            setInvoices(invoicesData || []);
          }
        } else {
        }
      }
    };

    fetchData();
  }, [user]);

  const getGreeting = () => {
    const hour = new Date().getHours();
    if (hour >= 5 && hour < 18) {
      return 'Bonjour';
    } else {
      return 'Bonsoir';
    }
  };

  const getStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'client':
        return 'bg-green-100 text-green-800';
      case 'prospect':
        return 'bg-blue-100 text-blue-800';
      case 'inactive':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getNatureLabel = (nature: string) => {
    switch (nature) {
      case 'client':
        return 'Client';
      case 'supplier':
        return 'Fournisseur';
      case 'both':
        return 'Client & Fournisseur';
      default:
        return nature;
    }
  };

  const getTypeLabel = (type: string) => {
    switch (type) {
      case 'individual':
        return 'Particulier';
      case 'company':
        return 'Entreprise';
      default:
        return type;
    }
  };

  const getStatusLabel = (status: string) => {
    switch (status) {
      case 'client':
        return 'Actif';
      case 'prospect':
        return 'Prospect';
      case 'inactive':
        return 'Inactif';
      default:
        return status;
    }
  };

  const getInvoiceStatusBadgeColor = (status: string) => {
    switch (status) {
      case 'paid':
        return 'bg-green-100 text-green-800';
      case 'draft':
        return 'bg-gray-100 text-gray-800';
      case 'sent':
        return 'bg-blue-100 text-blue-800';
      case 'pending':
        return 'bg-yellow-100 text-yellow-800';
      case 'overdue':
        return 'bg-red-100 text-red-800';
      case 'cancelled':
        return 'bg-gray-100 text-gray-800';
      default:
        return 'bg-gray-100 text-gray-800';
    }
  };

  const getInvoiceStatusLabel = (status: string) => {
    switch (status) {
      case 'paid':
        return 'Payée';
      case 'draft':
        return 'Brouillon';
      case 'sent':
        return 'Envoyée';
      case 'pending':
        return 'En attente';
      case 'overdue':
        return 'En retard';
      case 'cancelled':
        return 'Annulée';
      default:
        return status;
    }
  };

  const formatDate = (dateString: string) => {
    return new Date(dateString).toLocaleDateString('fr-FR');
  };

  const handleCloseWelcome = async () => {
    if (user) {
      await supabase
        .from('profiles')
        .update({ has_seen_welcome: true })
        .eq('id', user.id);
    }
    setShowWelcome(false);
  };

  const handleGoToGuides = async () => {
    if (user) {
      await supabase
        .from('profiles')
        .update({ has_seen_welcome: true })
        .eq('id', user.id);
    }
    setShowWelcome(false);
    window.location.href = '/dashboard-app?tab=resources';
  };

  return (
    <>
      {showWelcome && (
        <WelcomeModal
          onClose={handleCloseWelcome}
          onGoToGuides={handleGoToGuides}
        />
      )}
    <div className="min-h-screen bg-gray-50 p-4 sm:p-6 md:p-8">
      <div className="max-w-7xl mx-auto">
        <div className="mb-6 sm:mb-8">
          <h1 className="text-2xl sm:text-3xl font-bold text-dark mb-2">
            {getGreeting()} {companyName || 'Utilisateur'}
          </h1>
          <p className="text-sm sm:text-base text-gray-600">Bienvenue sur votre plateforme de gestion d'entreprise 360°</p>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200">
            <h2 className="text-lg sm:text-xl font-bold text-dark">Les 5 derniers tiers créés</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-max">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Nom du tiers</th>
                  <th className="hidden sm:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Code client</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Code fournisseur</th>
                  <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Commerciaux</th>
                  <th className="hidden xl:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Code postal</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Type du tiers</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Téléphone</th>
                  <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Nature de tiers</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">État</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {customers.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="px-4 sm:px-6 py-6 sm:py-8 text-center text-sm text-gray-500">
                      Aucun client trouvé. Ajoutez votre premier client pour commencer.
                    </td>
                  </tr>
                ) : (
                  customers.map((customer) => (
                    <tr key={customer.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-gray-900">
                        {customer.type === 'company' && customer.company_name ? customer.company_name : customer.name}
                      </td>
                      <td className="hidden sm:table-cell px-6 py-4 text-sm text-gray-700">{customer.client_code || '-'}</td>
                      <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700">{customer.supplier_code || '-'}</td>
                      <td className="hidden lg:table-cell px-6 py-4 text-sm text-gray-700">{customer.sales_rep || '-'}</td>
                      <td className="hidden xl:table-cell px-6 py-4 text-sm text-gray-700">{customer.postal_code || '-'}</td>
                      <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700">{getTypeLabel(customer.type)}</td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-gray-700">{customer.phone || '-'}</td>
                      <td className="hidden lg:table-cell px-6 py-4 text-sm text-gray-700">{getNatureLabel(customer.third_party_nature)}</td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getStatusBadgeColor(customer.status)}`}>
                          {getStatusLabel(customer.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden mt-6">
          <div className="px-4 sm:px-6 py-3 sm:py-4 border-b border-gray-200 flex items-center gap-2 sm:gap-3">
            <FileText className="w-4 h-4 sm:w-5 sm:h-5 text-blue-600" />
            <h2 className="text-lg sm:text-xl font-bold text-dark">Les 5 dernières factures</h2>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full min-w-max">
              <thead className="bg-gray-50 border-b border-gray-200">
                <tr>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">N° Facture</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Client</th>
                  <th className="hidden md:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date émission</th>
                  <th className="hidden lg:table-cell px-6 py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Date échéance</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-right text-xs font-semibold text-gray-700 uppercase tracking-wider">Montant TTC</th>
                  <th className="px-3 sm:px-6 py-2 sm:py-3 text-left text-xs font-semibold text-gray-700 uppercase tracking-wider">Statut</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {invoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-4 sm:px-6 py-6 sm:py-8 text-center text-sm text-gray-500">
                      Aucune facture trouvée. Créez votre première facture pour commencer.
                    </td>
                  </tr>
                ) : (
                  invoices.map((invoice) => (
                    <tr key={invoice.id} className="hover:bg-gray-50 transition-colors">
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm font-medium text-blue-600">
                        {invoice.invoice_number}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-gray-900">
                        {invoice.customers.type === 'company' && invoice.customers.company_name
                          ? invoice.customers.company_name
                          : invoice.customers.name}
                      </td>
                      <td className="hidden md:table-cell px-6 py-4 text-sm text-gray-700">
                        {formatDate(invoice.issue_date)}
                      </td>
                      <td className="hidden lg:table-cell px-6 py-4 text-sm text-gray-700">
                        {formatDate(invoice.due_date)}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4 text-xs sm:text-sm text-right font-semibold text-gray-900">
                        {formatCurrency(invoice.total_amount)}
                      </td>
                      <td className="px-3 sm:px-6 py-3 sm:py-4">
                        <span className={`inline-flex px-2 py-1 text-xs font-semibold rounded-full ${getInvoiceStatusBadgeColor(invoice.status)}`}>
                          {getInvoiceStatusLabel(invoice.status)}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-6 text-center"><a href={getMainUrl('/')} className="text-primary hover:underline">← Essayer Lengo 360 gratuitement</a></div>
      </div>
    </div>
    </>
  );
}
