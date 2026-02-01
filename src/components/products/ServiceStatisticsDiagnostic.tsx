import { useState, useEffect } from 'react';
import { AlertCircle, CheckCircle, XCircle, Search } from 'lucide-react';
import { supabase } from '../../lib/supabase';

export default function ServiceStatisticsDiagnostic() {
  const [loading, setLoading] = useState(true);
  const [results, setResults] = useState<any>(null);

  useEffect(() => {
    runDiagnostic();
  }, []);

  const runDiagnostic = async () => {
    try {
      const { data: { user } } = await supabase.auth.getUser();
      if (!user) {
        setResults({ error: 'Utilisateur non connecté' });
        setLoading(false);
        return;
      }

      const { data: profile } = await supabase
        .from('profiles')
        .select('company_id')
        .eq('id', user.id)
        .maybeSingle();

      if (!profile?.company_id) {
        setResults({ error: 'Aucune entreprise trouvée' });
        setLoading(false);
        return;
      }

      const { data: services } = await supabase
        .from('products')
        .select('*')
        .eq('company_id', profile.company_id)
        .eq('type', 'service');

      const { data: invoices } = await supabase
        .from('invoices')
        .select(`
          *,
          invoice_items(
            *,
            products(id, name, type, code)
          )
        `)
        .eq('company_id', profile.company_id);

      const { data: quotes } = await supabase
        .from('quotes')
        .select(`
          *,
          quote_items(
            *,
            products(id, name, type, code)
          )
        `)
        .eq('company_id', profile.company_id);

      const diagnosticResults = {
        companyId: profile.company_id,
        servicesCount: services?.length || 0,
        services: services || [],
        invoicesCount: invoices?.length || 0,
        invoices: invoices || [],
        quotesCount: quotes?.length || 0,
        quotes: quotes || [],
        invoicesByStatus: {} as Record<string, number>,
        quotesByStatus: {} as Record<string, number>,
        invoiceItemsCount: 0,
        quoteItemsCount: 0,
      };

      invoices?.forEach(inv => {
        diagnosticResults.invoicesByStatus[inv.status] =
          (diagnosticResults.invoicesByStatus[inv.status] || 0) + 1;
        diagnosticResults.invoiceItemsCount += inv.invoice_items?.length || 0;
      });

      quotes?.forEach(quote => {
        diagnosticResults.quotesByStatus[quote.status] =
          (diagnosticResults.quotesByStatus[quote.status] || 0) + 1;
        diagnosticResults.quoteItemsCount += quote.quote_items?.length || 0;
      });

      setResults(diagnosticResults);
    } catch (error) {
            setResults({ error: String(error) });
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-500">Diagnostic en cours...</div>
      </div>
    );
  }

  if (results?.error) {
    return (
      <div className="bg-red-50 border border-red-200 rounded-lg p-6">
        <div className="flex items-center gap-2 text-red-800 mb-2">
          <XCircle size={20} />
          <span className="font-semibold">Erreur</span>
        </div>
        <p className="text-red-700">{results.error}</p>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-lg border border-gray-200 p-6">
        <div className="flex items-center gap-2 mb-4">
          <Search className="text-blue-600" size={24} />
          <h2 className="text-xl font-bold text-gray-900">Diagnostic des Statistiques</h2>
        </div>
        <p className="text-gray-600 mb-4">
          Company ID: <span className="font-mono text-sm">{results.companyId}</span>
        </p>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className={`border rounded-lg p-4 ${
            results.servicesCount > 0 ? 'border-green-200 bg-green-50' : 'border-gray-200'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {results.servicesCount > 0 ? (
                <CheckCircle className="text-green-600" size={20} />
              ) : (
                <AlertCircle className="text-gray-400" size={20} />
              )}
              <span className="font-semibold">Services</span>
            </div>
            <p className="text-2xl font-bold">{results.servicesCount}</p>
            <p className="text-sm text-gray-600 mt-1">services enregistrés</p>
          </div>

          <div className={`border rounded-lg p-4 ${
            results.invoicesCount > 0 ? 'border-blue-200 bg-blue-50' : 'border-gray-200'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {results.invoicesCount > 0 ? (
                <CheckCircle className="text-blue-600" size={20} />
              ) : (
                <AlertCircle className="text-gray-400" size={20} />
              )}
              <span className="font-semibold">Factures</span>
            </div>
            <p className="text-2xl font-bold">{results.invoicesCount}</p>
            <p className="text-sm text-gray-600 mt-1">factures créées</p>
          </div>

          <div className={`border rounded-lg p-4 ${
            results.quotesCount > 0 ? 'border-purple-200 bg-purple-50' : 'border-gray-200'
          }`}>
            <div className="flex items-center gap-2 mb-2">
              {results.quotesCount > 0 ? (
                <CheckCircle className="text-purple-600" size={20} />
              ) : (
                <AlertCircle className="text-gray-400" size={20} />
              )}
              <span className="font-semibold">Devis</span>
            </div>
            <p className="text-2xl font-bold">{results.quotesCount}</p>
            <p className="text-sm text-gray-600 mt-1">devis créés</p>
          </div>
        </div>
      </div>

      {results.servicesCount > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Liste des Services</h3>
          <div className="space-y-2">
            {results.services.map((service: any) => (
              <div key={service.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                <div>
                  <p className="font-medium text-gray-900">{service.name}</p>
                  <p className="text-sm text-gray-600">
                    Code: {service.code || 'N/A'} |
                    Prix: {service.unit_price} |
                    Statut: {service.is_active ? 'Actif' : 'Inactif'}
                  </p>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {results.invoicesCount > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Factures par Statut</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(results.invoicesByStatus).map(([status, count]) => (
              <div key={status} className="border rounded-lg p-3">
                <p className="text-sm text-gray-600 uppercase">{status}</p>
                <p className="text-xl font-bold">{count as number}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-yellow-50 border border-yellow-200 rounded-lg">
            <p className="text-sm text-yellow-800">
              <strong>Important:</strong> Seules les factures avec statut
              <code className="mx-1 px-1 bg-yellow-100 rounded">sent</code>,
              <code className="mx-1 px-1 bg-yellow-100 rounded">partially_paid</code>,
              <code className="mx-1 px-1 bg-yellow-100 rounded">overdue</code>,
              <code className="mx-1 px-1 bg-yellow-100 rounded">paid</code>, ou
              <code className="mx-1 px-1 bg-yellow-100 rounded">validated</code>
              sont comptées dans les statistiques.
            </p>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-600">
              Total de lignes de factures (invoice_items): <strong>{results.invoiceItemsCount}</strong>
            </p>
          </div>

          <div className="mt-6">
            <h4 className="font-semibold text-gray-900 mb-3">Détails des lignes de factures</h4>
            <div className="space-y-3">
              {results.invoices.map((invoice: any) => (
                <div key={invoice.id} className="border rounded-lg p-4 bg-gray-50">
                  <div className="flex justify-between items-start mb-3">
                    <div>
                      <p className="font-medium text-gray-900">
                        Facture #{invoice.invoice_number || invoice.id.slice(0, 8)}
                      </p>
                      <p className="text-sm text-gray-600">
                        Statut: <span className={`font-semibold ${
                          invoice.status === 'draft' || invoice.status === 'cancelled'
                            ? 'text-red-600'
                            : 'text-green-600'
                        }`}>{invoice.status}</span>
                      </p>
                    </div>
                    <span className={`px-2 py-1 rounded text-xs font-medium ${
                      invoice.status === 'draft' || invoice.status === 'cancelled'
                        ? 'bg-red-100 text-red-800'
                        : 'bg-green-100 text-green-800'
                    }`}>
                      {invoice.status === 'draft' || invoice.status === 'cancelled'
                        ? 'Non comptée'
                        : 'Comptée'}
                    </span>
                  </div>
                  {invoice.invoice_items && invoice.invoice_items.length > 0 ? (
                    <div className="space-y-2">
                      {invoice.invoice_items.map((item: any, idx: number) => (
                        <div key={idx} className="bg-white p-3 rounded border border-gray-200">
                          <div className="flex justify-between items-start">
                            <div className="flex-1">
                              <p className="text-sm font-medium text-gray-900">
                                {item.products ? (
                                  <>
                                    {item.products.name}
                                    <span className={`ml-2 px-2 py-0.5 rounded text-xs ${
                                      item.products.type === 'service'
                                        ? 'bg-blue-100 text-blue-800'
                                        : 'bg-green-100 text-green-800'
                                    }`}>
                                      {item.products.type === 'service' ? 'Service' : 'Produit'}
                                    </span>
                                  </>
                                ) : (
                                  <span className="text-orange-600">
                                    Produit non trouvé (ID: {item.product_id || 'N/A'})
                                  </span>
                                )}
                              </p>
                              <p className="text-xs text-gray-600 mt-1">
                                Quantité: {item.quantity} × {item.unit_price} = {item.quantity * item.unit_price}
                              </p>
                            </div>
                            {!item.products && (
                              <span className="px-2 py-1 bg-red-100 text-red-800 rounded text-xs">
                                Lien cassé
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-sm text-gray-500 italic">Aucune ligne dans cette facture</p>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {results.quotesCount > 0 && (
        <div className="bg-white rounded-lg border border-gray-200 p-6">
          <h3 className="font-semibold text-gray-900 mb-4">Devis par Statut</h3>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
            {Object.entries(results.quotesByStatus).map(([status, count]) => (
              <div key={status} className="border rounded-lg p-3">
                <p className="text-sm text-gray-600 uppercase">{status}</p>
                <p className="text-xl font-bold">{count as number}</p>
              </div>
            ))}
          </div>
          <div className="mt-4 p-3 bg-blue-50 border border-blue-200 rounded-lg">
            <p className="text-sm text-blue-800">
              <strong>Important:</strong> Seuls les devis avec statut
              <code className="mx-1 px-1 bg-blue-100 rounded">accepted</code> ou
              <code className="mx-1 px-1 bg-blue-100 rounded">converted</code>
              sont comptés dans les statistiques.
            </p>
          </div>
          <div className="mt-4">
            <p className="text-sm text-gray-600">
              Total de lignes de devis (quote_items): <strong>{results.quoteItemsCount}</strong>
            </p>
          </div>
        </div>
      )}

      {results.servicesCount === 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <div className="flex items-center gap-2 text-orange-800 mb-2">
            <AlertCircle size={20} />
            <span className="font-semibold">Aucun service trouvé</span>
          </div>
          <p className="text-orange-700">
            Vous devez d'abord créer des services dans le module "Produits et Services".
          </p>
        </div>
      )}

      {results.invoiceItemsCount === 0 && results.quoteItemsCount === 0 && (
        <div className="bg-orange-50 border border-orange-200 rounded-lg p-6">
          <div className="flex items-center gap-2 text-orange-800 mb-2">
            <AlertCircle size={20} />
            <span className="font-semibold">Aucune ligne de vente</span>
          </div>
          <p className="text-orange-700">
            Vos factures et devis ne contiennent aucune ligne de produit/service.
            Assurez-vous d'ajouter des produits/services à vos factures et devis.
          </p>
        </div>
      )}

      {results.invoices?.some((inv: any) =>
        inv.invoice_items?.some((item: any) => !item.products || item.products.type !== 'service')
      ) && (
        <div className="bg-red-50 border border-red-200 rounded-lg p-6">
          <div className="flex items-center gap-2 text-red-800 mb-2">
            <AlertCircle size={20} />
            <span className="font-semibold">Problème détecté : Liens manquants ou produits au lieu de services</span>
          </div>
          <p className="text-red-700 mb-3">
            Certaines lignes de factures ne sont pas liées à des SERVICES. Les statistiques de services ne comptent QUE les services, pas les produits.
          </p>
          <div className="space-y-2">
            <p className="text-sm text-red-800 font-semibold">Solutions :</p>
            <ol className="list-decimal list-inside text-sm text-red-700 space-y-1">
              <li>Vérifiez que vos factures contiennent bien des SERVICES (pas des produits)</li>
              <li>Si "SMS Banking" n'existe pas comme service, créez-le dans Produits et Services</li>
              <li>Modifiez vos factures pour utiliser le bon service</li>
              <li>Le type doit être "Service" et non "Produit"</li>
            </ol>
          </div>
        </div>
      )}

      <div className="bg-gray-50 border border-gray-200 rounded-lg p-6">
        <h3 className="font-semibold text-gray-900 mb-3">Actions recommandées</h3>
        <ol className="list-decimal list-inside space-y-2 text-sm text-gray-700">
          <li>Créez vos services dans "Produits et Services" (Type: Service)</li>
          <li>Créez des factures et ajoutez-y vos services</li>
          <li>Changez le statut de vos factures de "draft" vers "sent" ou "validated"</li>
          <li>Les statistiques se mettront à jour automatiquement</li>
        </ol>
      </div>
    </div>
  );
}
