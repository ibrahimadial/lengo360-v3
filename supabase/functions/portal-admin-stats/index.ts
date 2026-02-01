import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabase = createClient(supabaseUrl, supabaseKey);

    // For POST requests, verify admin credentials
    let requestType = 'general';
    if (req.method === 'POST') {
      const body = await req.json();
      const { admin_id, type } = body;
      requestType = type || 'general';

      if (!admin_id) {
        return new Response(
          JSON.stringify({ error: 'Admin ID required' }),
          {
            status: 400,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }

      // Verify admin exists and is active
      const { data: admin, error: adminError } = await supabase
        .from('platform_admin_credentials')
        .select('id')
        .eq('id', admin_id)
        .eq('is_active', true)
        .maybeSingle();

      if (adminError || !admin) {
        return new Response(
          JSON.stringify({ error: 'Unauthorized' }),
          {
            status: 401,
            headers: { ...corsHeaders, 'Content-Type': 'application/json' },
          }
        );
      }
    }

    // Get stats
    const now = new Date();
    const firstDayOfMonth = new Date(now.getFullYear(), now.getMonth(), 1).toISOString();
    const lastDayOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59).toISOString();

    const [
      { count: totalCompanies },
      { data: subscriptions },
      { data: usersData },
      { data: allPayments },
      { data: monthlyPayments },
      { data: allNetworkPayments },
      { data: monthlyNetworkPayments },
      { data: allAITokenPayments },
      { data: monthlyAITokenPayments },
      { count: openTickets },
      { data: activeCompaniesData },
      { data: ticketsData }
    ] = await Promise.all([
      supabase.from('companies').select('*', { count: 'exact', head: true }).neq('id', '00000000-0000-0000-0000-000000000000'),
      supabase.from('company_subscriptions').select('status'),
      supabase.from('profiles').select('id, company_id'),
      supabase.from('subscription_payments').select('amount, status, payment_date, created_at'),
      supabase
        .from('subscription_payments')
        .select('amount')
        .eq('status', 'completed')
        .gte('payment_date', firstDayOfMonth)
        .lte('payment_date', lastDayOfMonth),
      supabase.from('network_pack_payments').select('amount, status, payment_date, created_at'),
      supabase
        .from('network_pack_payments')
        .select('amount')
        .eq('status', 'completed')
        .gte('payment_date', firstDayOfMonth)
        .lte('payment_date', lastDayOfMonth),
      supabase.from('ai_token_payments').select('amount, status, created_at'),
      supabase
        .from('ai_token_payments')
        .select('amount')
        .eq('status', 'completed')
        .gte('created_at', firstDayOfMonth)
        .lte('created_at', lastDayOfMonth),
      supabase.from('support_tickets').select('*', { count: 'exact', head: true }).eq('status', 'open'),
      supabase
        .from('companies')
        .select(`
          id,
          name,
          email,
          created_at,
          company_subscriptions!inner(
            status,
            subscription_plans(name)
          )
        `)
        .eq('company_subscriptions.status', 'active')
        .order('created_at', { ascending: false })
        .limit(10),
      supabase
        .from('support_tickets')
        .select('*')
        .order('created_at', { ascending: false })
    ]);

    // Get list of existing company IDs (excluding system company)
    const { data: existingCompanies } = await supabase
      .from('companies')
      .select('id')
      .neq('id', '00000000-0000-0000-0000-000000000000');

    const existingCompanyIds = new Set(existingCompanies?.map(c => c.id) || []);

    // Count only users whose companies still exist (excluding system company)
    const totalUsers = usersData?.filter(user =>
      user.company_id &&
      existingCompanyIds.has(user.company_id) &&
      user.company_id !== '00000000-0000-0000-0000-000000000000'
    ).length || 0;

    const activeSubscriptions = subscriptions?.filter(s => s.status === 'active').length || 0;

    const subscriptionMonthlyRevenue = monthlyPayments?.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0) || 0;
    const networkMonthlyRevenue = monthlyNetworkPayments?.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0) || 0;
    const aiTokenMonthlyRevenue = monthlyAITokenPayments?.reduce((sum, i) => sum + (parseFloat(i.amount) || 0), 0) || 0;
    const monthlyRevenue = subscriptionMonthlyRevenue + networkMonthlyRevenue + aiTokenMonthlyRevenue;

    const subscriptionPendingInvoices = allPayments?.filter(i => i.status === 'pending' || i.status === 'failed').length || 0;
    const networkPendingInvoices = allNetworkPayments?.filter(i => i.status === 'pending' || i.status === 'failed').length || 0;
    const aiTokenPendingInvoices = allAITokenPayments?.filter(i => i.status === 'pending' || i.status === 'failed').length || 0;
    const pendingInvoices = subscriptionPendingInvoices + networkPendingInvoices + aiTokenPendingInvoices;

    const formattedActiveCompanies = activeCompaniesData?.map((company: any) => ({
      id: company.id,
      name: company.name,
      email: company.email,
      created_at: company.created_at,
      subscription_status: company.company_subscriptions[0]?.status || 'N/A',
      subscription_plan: company.company_subscriptions[0]?.subscription_plans?.name || 'N/A'
    })) || [];

    // Enrich tickets with company and user information
    const enrichedTickets = await Promise.all(
      (ticketsData || []).map(async (ticket: any) => {
        const [companyData, userData, adminData] = await Promise.all([
          ticket.company_id ? supabase.from('companies').select('name').eq('id', ticket.company_id).maybeSingle() : null,
          supabase.from('profiles').select('first_name, last_name').eq('id', ticket.user_id).maybeSingle(),
          ticket.assigned_to ? supabase.from('platform_admins').select('profiles(first_name, last_name)').eq('id', ticket.assigned_to).maybeSingle() : null
        ]);

        // Build full_name from first_name and last_name for user
        const userFullName = userData?.data ?
          `${userData.data.first_name || ''} ${userData.data.last_name || ''}`.trim() || 'Utilisateur' :
          null;

        // Build full_name from first_name and last_name for admin
        const adminFullName = adminData?.data?.profiles ?
          `${adminData.data.profiles.first_name || ''} ${adminData.data.profiles.last_name || ''}`.trim() || null :
          null;

        return {
          ...ticket,
          companies: companyData?.data || null,
          profiles: userData?.data ? { ...userData.data, full_name: userFullName } : null,
          platform_admins: adminData?.data ? {
            ...adminData.data,
            profiles: adminData.data.profiles ? {
              ...adminData.data.profiles,
              full_name: adminFullName
            } : null
          } : null
        };
      })
    );

    // If type is 'finance', also fetch subscription invoices/payments and network pack payments
    let invoices = [];
    if (requestType === 'finance') {
      const [
        { data: paymentsData },
        { data: networkPaymentsData }
      ] = await Promise.all([
        supabase
          .from('subscription_payments')
          .select(`
            id,
            amount,
            currency,
            status,
            payment_date,
            created_at,
            company_id,
            companies(name)
          `)
          .order('created_at', { ascending: false }),
        supabase
          .from('network_pack_payments')
          .select(`
            id,
            amount,
            status,
            payment_date,
            created_at,
            company_id,
            companies(name),
            network_packs(name)
          `)
          .order('created_at', { ascending: false })
      ]);

      const subscriptionInvoices = (paymentsData || []).map((payment: any) => ({
        id: payment.id,
        company_name: payment.companies?.name || 'Unknown',
        amount: parseFloat(payment.amount) || 0,
        currency: payment.currency || 'GNF',
        status: payment.status,
        due_date: payment.payment_date || payment.created_at,
        paid_at: payment.status === 'completed' ? (payment.payment_date || payment.created_at) : null,
        created_at: payment.created_at,
        type: 'subscription'
      }));

      const networkInvoices = (networkPaymentsData || []).map((payment: any) => ({
        id: payment.id,
        company_name: payment.companies?.name || 'Unknown',
        amount: parseFloat(payment.amount) || 0,
        currency: 'GNF',
        status: payment.status,
        due_date: payment.payment_date || payment.created_at,
        paid_at: payment.status === 'completed' ? (payment.payment_date || payment.created_at) : null,
        created_at: payment.created_at,
        type: 'network_pack',
        pack_name: payment.network_packs?.name || 'Pack Network'
      }));

      invoices = [...subscriptionInvoices, ...networkInvoices].sort((a, b) =>
        new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
      );
    }

    // Calculate finance stats
    const subscriptionTotalRevenue = allPayments?.filter(p => p.status === 'completed').reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) || 0;
    const networkTotalRevenue = allNetworkPayments?.filter(p => p.status === 'completed').reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) || 0;
    const aiTokenTotalRevenue = allAITokenPayments?.filter(p => p.status === 'completed').reduce((sum, p) => sum + (parseFloat(p.amount) || 0), 0) || 0;
    const totalRevenue = subscriptionTotalRevenue + networkTotalRevenue + aiTokenTotalRevenue;

    const subscriptionPaidCount = allPayments?.filter(p => p.status === 'completed' &&
      new Date(p.payment_date || p.created_at).getMonth() === now.getMonth() &&
      new Date(p.payment_date || p.created_at).getFullYear() === now.getFullYear()).length || 0;
    const networkPaidCount = allNetworkPayments?.filter(p => p.status === 'completed' &&
      new Date(p.payment_date || p.created_at).getMonth() === now.getMonth() &&
      new Date(p.payment_date || p.created_at).getFullYear() === now.getFullYear()).length || 0;
    const paidInvoicesCount = subscriptionPaidCount + networkPaidCount;

    return new Response(
      JSON.stringify({
        stats: {
          totalCompanies: totalCompanies || 0,
          activeCompanies: activeSubscriptions,
          totalUsers: totalUsers || 0,
          activeSubscriptions,
          monthlyRevenue,
          pendingInvoices,
          openTickets: openTickets || 0,
          total_revenue: totalRevenue,
          monthly_revenue: monthlyRevenue,
          pending_invoices: pendingInvoices,
          paid_invoices: paidInvoicesCount,
          total_subscriptions: activeSubscriptions,
          active_companies: activeSubscriptions
        },
        activeCompanies: formattedActiveCompanies,
        tickets: enrichedTickets || [],
        invoices: invoices
      }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  } catch (error) {
    return new Response(
      JSON.stringify({ error: 'Internal server error', details: error.message }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' },
      }
    );
  }
});
