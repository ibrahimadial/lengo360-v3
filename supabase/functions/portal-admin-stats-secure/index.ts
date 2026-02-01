import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { securePortalEndpoint, logSecurityEvent } from '../_shared/portalSecurity.ts';

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  try {
    // Sécurisation complète de l'endpoint
    // Rate limit: 50 requêtes par minute pour les stats
    const securityCheck = await securePortalEndpoint(
      req,
      'analytics',
      'read',
      { maxRequests: 50, windowMinutes: 1 }
    );

    if (!securityCheck.success) {
      return new Response(
        JSON.stringify({ error: securityCheck.error }),
        {
          status: securityCheck.statusCode || 403,
          headers: { ...corsHeaders, 'Content-Type': 'application/json' }
        }
      );
    }

    const { adminId, role } = securityCheck;

    // Récupérer les statistiques générales
    const [
      companiesResult,
      usersResult,
      subscriptionsResult,
      revenueResult
    ] = await Promise.all([
      // Nombre total d'entreprises (hors système)
      supabase
        .from('companies')
        .select('*', { count: 'exact', head: true })
        .neq('id', '00000000-0000-0000-0000-000000000000'),

      // Nombre total d'utilisateurs
      supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true }),

      // Statistiques des abonnements
      supabase
        .from('company_subscriptions')
        .select('status')
        .neq('company_id', '00000000-0000-0000-0000-000000000000'),

      // Revenus (paiements des 30 derniers jours)
      supabase
        .from('subscription_payments')
        .select('amount, currency')
        .eq('status', 'completed')
        .gte('created_at', new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString())
    ]);

    // Abonnements par statut
    const subscriptionsByStatus = (subscriptionsResult.data || []).reduce((acc: any, sub: any) => {
      acc[sub.status] = (acc[sub.status] || 0) + 1;
      return acc;
    }, {});

    // Revenus totaux (conversion simple en GNF pour l'affichage)
    const totalRevenue = (revenueResult.data || []).reduce((sum: number, payment: any) => {
      return sum + (payment.amount || 0);
    }, 0);

    // Tendances (derniers 7 jours)
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

    const [newCompanies, newUsers, newSubscriptions] = await Promise.all([
      supabase
        .from('companies')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo)
        .neq('id', '00000000-0000-0000-0000-000000000000'),

      supabase
        .from('profiles')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo),

      supabase
        .from('company_subscriptions')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', sevenDaysAgo)
        .neq('company_id', '00000000-0000-0000-0000-000000000000')
    ]);

    // Statistiques des tickets support
    const [openTickets, closedTickets] = await Promise.all([
      supabase
        .from('support_tickets')
        .select('*', { count: 'exact', head: true })
        .in('status', ['open', 'in_progress']),

      supabase
        .from('support_tickets')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'closed')
        .gte('updated_at', sevenDaysAgo)
    ]);

    const stats = {
      overview: {
        total_companies: companiesResult.count || 0,
        total_users: usersResult.count || 0,
        total_subscriptions: subscriptionsResult.data?.length || 0,
        total_revenue: totalRevenue
      },
      subscriptions: {
        active: subscriptionsByStatus['active'] || 0,
        trial: subscriptionsByStatus['trial'] || 0,
        expired: subscriptionsByStatus['expired'] || 0,
        cancelled: subscriptionsByStatus['cancelled'] || 0
      },
      trends: {
        new_companies_7d: newCompanies.count || 0,
        new_users_7d: newUsers.count || 0,
        new_subscriptions_7d: newSubscriptions.count || 0
      },
      support: {
        open_tickets: openTickets.count || 0,
        closed_tickets_7d: closedTickets.count || 0
      }
    };

    // Logger l'accès aux statistiques
    await logSecurityEvent(
      supabase,
      adminId,
      'stats_access',
      'info',
      req.headers.get('cf-connecting-ip') || req.headers.get('x-forwarded-for')?.split(',')[0] || 'unknown',
      req.headers.get('user-agent') || 'unknown',
      'analytics',
      'read',
      { role, stats_type: 'overview' }
    );

    return new Response(
      JSON.stringify({ success: true, stats }),
      {
        status: 200,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  } catch (error) {
    console.error('Error fetching stats:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur lors de la récupération des statistiques' }),
      {
        status: 500,
        headers: { ...corsHeaders, 'Content-Type': 'application/json' }
      }
    );
  }
});
