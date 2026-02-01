/**
 * Rate limiting utilities for Edge Functions
 * Prevents abuse and DoS attacks
 */

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';

const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
const supabaseKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
const supabase = createClient(supabaseUrl, supabaseKey);

export interface RateLimitConfig {
  maxRequests: number;
  windowMinutes: number;
  endpoint: string;
}

export interface RateLimitResult {
  allowed: boolean;
  remaining?: number;
  reset_at?: string;
}

/**
 * Check if request is within rate limit
 * Uses database rate_limit_tracking table
 */
export async function checkRateLimit(
  req: Request,
  userId: string | null,
  config: RateLimitConfig
): Promise<RateLimitResult> {
  // Extract IP address from headers
  const ip = req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
             req.headers.get('x-real-ip') ||
             req.headers.get('cf-connecting-ip') ||
             'unknown';

  try {
    const { data, error } = await supabase.rpc('check_rate_limit', {
      p_ip: ip,
      p_user_id: userId,
      p_endpoint: config.endpoint,
      p_max_requests: config.maxRequests,
      p_window_minutes: config.windowMinutes
    });

    if (error) {
      console.error('[RATE_LIMIT] Database error:', error);
      // Fail open - allow request if rate limit check fails
      return { allowed: true };
    }

    if (!data || data.length === 0) {
      return { allowed: true };
    }

    const result = Array.isArray(data) ? data[0] : data;

    return {
      allowed: result.allowed ?? true,
      remaining: result.remaining,
      reset_at: result.reset_at
    };
  } catch (error) {
    console.error('[RATE_LIMIT] Error:', error);
    // Fail open - allow request on error
    return { allowed: true };
  }
}

/**
 * Create rate limit exceeded response
 */
export function rateLimitResponse(
  result: RateLimitResult,
  headers?: Record<string, string>
): Response {
  return new Response(
    JSON.stringify({
      error: 'Trop de requêtes',
      code: 'RATE_LIMITED',
      message: 'Vous avez dépassé la limite de requêtes. Veuillez réessayer plus tard.',
      remaining: result.remaining ?? 0,
      reset_at: result.reset_at,
      timestamp: new Date().toISOString()
    }),
    {
      status: 429,
      headers: {
        'Content-Type': 'application/json',
        'Retry-After': '60',
        'X-RateLimit-Remaining': String(result.remaining ?? 0),
        ...headers
      }
    }
  );
}

/**
 * Predefined rate limit configs for common endpoints
 */
export const RateLimitConfigs = {
  // Authentication endpoints - strict limits
  AUTH_LOGIN: {
    endpoint: '/auth/login',
    maxRequests: 5,
    windowMinutes: 15
  },
  AUTH_REGISTER: {
    endpoint: '/auth/register',
    maxRequests: 3,
    windowMinutes: 60
  },
  AUTH_PASSWORD_RESET: {
    endpoint: '/auth/password-reset',
    maxRequests: 3,
    windowMinutes: 60
  },
  AUTH_MFA_VERIFY: {
    endpoint: '/auth/mfa-verify',
    maxRequests: 5,
    windowMinutes: 15
  },

  // Email endpoints - moderate limits
  EMAIL_SEND: {
    endpoint: '/email/send',
    maxRequests: 20,
    windowMinutes: 60
  },
  EMAIL_CONTACT: {
    endpoint: '/email/contact',
    maxRequests: 5,
    windowMinutes: 60
  },

  // SMS endpoints - strict limits (costly)
  SMS_SEND: {
    endpoint: '/sms/send',
    maxRequests: 10,
    windowMinutes: 60
  },

  // Payment endpoints - strict limits
  PAYMENT_CREATE: {
    endpoint: '/payment/create',
    maxRequests: 10,
    windowMinutes: 60
  },
  PAYMENT_WEBHOOK: {
    endpoint: '/payment/webhook',
    maxRequests: 100,
    windowMinutes: 60
  },

  // AI endpoints - moderate limits (costly)
  AI_CHAT: {
    endpoint: '/ai/chat',
    maxRequests: 30,
    windowMinutes: 60
  },
  AI_RECEIPT_SCAN: {
    endpoint: '/ai/receipt-scan',
    maxRequests: 20,
    windowMinutes: 60
  },

  // API endpoints - generous limits
  API_GENERAL: {
    endpoint: '/api/general',
    maxRequests: 100,
    windowMinutes: 60
  },

  // Public endpoints - moderate limits
  PUBLIC_CONTACT: {
    endpoint: '/public/contact',
    maxRequests: 10,
    windowMinutes: 60
  },
  PUBLIC_NEWSLETTER: {
    endpoint: '/public/newsletter',
    maxRequests: 5,
    windowMinutes: 60
  }
};

/**
 * Apply rate limiting middleware to request
 * Returns null if allowed, Response if rate limited
 */
export async function applyRateLimit(
  req: Request,
  userId: string | null,
  config: RateLimitConfig,
  corsHeaders?: Record<string, string>
): Promise<Response | null> {
  const result = await checkRateLimit(req, userId, config);

  if (!result.allowed) {
    return rateLimitResponse(result, corsHeaders);
  }

  return null;
}

/**
 * Get client IP address from request
 */
export function getClientIP(req: Request): string {
  return req.headers.get('x-forwarded-for')?.split(',')[0]?.trim() ||
         req.headers.get('x-real-ip') ||
         req.headers.get('cf-connecting-ip') ||
         'unknown';
}

/**
 * Log suspicious activity for security monitoring
 */
export async function logSuspiciousActivity(
  activityType: string,
  ipAddress: string,
  userId: string | null,
  details: Record<string, unknown>,
  severity: 'low' | 'medium' | 'high' | 'critical' = 'medium'
): Promise<void> {
  try {
    await supabase.from('suspicious_activity_log').insert({
      activity_type: activityType,
      ip_address: ipAddress,
      user_id: userId,
      severity,
      details,
      user_agent: details.user_agent || null
    });
  } catch (error) {
    console.error('[SECURITY] Failed to log suspicious activity:', error);
  }
}
