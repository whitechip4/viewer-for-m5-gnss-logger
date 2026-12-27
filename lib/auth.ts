/**
 * Authentication utilities for NextAuth v5
 */

import NextAuth from 'next-auth';
import { argon2id } from '@noble/hashes/argon2';
import { randomBytes, bytesToHex, hexToBytes } from '@noble/hashes/utils';
import type { NextAuthConfig } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';

/**
 * Get unified Argon2id parameters
 */
function getArgon2Params() {
  return {
    m: 65536, // 64 MB memory
    t: 3,     // 3 iterations
    p: 4,     // 4 lanes
    dkLen: 32, // 32-byte output
  };
}

/**
 * Get auth credentials from environment variables
 */
export async function getAuthCredentials(): Promise<{ username: string; hashedPassword: string }> {
  const { getCredentialsWithFallback } = await import('./env-validation');
  return getCredentialsWithFallback();
}

/**
 * Hash a password using Argon2id
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16);
  const params = getArgon2Params();
  const hash = argon2id(password, salt, params);
  return `${bytesToHex(salt)}:${bytesToHex(hash)}`;
}

/**
 * Verify a password against a stored hash
 */
export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  try {
    const [saltHex, hashHex] = storedHash.split(':');
    if (!saltHex || !hashHex) {
      return false;
    }

    const salt = hexToBytes(saltHex);
    const params = getArgon2Params();
    const computedHash = argon2id(password, salt, params);
    const computedHashHex = bytesToHex(computedHash);
    return computedHashHex === hashHex;
  } catch {
    return false;
  }
}

/**
 * Verification result with optional error code
 */
export interface VerificationResult {
  success: boolean;
  errorCode?: 'RATE_LIMITED' | 'INVALID_CREDENTIALS' | 'CONFIG_ERROR';
  resetTime?: number;
  remainingAttempts?: number;
}

/**
 * Extract client IP address from request headers
 */
function extractClientIp(headers: Headers): string | undefined {
  const ipHeaders = [
    'x-vercel-forwarded-for',
    'x-forwarded-for',
    'cf-connecting-ip',
    'x-real-ip',
  ];

  for (const header of ipHeaders) {
    const value = headers.get(header);
    if (value) {
      const ips = value.split(',').map(ip => ip.trim());
      return ips[0];
    }
  }

  return undefined;
}

/**
 * Verify credentials using argon2id password comparison
 */
export async function verifyCredentials(
  username: string,
  password: string,
  headers?: Headers
): Promise<VerificationResult> {
  try {
    const validCredentials = await getAuthCredentials();
    const { checkRateLimit, recordFailedAttempt, clearRateLimit } = await import('./rate-limit');

    const ipAddress = headers ? extractClientIp(headers) : undefined;

    if (ipAddress) {
      const rateLimitResult = checkRateLimit(ipAddress);
      if (!rateLimitResult.allowed) {
        return {
          success: false,
          errorCode: 'RATE_LIMITED',
          resetTime: rateLimitResult.resetTime,
        };
      }
    }

    if (username !== validCredentials.username) {
      if (ipAddress) {
        recordFailedAttempt(ipAddress);
      }
      return { success: false, errorCode: 'INVALID_CREDENTIALS' };
    }

    const isValid = await verifyPassword(password, validCredentials.hashedPassword);

    if (!isValid) {
      if (ipAddress) {
        recordFailedAttempt(ipAddress);
      }
      return { success: false, errorCode: 'INVALID_CREDENTIALS' };
    }

    if (ipAddress) {
      clearRateLimit(ipAddress);
    }

    return { success: true };
  } catch (error) {
    console.error('[AUTH] Error during verification:', error);
    return { success: false, errorCode: 'CONFIG_ERROR' };
  }
}

/**
 * NextAuth configuration for v5
 */
export const authConfig: NextAuthConfig = {
  providers: [
    Credentials({
      credentials: {
        username: { label: 'Username', type: 'text' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, request) {
        if (!credentials?.username || !credentials?.password) {
          return null;
        }

        const result = await verifyCredentials(
          credentials.username as string,
          credentials.password as string,
          request?.headers
        );

        if (result.success) {
          return {
            id: '1',
            name: credentials.username as string,
            email: `${credentials.username}@localhost`,
          };
        }

        if (result.errorCode === 'RATE_LIMITED') {
          throw new Error(`ログイン試行回数が上限に達しました。${Math.ceil(((result.resetTime || 0) - Date.now()) / 60000)}分後に再試行してください。`);
        }

        if (result.errorCode === 'CONFIG_ERROR') {
          throw new Error('認証設定エラーが発生しました。管理者にお問い合わせください。');
        }

        return null;
      },
    }),
  ],
  pages: {
    signIn: '/login',
  },
  session: {
    strategy: 'jwt',
    maxAge: 6 * 60 * 60, // 6 hours
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id: string }).id = token.id as string;
      }
      return session;
    },
  },
  trustHost: true,
};

// Create auth handler for middleware and server components
export const { auth, handlers } = NextAuth(authConfig);
