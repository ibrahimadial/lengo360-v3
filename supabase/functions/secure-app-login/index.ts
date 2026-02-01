import { createClient } from 'npm:@supabase/supabase-js@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { applyRateLimit, RateLimitConfigs, getClientIP } from '../_shared/rateLimit.ts';

Deno.serve(async (req: Request) => {
  console.log('[START] secure-app-login function called');

  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  console.log('[CORS] Origin:', origin);

  if (req.method === 'OPTIONS') {
    console.log('[OPTIONS] Returning CORS preflight response');
    return handleCorsOptions(req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  console.log('[SUPABASE] Client initialized');

  const ipAddress = getClientIP(req);
  const userAgent = req.headers.get('user-agent') || 'unknown';

  console.log('[REQUEST] IP:', ipAddress, 'User-Agent:', userAgent);

  try {
    const { email, password, phone } = await req.json();
    console.log('[INPUT] Email:', email, 'Phone:', phone, 'Password length:', password?.length);

    if ((!email && !phone) || !password) {
      console.log('[VALIDATION] Missing credentials');
      return new Response(
        JSON.stringify({ error: 'Identifiants manquants' }),
        { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    const identifier = email || phone;
    console.log('[IDENTIFIER] Using:', identifier);

    // CHECK RATE LIMIT (5 tentatives par 15 minutes)
    console.log('[RATE_LIMIT] Checking rate limit...');
    const rateLimitResponse = await applyRateLimit(
      req,
      null,
      RateLimitConfigs.AUTH_LOGIN,
      corsHeaders
    );

    if (rateLimitResponse) {
      console.log(`[RATE_LIMIT] EXCEEDED for ${ipAddress} - ${identifier}`);
      return rateLimitResponse;
    }
    console.log('[RATE_LIMIT] OK');

    // Tenter la connexion avec Supabase Auth
    console.log('[AUTH] Attempting to sign in...');
    let authResult;

    if (email) {
      console.log('[AUTH] Signing in with email:', email);
      authResult = await supabase.auth.signInWithPassword({
        email,
        password
      });
    } else if (phone) {
      console.log('[AUTH] Signing in with phone:', phone);
      authResult = await supabase.auth.signInWithPassword({
        phone,
        password
      });
    }

    console.log('[AUTH] Auth result:', authResult?.error ? 'ERROR' : 'SUCCESS');
    if (authResult?.error) {
      console.log('[AUTH] Error details:', authResult.error.message);
    }

    if (authResult?.error) {
      console.log(`[AUTH] FAILED - ${identifier} from ${ipAddress}`);
      return new Response(
        JSON.stringify({ error: 'Identifiants incorrects' }),
        { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[AUTH] User ID:', authResult.data.user.id);

    // Vérifier que le compte est actif
    console.log('[PROFILE] Fetching profile...');
    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('id, company_id, first_name, last_name, email, phone')
      .eq('id', authResult.data.user.id)
      .maybeSingle();

    console.log('[PROFILE] Result:', profile ? 'FOUND' : 'NOT FOUND');
    if (profileError) {
      console.log('[PROFILE] Error:', profileError.message);
    }

    if (!profile) {
      console.log('[PROFILE] Profile not found for user:', authResult.data.user.id);
      return new Response(
        JSON.stringify({ error: 'Profil utilisateur non trouvé' }),
        { status: 404, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    console.log('[PROFILE] Company ID:', profile.company_id);

    // Vérifier l'abonnement de l'entreprise
    console.log('[SUBSCRIPTION] Fetching subscription...');
    const { data: subscription, error: subError } = await supabase
      .from('company_subscriptions')
      .select('status, plan_id, subscription_plans(name)')
      .eq('company_id', profile.company_id)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    console.log('[SUBSCRIPTION] Result:', subscription ? subscription.status : 'NOT FOUND');
    if (subError) {
      console.log('[SUBSCRIPTION] Error:', subError.message);
    }

    console.log(`[SUCCESS] Login successful for ${identifier} from ${ipAddress}`);

    return new Response(
      JSON.stringify({
        success: true,
        session: authResult.data.session,
        user: {
          id: authResult.data.user.id,
          email: authResult.data.user.email,
          phone: authResult.data.user.phone,
          profile: profile
        },
        subscription: subscription
      }),
      { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('[ERROR] Login error:', error);
    console.error('[ERROR] Stack trace:', error.stack);
    return new Response(
      JSON.stringify({
        error: 'Erreur lors de la connexion',
        details: error.message
      }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
