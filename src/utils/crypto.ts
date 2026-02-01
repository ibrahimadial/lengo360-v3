/**
 * Cryptographically secure random generation utilities
 * Replaces Math.random() with crypto.getRandomValues()
 */

/**
 * Generates a cryptographically secure random token
 * @param length - Number of bytes to generate (default: 32)
 * @returns Hexadecimal string of specified length
 */
export function generateSecureToken(length: number = 32): string {
  const array = new Uint8Array(length);
  crypto.getRandomValues(array);
  return Array.from(array, byte => byte.toString(16).padStart(2, '0')).join('');
}

/**
 * Generates a cryptographically secure unique ID
 * @returns Unique ID in format: timestamp-random
 */
export function generateSecureId(): string {
  return `${Date.now()}-${generateSecureToken(16)}`;
}

/**
 * Generates a cryptographically secure session token
 * @param userId - User ID to include in token
 * @returns Session token in format: userId_timestamp_random
 */
export function generateSessionToken(userId: string): string {
  return `${userId}_${Date.now()}_${generateSecureToken(16)}`;
}

/**
 * Generates a cryptographically secure random number between min and max
 * @param min - Minimum value (inclusive)
 * @param max - Maximum value (exclusive)
 * @returns Random number
 */
export function generateSecureRandomNumber(min: number, max: number): number {
  const range = max - min;
  const bytesNeeded = Math.ceil(Math.log2(range) / 8);
  const randomBytes = new Uint8Array(bytesNeeded);
  crypto.getRandomValues(randomBytes);

  let randomNumber = 0;
  for (let i = 0; i < bytesNeeded; i++) {
    randomNumber = randomNumber * 256 + randomBytes[i];
  }

  return min + (randomNumber % range);
}

/**
 * Generates a cryptographically secure OTP code
 * @param length - Length of OTP (default: 6)
 * @returns Numeric OTP string
 */
export function generateSecureOTP(length: number = 6): string {
  const digits = '0123456789';
  let otp = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = generateSecureRandomNumber(0, digits.length);
    otp += digits[randomIndex];
  }

  return otp;
}

/**
 * Generates a cryptographically secure alphanumeric code
 * @param length - Length of code (default: 8)
 * @returns Alphanumeric code
 */
export function generateSecureCode(length: number = 8): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789';
  let code = '';

  for (let i = 0; i < length; i++) {
    const randomIndex = generateSecureRandomNumber(0, chars.length);
    code += chars[randomIndex];
  }

  return code;
}

/**
 * Generates a cryptographically secure password
 * @param length - Length of password (default: 16)
 * @returns Secure password with mixed characters
 */
export function generateSecurePassword(length: number = 16): string {
  const lowercase = 'abcdefghijklmnopqrstuvwxyz';
  const uppercase = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
  const numbers = '0123456789';
  const special = '!@#$%^&*()_+-=[]{}|;:,.<>?';
  const allChars = lowercase + uppercase + numbers + special;

  let password = '';

  // Ensure at least one character from each category
  password += lowercase[generateSecureRandomNumber(0, lowercase.length)];
  password += uppercase[generateSecureRandomNumber(0, uppercase.length)];
  password += numbers[generateSecureRandomNumber(0, numbers.length)];
  password += special[generateSecureRandomNumber(0, special.length)];

  // Fill the rest with random characters
  for (let i = password.length; i < length; i++) {
    password += allChars[generateSecureRandomNumber(0, allChars.length)];
  }

  // Shuffle the password
  return password.split('').sort(() => generateSecureRandomNumber(0, 2) - 1).join('');
}
