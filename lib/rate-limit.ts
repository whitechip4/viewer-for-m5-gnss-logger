/**
 * Simple in-memory rate limiting for development and Edge Runtime
 * For production on Cloudflare, consider using Cloudflare Workers KV or D1
 */

interface RateLimitEntry {
  count: number;
  resetTime: number;
}

const rateLimitStore = new Map<string, RateLimitEntry>();

/**
 * Rate limit configuration
 */
export const RATE_LIMIT_CONFIG = {
  // Maximum number of failed attempts allowed
  maxAttempts: 10,
  // Time window in milliseconds (5 minutes)
  windowMs: 5 * 60 * 1000,
  // Block duration in milliseconds (3 minutes)
  blockDurationMs: 3 * 60 * 1000,
} as const;

/**
 * Check if a request should be rate limited
 * @param identifier - Unique identifier (e.g., IP address)
 * @returns Object with { allowed: boolean, resetTime?: number }
 */
export function checkRateLimit(identifier: string): {
  allowed: boolean;
  resetTime?: number;
  remainingAttempts?: number;
} {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  // No previous attempts - allow
  if (!entry) {
    return { allowed: true, remainingAttempts: RATE_LIMIT_CONFIG.maxAttempts - 1 };
  }

  // Check if the block period has expired
  if (entry.resetTime < now) {
    rateLimitStore.delete(identifier);
    return { allowed: true, remainingAttempts: RATE_LIMIT_CONFIG.maxAttempts - 1 };
  }

  // Still within block period - deny
  if (entry.count >= RATE_LIMIT_CONFIG.maxAttempts) {
    return {
      allowed: false,
      resetTime: entry.resetTime,
      remainingAttempts: 0,
    };
  }

  // Increment count but still within limit
  return { allowed: true, remainingAttempts: RATE_LIMIT_CONFIG.maxAttempts - entry.count - 1 };
}

/**
 * Record a failed login attempt
 * @param identifier - Unique identifier (e.g., IP address)
 */
export function recordFailedAttempt(identifier: string): void {
  const now = Date.now();
  const entry = rateLimitStore.get(identifier);

  if (entry) {
    // Increment count if within window
    if (entry.resetTime > now) {
      rateLimitStore.set(identifier, {
        count: entry.count + 1,
        resetTime: entry.resetTime,
      });
    } else {
      // Reset window and start fresh
      rateLimitStore.set(identifier, {
        count: 1,
        resetTime: now + RATE_LIMIT_CONFIG.windowMs,
      });
    }
  } else {
    // First failed attempt
    rateLimitStore.set(identifier, {
      count: 1,
      resetTime: now + RATE_LIMIT_CONFIG.windowMs,
    });
  }

  // If limit reached, extend block duration
  const currentEntry = rateLimitStore.get(identifier);
  if (currentEntry && currentEntry.count >= RATE_LIMIT_CONFIG.maxAttempts) {
    rateLimitStore.set(identifier, {
      count: currentEntry.count,
      resetTime: now + RATE_LIMIT_CONFIG.blockDurationMs,
    });
  }
}

/**
 * Clear rate limit for an identifier (e.g., after successful login)
 * @param identifier - Unique identifier (e.g., IP address)
 */
export function clearRateLimit(identifier: string): void {
  rateLimitStore.delete(identifier);
}

/**
 * Clean up expired entries (call periodically to prevent memory leaks)
 */
export function cleanupExpiredEntries(): void {
  const now = Date.now();
  for (const [key, entry] of rateLimitStore.entries()) {
    if (entry.resetTime < now) {
      rateLimitStore.delete(key);
    }
  }
}

// Clean up expired entries every 10 minutes
if (typeof setInterval !== 'undefined') {
  setInterval(cleanupExpiredEntries, 10 * 60 * 1000);
}
