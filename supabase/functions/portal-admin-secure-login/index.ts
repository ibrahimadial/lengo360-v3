import { createClient } from 'npm:@supabase/supabase-js@2';
import * as bcrypt from 'npm:bcryptjs@2';
import { getCorsHeaders, handleCorsOptions } from '../_shared/corsConfig.ts';
import { extractIPAddress, logFailedAttempt, logSecurityEvent, checkRateLimit, checkIPWhitelist } from '../_shared/portalSecurity.ts';

function generateToken(): string {
  const array = new Uint8Array(32);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

Deno.serve(async (req: Request) => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  if (req.method === 'OPTIONS') {
    return handleCorsOptions(req);
  }

  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  const ipAddress = extractIPAddress(req);
  const userAgent = req.headers.get('user-agent') || 'unknown';

  try {
    const { action, username, password, session_token, fingerprint } = await req.json();

    // CHECK IP WHITELIST
    const ipAllowed = await checkIPWhitelist(ipAddress, supabase);
    if (!ipAllowed) {
      await logSecurityEvent(
        supabase,
        null,
        'blocked_ip_login',
        'warning',
        ipAddress,
        userAgent,
        'auth',
        'login',
        { username }
      );

      return new Response(
        JSON.stringify({ error: 'Accès refusé depuis cette adresse IP' }),
        { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    // CHECK RATE LIMIT (3 tentatives par 15 minutes par IP)
    const rateLimitOk = await checkRateLimit(
      ipAddress,
      'ip',
      'portal_login',
      supabase,
      3,
      15
    );

    if (!rateLimitOk) {
      await logSecurityEvent(
        supabase,
        null,
        'rate_limit_login',
        'warning',
        ipAddress,
        userAgent,
        'auth',
        'login',
        { username }
      );

      return new Response(
        JSON.stringify({ error: 'Trop de tentatives. Veuillez réessayer dans 15 minutes.' }),
        { status: 429, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'login') {
      if (!username || !password) {
        return new Response(
          JSON.stringify({ error: 'Identifiants manquants' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Vérifier les tentatives échouées récentes (plus de 5 en 5 minutes = blocage)
      const { count: failedCount } = await supabase
        .from('portal_failed_attempts')
        .select('*', { count: 'exact', head: true })
        .eq('username', username)
        .eq('ip_address', ipAddress)
        .gte('created_at', new Date(Date.now() - 5 * 60 * 1000).toISOString());

      if (failedCount && failedCount >= 5) {
        await logSecurityEvent(
          supabase,
          null,
          'account_locked',
          'critical',
          ipAddress,
          userAgent,
          'auth',
          'login',
          { username, failed_attempts: failedCount }
        );

        return new Response(
          JSON.stringify({
            error: 'Compte temporairement bloqué suite à plusieurs tentatives échouées. Veuillez réessayer dans 5 minutes.'
          }),
          { status: 423, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: admin, error: adminError } = await supabase
        .from('platform_admin_credentials')
        .select('id, username, password_hash, role, is_active, email, full_name, photo_url')
        .eq('username', username)
        .maybeSingle();

      if (adminError || !admin) {
        await logFailedAttempt(
          supabase,
          username,
          ipAddress,
          userAgent,
          'login',
          'User not found'
        );

        return new Response(
          JSON.stringify({ error: 'Identifiants incorrects' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!admin.is_active) {
        await logFailedAttempt(
          supabase,
          username,
          ipAddress,
          userAgent,
          'login',
          'Account disabled'
        );

        await logSecurityEvent(
          supabase,
          admin.id,
          'disabled_account_login',
          'warning',
          ipAddress,
          userAgent,
          'auth',
          'login',
          { username }
        );

        return new Response(
          JSON.stringify({ error: 'Compte désactivé' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const passwordValid = await bcrypt.compare(password, admin.password_hash);

      if (!passwordValid) {
        await logFailedAttempt(
          supabase,
          username,
          ipAddress,
          userAgent,
          'login',
          'Invalid password'
        );

        return new Response(
          JSON.stringify({ error: 'Identifiants incorrects' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      // Désactiver les anciennes sessions de cet admin
      await supabase
        .from('portal_admin_sessions')
        .update({ is_active: false })
        .eq('admin_id', admin.id);

      // Créer une nouvelle session
      const sessionToken = generateToken();
      const refreshToken = generateToken();
      const expiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000); // 8 heures
      const refreshExpiresAt = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); // 7 jours

      const { error: sessionError } = await supabase
        .from('portal_admin_sessions')
        .insert({
          admin_id: admin.id,
          session_token: sessionToken,
          refresh_token: refreshToken,
          ip_address: ipAddress,
          user_agent: userAgent,
          fingerprint: fingerprint || null,
          expires_at: expiresAt.toISOString(),
          refresh_expires_at: refreshExpiresAt.toISOString(),
          is_active: true
        });

      if (sessionError) {
        throw sessionError;
      }

      // Mettre à jour last_login dans platform_admins
      await supabase
        .from('platform_admins')
        .update({ last_login: new Date().toISOString() })
        .eq('id', admin.id);

      await logSecurityEvent(
        supabase,
        admin.id,
        'successful_login',
        'info',
        ipAddress,
        userAgent,
        'auth',
        'login',
        { role: admin.role }
      );

      return new Response(
        JSON.stringify({
          success: true,
          session_token: sessionToken,
          refresh_token: refreshToken,
          expires_at: expiresAt.toISOString(),
          admin: {
            id: admin.id,
            username: admin.username,
            role: admin.role,
            email: admin.email,
            full_name: admin.full_name,
            photo_url: admin.photo_url
          }
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'logout') {
      if (!session_token) {
        return new Response(
          JSON.stringify({ error: 'Token de session manquant' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: session } = await supabase
        .from('portal_admin_sessions')
        .select('admin_id')
        .eq('session_token', session_token)
        .maybeSingle();

      await supabase
        .from('portal_admin_sessions')
        .update({ is_active: false })
        .eq('session_token', session_token);

      if (session?.admin_id) {
        await logSecurityEvent(
          supabase,
          session.admin_id,
          'logout',
          'info',
          ipAddress,
          userAgent,
          'auth',
          'logout',
          {}
        );
      }

      return new Response(
        JSON.stringify({ success: true }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    if (action === 'refresh') {
      const { refresh_token } = await req.json();

      if (!refresh_token) {
        return new Response(
          JSON.stringify({ error: 'Refresh token manquant' }),
          { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const { data: session, error: sessionError } = await supabase
        .from('portal_admin_sessions')
        .select(`
          id,
          admin_id,
          refresh_expires_at,
          platform_admin_credentials (
            id,
            username,
            role,
            is_active,
            email,
            full_name,
            photo_url
          )
        `)
        .eq('refresh_token', refresh_token)
        .eq('is_active', true)
        .maybeSingle();

      if (sessionError || !session) {
        return new Response(
          JSON.stringify({ error: 'Refresh token invalide' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (new Date(session.refresh_expires_at) < new Date()) {
        return new Response(
          JSON.stringify({ error: 'Refresh token expiré' }),
          { status: 401, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      if (!session.platform_admin_credentials?.is_active) {
        return new Response(
          JSON.stringify({ error: 'Compte désactivé' }),
          { status: 403, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
        );
      }

      const newSessionToken = generateToken();
      const newExpiresAt = new Date(Date.now() + 8 * 60 * 60 * 1000);

      await supabase
        .from('portal_admin_sessions')
        .update({
          session_token: newSessionToken,
          expires_at: newExpiresAt.toISOString(),
          last_activity: new Date().toISOString()
        })
        .eq('id', session.id);

      await logSecurityEvent(
        supabase,
        session.admin_id,
        'token_refresh',
        'info',
        ipAddress,
        userAgent,
        'auth',
        'refresh',
        {}
      );

      return new Response(
        JSON.stringify({
          success: true,
          session_token: newSessionToken,
          expires_at: newExpiresAt.toISOString(),
          admin: {
            id: session.platform_admin_credentials.id,
            username: session.platform_admin_credentials.username,
            role: session.platform_admin_credentials.role,
            email: session.platform_admin_credentials.email,
            full_name: session.platform_admin_credentials.full_name,
            photo_url: session.platform_admin_credentials.photo_url
          }
        }),
        { status: 200, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
      );
    }

    return new Response(
      JSON.stringify({ error: 'Action non valide' }),
      { status: 400, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('Error:', error);
    return new Response(
      JSON.stringify({ error: 'Erreur serveur' }),
      { status: 500, headers: { ...corsHeaders, 'Content-Type': 'application/json' } }
    );
  }
});
