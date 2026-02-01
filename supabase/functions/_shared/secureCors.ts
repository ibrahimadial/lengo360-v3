/**
 * Secure CORS configuration for Edge Functions
 * Replaces permissive Access-Control-Allow-Origin: *
 */

const ALLOWED_ORIGINS = [
  'https://app.lengo360.com',
  'https://portal.lengo360.com',
  'https://www.lengo360.com',
  'https://lengo360.com',
  // Development origins
  ...(Deno.env.get('ENVIRONMENT') === 'development' || Deno.env.get('ENVIRONMENT') === 'local'
    ? ['http://localhost:5173', 'http://localhost:3000', 'http://127.0.0.1:5173']
    : [])
];

/**
 * Check if origin is a webcontainer (development environment)
 */
function isWebcontainerOrigin(origin: string): boolean {
  return origin.includes('webcontainer-api.io') ||
         origin.includes('localhost') ||
         origin.includes('127.0.0.1');
}

/**
 * Get secure CORS headers based on request origin
 * Only allows whitelisted origins instead of wildcard
 */
export function getSecureCorsHeaders(requestOrigin: string | null): Record<string, string> {
  const origin = requestOrigin || '';

  // Allow webcontainer origins in development
  const isAllowed = ALLOWED_ORIGINS.includes(origin) || isWebcontainerOrigin(origin);
  const allowedOrigin = isAllowed ? origin : ALLOWED_ORIGINS[0];

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS',
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}

/**
 * Handle CORS preflight requests (OPTIONS)
 * Returns a response if it's a preflight request, null otherwise
 */
export function handleCorsPreflightAll(req: Request): Response | null {
  if (req.method === 'OPTIONS') {
    return new Response(null, {
      status: 204,
      headers: getSecureCorsHeaders(req.headers.get('origin'))
    });
  }
  return null;
}

/**
 * Check if origin is allowed
 */
export function isOriginAllowed(origin: string | null): boolean {
  if (!origin) return false;
  return ALLOWED_ORIGINS.includes(origin);
}

/**
 * Get CORS headers with custom allowed methods
 */
export function getCorsHeaders(
  requestOrigin: string | null,
  allowedMethods: string = 'GET, POST, PUT, DELETE, OPTIONS'
): Record<string, string> {
  const origin = requestOrigin || '';
  const allowedOrigin = ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0];

  return {
    'Access-Control-Allow-Origin': allowedOrigin,
    'Access-Control-Allow-Methods': allowedMethods,
    'Access-Control-Allow-Headers': 'Content-Type, Authorization, X-Client-Info, Apikey',
    'Access-Control-Allow-Credentials': 'true',
    'Access-Control-Max-Age': '86400',
    'Vary': 'Origin',
  };
}
