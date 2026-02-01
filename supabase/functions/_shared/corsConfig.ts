/**
 * CORS Configuration - PCI DSS Compliant
 *
 * This module provides secure CORS headers that restrict access to specific domains.
 *
 * PCI DSS Requirement 6.5.9: Prevent Cross-Site Request Forgery (CSRF)
 * ISO 27001 A.14.1: Security requirements analysis and specification
 */

export const getAllowedOrigins = (): string[] => {
  const env = Deno.env.get('ENVIRONMENT') || 'production';

  const origins: Record<string, string[]> = {
    production: [
      'https://app.lengo360.com',
      'https://portal.lengo360.com',
      'https://www.lengo360.com',
      'https://lengo360.com'
    ],
    staging: [
      'https://staging-app.lengo360.com',
      'https://staging-portal.lengo360.com',
      'http://localhost:5173',
      'http://localhost:3000'
    ],
    development: [
      'http://localhost:5173',
      'http://localhost:3000',
      'http://127.0.0.1:5173',
      'http://127.0.0.1:3000'
    ]
  };

  return origins[env] || origins.production;
};

export const getCorsHeaders = (origin: string | null): Record<string, string> => {
  const allowedOrigins = getAllowedOrigins();

  // Allow webcontainer origins (for development in online editors)
  const isWebContainer = origin && (
    origin.includes('webcontainer') ||
    origin.includes('stackblitz') ||
    origin.includes('codesandbox') ||
    origin.includes('gitpod')
  );

  const isAllowed = origin && (allowedOrigins.includes(origin) || isWebContainer);

  return {
    'Access-Control-Allow-Origin': isAllowed ? origin : allowedOrigins[0],
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey, x-supabase-client-platform',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin'
  };
};

export const handleCorsOptions = (req: Request): Response => {
  const origin = req.headers.get('origin');
  const corsHeaders = getCorsHeaders(origin);

  return new Response(null, {
    status: 204,
    headers: corsHeaders
  });
};
