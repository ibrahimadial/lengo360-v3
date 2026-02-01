/**
 * Standardized error responses for Edge Functions
 * Prevents information disclosure through error messages
 */

export const ErrorResponses = {
  // Authentication errors
  AUTH_FAILED: {
    error: 'Identifiants invalides',
    code: 'AUTH_FAILED'
  },
  UNAUTHORIZED: {
    error: 'Accès non autorisé',
    code: 'UNAUTHORIZED'
  },
  TOKEN_EXPIRED: {
    error: 'Session expirée',
    code: 'TOKEN_EXPIRED'
  },
  MFA_REQUIRED: {
    error: 'Authentification à deux facteurs requise',
    code: 'MFA_REQUIRED'
  },

  // Authorization errors
  FORBIDDEN: {
    error: 'Accès interdit',
    code: 'FORBIDDEN'
  },
  INSUFFICIENT_PERMISSIONS: {
    error: 'Permissions insuffisantes',
    code: 'INSUFFICIENT_PERMISSIONS'
  },

  // Resource errors
  NOT_FOUND: {
    error: 'Ressource non trouvée',
    code: 'NOT_FOUND'
  },
  ALREADY_EXISTS: {
    error: 'La ressource existe déjà',
    code: 'ALREADY_EXISTS'
  },

  // Validation errors
  VALIDATION_ERROR: {
    error: 'Données invalides',
    code: 'VALIDATION_ERROR'
  },
  MISSING_REQUIRED_FIELD: {
    error: 'Champs obligatoires manquants',
    code: 'MISSING_REQUIRED_FIELD'
  },
  INVALID_FORMAT: {
    error: 'Format de données invalide',
    code: 'INVALID_FORMAT'
  },

  // Rate limiting
  RATE_LIMITED: {
    error: 'Trop de requêtes',
    code: 'RATE_LIMITED'
  },

  // Payment errors
  PAYMENT_FAILED: {
    error: 'Le paiement a échoué',
    code: 'PAYMENT_FAILED'
  },
  INSUFFICIENT_FUNDS: {
    error: 'Fonds insuffisants',
    code: 'INSUFFICIENT_FUNDS'
  },

  // Server errors
  INTERNAL_ERROR: {
    error: 'Une erreur est survenue',
    code: 'INTERNAL_ERROR'
  },
  SERVICE_UNAVAILABLE: {
    error: 'Service temporairement indisponible',
    code: 'SERVICE_UNAVAILABLE'
  },

  // Business logic errors
  OPERATION_FAILED: {
    error: 'L\'opération a échoué',
    code: 'OPERATION_FAILED'
  },
  INVALID_STATE: {
    error: 'État invalide',
    code: 'INVALID_STATE'
  }
};

/**
 * Create a standardized error response
 * Never exposes internal details or stack traces
 */
export function errorResponse(
  type: keyof typeof ErrorResponses,
  status: number = 400,
  additionalData?: Record<string, unknown>
): Response {
  const errorData = {
    ...ErrorResponses[type],
    ...additionalData,
    timestamp: new Date().toISOString()
  };

  return new Response(
    JSON.stringify(errorData),
    {
      status,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}

/**
 * Create a success response
 */
export function successResponse(
  data: unknown,
  status: number = 200,
  headers?: Record<string, string>
): Response {
  return new Response(
    JSON.stringify(data),
    {
      status,
      headers: {
        'Content-Type': 'application/json',
        ...headers
      }
    }
  );
}

/**
 * Create a validation error response with details
 */
export function validationErrorResponse(
  errors: string | string[],
  status: number = 400
): Response {
  return new Response(
    JSON.stringify({
      error: 'Données invalides',
      code: 'VALIDATION_ERROR',
      details: Array.isArray(errors) ? errors : [errors],
      timestamp: new Date().toISOString()
    }),
    {
      status,
      headers: { 'Content-Type': 'application/json' }
    }
  );
}

/**
 * Log error details server-side without exposing to client
 */
export function logError(
  context: string,
  error: unknown,
  additionalInfo?: Record<string, unknown>
): void {
  console.error(`[ERROR] ${context}:`, {
    error: error instanceof Error ? {
      message: error.message,
      stack: error.stack,
      name: error.name
    } : error,
    ...additionalInfo,
    timestamp: new Date().toISOString()
  });
}
