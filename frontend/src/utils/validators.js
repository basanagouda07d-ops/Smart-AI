// Strict Gmail format validation regex
export const GMAIL_REGEX = /^[a-zA-Z0-9._%+-]+@gmail\.com$/i;

export function isValidGmail(email) {
  if (!email) return false;
  return GMAIL_REGEX.test(email.trim());
}

const COMMON_WEAK_PASSWORDS = new Set([
  'password',
  'password1',
  'password123',
  '123456',
  '12345678',
  '123456789',
  '1234567890',
  'qwerty',
  'qwerty123',
  'admin',
  'admin123',
  'admin2507',
  'letmein',
  'welcome',
  'welcome1',
  'abc123',
  'onion123',
  'agriai123',
  'iloveyou',
  'pass1234',
  'changeme',
  'default'
]);

/**
 * Validates password strength matching backend policy:
 * 8+ chars, uppercase, lowercase, number, non-common.
 */
export function validatePasswordStrength(password, email = '') {
  if (!password || typeof password !== 'string') {
    return { valid: false, error: 'Password is required.' };
  }
  if (password.length < 8) {
    return { valid: false, error: 'Password must be at least 8 characters long.' };
  }
  if (new TextEncoder().encode(password).length > 72) {
    return { valid: false, error: 'Password must not exceed 72 bytes.' };
  }
  const lowered = password.trim().toLowerCase();
  if (COMMON_WEAK_PASSWORDS.has(lowered)) {
    return { valid: false, error: 'This password is too common. Please choose a stronger password.' };
  }
  if (email && email.includes('@')) {
    const local = email.split('@')[0].trim().toLowerCase();
    if (local.length >= 4 && lowered.includes(local)) {
      return { valid: false, error: 'Password cannot contain your email username.' };
    }
  }
  if (!/[a-z]/.test(password)) {
    return { valid: false, error: 'Password must include at least one lowercase letter (a-z).' };
  }
  if (!/[A-Z]/.test(password)) {
    return { valid: false, error: 'Password must include at least one uppercase letter (A-Z).' };
  }
  if (!/[0-9]/.test(password)) {
    return { valid: false, error: 'Password must include at least one number (0-9).' };
  }
  return { valid: true, error: '' };
}
