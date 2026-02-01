import { createClient } from 'npm:@supabase/supabase-js@2';

interface SecurityCheckResult {
  success: boolean;
  admin_id?: string;
  role?: string;
  error?: string;
  code?: string;
}

export async function verifyPortalSession(
  sessionToken: string,
  supabase: any
): Promise<SecurityCheckResult> {
  try {
    const { data: session, error } = await supabase
      .from('portal_admin_sessions')
      .select(`
        id,
        admin_id,
        expires_at,
        is_active,
        platform_admin_credentials (
          id,
          role,
          is_active
        )
      `)
      .eq('session_token', sessionToken)
      .maybeSingle();

    if (error || !session) {
      return { success: false, error: 'Session invalide', code: 'INVALID_SESSION' };
    }

    if (!session.is_active) {
      return { success: false, error: 'Session inactive', code: 'INACTIVE_SESSION' };
    }

    if (new Date(session.expires_at) < new Date()) {
      await supabase
        .from('portal_admin_sessions')
        .update({ is_active: false })
        .eq('id', session.id);

      return { success: false, error: 'Session expirée', code: 'EXPIRED_SESSION' };
    }

    if (!session.platform_admin_credentials?.is_active) {
      return { success: false, error: 'Compte administrateur désactivé', code: 'ADMIN_DISABLED' };
    }

    await supabase
      .from('portal_admin_sessions')
      .update({ last_activity: new Date().toISOString() })
      .eq('id', session.id);

    return {
      success: true,
      admin_id: session.admin_id,
      role: session.platform_admin_credentials.role
    };
  } catch (error) {
    return { success: false, error: 'Erreur de vérification', code: 'VERIFICATION_ERROR' };
  }
}

export async function checkPermission(
  adminId: string,
  resource: string,
  action: string,
  supabase: any
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .rpc('check_portal_admin_permission', {
        p_admin_id: adminId,
        p_resource: resource,
        p_action: action
      });

    return data === true;
  } catch (error) {
    return false;
  }
}

export async function checkRateLimit(
  identifier: string,
  identifierType: 'ip' | 'admin_id' | 'session',
  endpoint: string,
  supabase: any,
  maxRequests: number = 100,
  windowMinutes: number = 1
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .rpc('check_portal_rate_limit', {
        p_identifier: identifier,
        p_identifier_type: identifierType,
        p_endpoint: endpoint,
        p_max_requests: maxRequests,
        p_window_minutes: windowMinutes
      });

    return data === true;
  } catch (error) {
    return false;
  }
}

export async function checkIPWhitelist(
  ipAddress: string,
  supabase: any
): Promise<boolean> {
  try {
    const { data, error } = await supabase
      .rpc('check_portal_ip_whitelist', {
        p_ip_address: ipAddress
      });

    return data === true;
  } catch (error) {
    return true;
  }
}

export async function logSecurityEvent(
  supabase: any,
  adminId: string | null,
  eventType: string,
  severity: 'info' | 'warning' | 'critical',
  ipAddress: string,
  userAgent: string,
  resource: string,
  action: string,
  details: any
): Promise<void> {
  try {
    await supabase.rpc('log_portal_security_event', {
      p_admin_id: adminId,
      p_event_type: eventType,
      p_severity: severity,
      p_ip_address: ipAddress,
      p_user_agent: userAgent,
      p_resource: resource,
      p_action: action,
      p_details: details
    });
  } catch (error) {
    console.error('Failed to log security event:', error);
  }
}

export async function logFailedAttempt(
  supabase: any,
  username: string,
  ipAddress: string,
  userAgent: string,
  attemptType: 'login' | 'api_call' | 'invalid_token',
  reason: string
): Promise<void> {
  try {
    await supabase
      .from('portal_failed_attempts')
      .insert({
        username,
        ip_address: ipAddress,
        user_agent: userAgent,
        attempt_type: attemptType,
        reason
      });
  } catch (error) {
    console.error('Failed to log failed attempt:', error);
  }
}

export function extractIPAddress(req: Request): string {
  const cfConnectingIP = req.headers.get('cf-connecting-ip');
  const xForwardedFor = req.headers.get('x-forwarded-for');
  const xRealIP = req.headers.get('x-real-ip');

  return cfConnectingIP ||
         (xForwardedFor ? xForwardedFor.split(',')[0].trim() : null) ||
         xRealIP ||
         'unknown';
}

export async function securePortalEndpoint(
  req: Request,
  resource: string,
  action: string,
  rateLimitConfig?: { maxRequests: number; windowMinutes: number }
): Promise<{
  success: boolean;
  adminId?: string;
  role?: string;
  error?: string;
  statusCode?: number;
}> {
  const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
  const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
  const supabase = createClient(supabaseUrl, supabaseKey);

  const ipAddress = extractIPAddress(req);
  const userAgent = req.headers.get('user-agent') || 'unknown';
  const authHeader = req.headers.get('Authorization');

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    await logFailedAttempt(supabase, 'unknown', ipAddress, userAgent, 'api_call', 'Missing token');
    return { success: false, error: 'Token manquant', statusCode: 401 };
  }

  const sessionToken = authHeader.replace('Bearer ', '');

  const ipAllowed = await checkIPWhitelist(ipAddress, supabase);
  if (!ipAllowed) {
    await logSecurityEvent(
      supabase,
      null,
      'ip_blocked',
      'warning',
      ipAddress,
      userAgent,
      resource,
      action,
      { reason: 'IP not in whitelist' }
    );
    return { success: false, error: 'Accès refusé depuis cette IP', statusCode: 403 };
  }

  const rateLimited = await checkRateLimit(
    ipAddress,
    'ip',
    resource,
    supabase,
    rateLimitConfig?.maxRequests || 100,
    rateLimitConfig?.windowMinutes || 1
  );

  if (!rateLimited) {
    await logSecurityEvent(
      supabase,
      null,
      'rate_limit_exceeded',
      'warning',
      ipAddress,
      userAgent,
      resource,
      action,
      { reason: 'Too many requests' }
    );
    return { success: false, error: 'Trop de requêtes, veuillez réessayer plus tard', statusCode: 429 };
  }

  const sessionCheck = await verifyPortalSession(sessionToken, supabase);
  if (!sessionCheck.success) {
    await logFailedAttempt(
      supabase,
      'unknown',
      ipAddress,
      userAgent,
      'invalid_token',
      sessionCheck.error || 'Invalid session'
    );
    return {
      success: false,
      error: sessionCheck.error,
      statusCode: sessionCheck.code === 'EXPIRED_SESSION' ? 401 : 403
    };
  }

  const hasPermission = await checkPermission(
    sessionCheck.admin_id!,
    resource,
    action,
    supabase
  );

  if (!hasPermission) {
    await logSecurityEvent(
      supabase,
      sessionCheck.admin_id!,
      'permission_denied',
      'warning',
      ipAddress,
      userAgent,
      resource,
      action,
      { role: sessionCheck.role }
    );
    return { success: false, error: 'Permission refusée', statusCode: 403 };
  }

  await logSecurityEvent(
    supabase,
    sessionCheck.admin_id!,
    'api_access',
    'info',
    ipAddress,
    userAgent,
    resource,
    action,
    { success: true }
  );

  return {
    success: true,
    adminId: sessionCheck.admin_id,
    role: sessionCheck.role
  };
}
