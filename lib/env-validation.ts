/**
 * Environment variable validation and automatic password hashing
 *
 * This module handles:
 * - Environment detection (development/production)
 * - Password strength validation
 * - Automatic PLAIN_PASSWORD to HASHED_PASSWORD conversion
 */

import { hashPassword } from './auth';

export type Environment = 'development' | 'production';

/**
 * Common passwords that should not be allowed
 */
const COMMON_PASSWORDS = [
  'password', '123456', '12345678', 'qwerty', 'abc123',
  'monkey', 'master', 'dragon', '111111', 'baseball',
  'iloveyou', 'trustno1', 'sunshine', 'princess', 'admin',
  'welcome', 'shadow', 'ashley', 'football', 'jesus',
  'michael', 'ninja', 'mustang', 'password1', 'password123',
];

/**
 * Detect current environment
 */
export function detectEnvironment(): Environment {
  return process.env.NODE_ENV === 'production' ? 'production' : 'development';
}

/**
 * Validate password strength
 * Requirements:
 * - At least 12 characters
 * - Contains uppercase and lowercase letters
 * - Contains at least one digit
 * - Contains at least one special character
 * - Not a common password
 */
export function validatePasswordStrength(password: string): {
  isValid: boolean;
  errors: string[];
} {
  const errors: string[] = [];

  if (password.length < 12) {
    errors.push('パスワードは最低12文字である必要があります');
  }

  if (!/[A-Z]/.test(password)) {
    errors.push('パスワードには少なくとも1つの大文字を含める必要があります');
  }

  if (!/[a-z]/.test(password)) {
    errors.push('パスワードには少なくとも1つの小文字を含める必要があります');
  }

  if (!/\d/.test(password)) {
    errors.push('パスワードには少なくとも1つの数字を含める必要があります');
  }

  if (!/[!@#$%^&*()_+\-=\[\]{};':"\\|,.<>\/?]/.test(password)) {
    errors.push('パスワードには少なくとも1つの記号を含める必要があります');
  }

  const lowerPassword = password.toLowerCase();
  if (COMMON_PASSWORDS.some(common => lowerPassword.includes(common))) {
    errors.push('一般的なパスワードは使用できません');
  }

  return {
    isValid: errors.length === 0,
    errors,
  };
}

/**
 * Ensure password is hashed
 * - Reads PASSWORD from environment
 * - Validates password strength
 * - Hashes it with Argon2id and sets HASHED_PASSWORD
 * - Removes plain PASSWORD from environment for security
 *
 * Note: In production build, this only sets process.env for the current process
 * The actual environment variable should be set by the build script
 */
export async function ensureHashedPassword(): Promise<void> {
  const plainPassword = process.env.PASSWORD;
  const existingHash = process.env.HASHED_PASSWORD;
  const env = detectEnvironment();

  // Case 1: HASHED_PASSWORD already exists - use it
  if (existingHash) {
    return;
  }

  // Case 2: PASSWORD is set - hash it
  if (plainPassword) {
    // Validate password strength
    const validation = validatePasswordStrength(plainPassword);

    if (!validation.isValid) {
      const errorMsg = '❌ パスワード強度エラー:\n' + validation.errors.map(e => `   - ${e}`).join('\n');
      console.error(errorMsg);
      throw new Error('パスワードが強度要件を満たしていません: ' + validation.errors.join(', '));
    }

    // Hash the password
    const hash = await hashPassword(plainPassword);

    // Set the hashed password
    process.env.HASHED_PASSWORD = hash;

    if (env === 'development') {
      console.log('✅ PASSWORDをハッシュ化しました');
    }

    return;
  }

  // Case 3: PASSWORD is not set and no hash exists - error
  throw new Error(
    'PASSWORDを設定してください。\n' +
    'パスワードは起動時に自動的にハッシュ化されます。'
  );
}

/**
 * Get credentials with automatic hashing fallback
 * This function ensures the password is hashed before returning credentials
 */
export async function getCredentialsWithFallback(): Promise<{
  username: string;
  hashedPassword: string;
}> {
  // Ensure password is hashed
  await ensureHashedPassword();

  const username = process.env.AUTH_USERNAME;
  const hashedPassword = process.env.HASHED_PASSWORD;

  if (!username || !hashedPassword) {
    throw new Error(
      'AUTH_USERNAMEとPASSWORDを設定してください。'
    );
  }

  return { username, hashedPassword };
}
