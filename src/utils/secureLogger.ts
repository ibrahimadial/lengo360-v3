/**
 * Utilitaire de Log Sécurisé
 *
 * Empêche l'exposition de données sensibles dans les console.log
 * Ne log QUE en mode développement
 * Masque automatiquement les champs sensibles
 */

const SENSITIVE_KEYS = [
  'password',
  'token',
  'secret',
  'apiKey',
  'api_key',
  'accessToken',
  'access_token',
  'refreshToken',
  'refresh_token',
  'privateKey',
  'private_key',
  'sessionToken',
  'session_token',
  'authToken',
  'auth_token',
  'jwt',
  'bearer',
  'authorization',
  'credential',
  'key',
  'otp',
  'totp',
  'mfa',
  'qrCode',
  'qrCodeUrl',
  'recoveryCodes',
  'recovery_codes',
  'ssn',
  'creditCard',
  'credit_card',
  'cvv',
  'pin'
];

/**
 * Masque les valeurs sensibles dans un objet
 */
function maskSensitiveData(data: any): any {
  if (data === null || data === undefined) {
    return data;
  }

  if (typeof data === 'string') {
    return data.length > 10 ? `${data.substring(0, 4)}...${data.substring(data.length - 4)}` : '***';
  }

  if (Array.isArray(data)) {
    return data.map(item => maskSensitiveData(item));
  }

  if (typeof data === 'object') {
    const masked: any = {};
    for (const [key, value] of Object.entries(data)) {
      const lowerKey = key.toLowerCase();
      const isSensitive = SENSITIVE_KEYS.some(sensitiveKey =>
        lowerKey.includes(sensitiveKey.toLowerCase())
      );

      if (isSensitive) {
        masked[key] = '[REDACTED]';
      } else if (typeof value === 'object') {
        masked[key] = maskSensitiveData(value);
      } else {
        masked[key] = value;
      }
    }
    return masked;
  }

  return data;
}

/**
 * Vérifie si nous sommes en mode développement
 */
function isDevelopment(): boolean {
  return import.meta.env.DEV === true || import.meta.env.MODE === 'development';
}

/**
 * Logger sécurisé - uniquement en développement, masque les données sensibles
 */
export const secureLogger = {
  /**
   * Log normal (info)
   */
  log: (...args: any[]) => {
    if (isDevelopment()) {
      const maskedArgs = args.map(arg =>
        typeof arg === 'object' ? maskSensitiveData(arg) : arg
      );
          }
  },

  /**
   * Log d'information
   */
  info: (...args: any[]) => {
    if (isDevelopment()) {
      const maskedArgs = args.map(arg =>
        typeof arg === 'object' ? maskSensitiveData(arg) : arg
      );
          }
  },

  /**
   * Log d'avertissement
   */
  warn: (...args: any[]) => {
    if (isDevelopment()) {
      const maskedArgs = args.map(arg =>
        typeof arg === 'object' ? maskSensitiveData(arg) : arg
      );
          }
  },

  /**
   * Log d'erreur (toujours affiché, mais masqué)
   */
  error: (...args: any[]) => {
    const maskedArgs = args.map(arg =>
      typeof arg === 'object' ? maskSensitiveData(arg) : arg
    );
      },

  /**
   * Log de débogage (uniquement en dev)
   */
  debug: (...args: any[]) => {
    if (isDevelopment()) {
      const maskedArgs = args.map(arg =>
        typeof arg === 'object' ? maskSensitiveData(arg) : arg
      );
          }
  },

  /**
   * Log de succès
   */
  success: (message: string, ...args: any[]) => {
    if (isDevelopment()) {
      const maskedArgs = args.map(arg =>
        typeof arg === 'object' ? maskSensitiveData(arg) : arg
      );
          }
  },

  /**
   * Ne JAMAIS utiliser en production - AUCUN masquage (pour debug seulement)
   * ATTENTION: N'utilisez ceci que pour des données NON sensibles
   */
  unsafe: (...args: any[]) => {
    if (isDevelopment()) {
          }
  }
};

/**
 * Raccourci pour le logger sécurisé
 */
export default secureLogger;
