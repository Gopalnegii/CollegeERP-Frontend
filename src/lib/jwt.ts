export interface JwtPayload {
  exp?: number;
  iat?: number;
  nbf?: number;
  sub?: string;
  email?: string;
  role?: string | string[];
  [key: string]: unknown;
}

/**
 * Safely decodes the payload of a JWT without verifying the signature.
 * Handles base64url encoding and padding.
 */
export function decodeJwtPayload(token: string): JwtPayload | null {
  try {
    const parts = token.split('.');
    if (parts.length < 2 || !parts[1]) return null;

    const base64Url = parts[1];
    const base64 = base64Url.replace(/-/g, '+').replace(/_/g, '/');
    const padded = base64.padEnd(base64.length + ((4 - (base64.length % 4)) % 4), '=');
    const json = atob(padded);
    return JSON.parse(json) as JwtPayload;
  } catch {
    return null;
  }
}

/**
 * Extracts expiration timestamp in milliseconds from a JWT.
 * Falls back to 5 minutes from now (backend default) if `exp` is missing.
 */
export function getJwtExpiryMs(token: string, fallbackMinutes = 5): number {
  const payload = decodeJwtPayload(token);
  if (payload?.exp && typeof payload.exp === 'number') {
    return payload.exp * 1000;
  }
  return Date.now() + fallbackMinutes * 60 * 1000;
}

export function getRemainingSeconds(expiresAtMs: number, nowMs = Date.now()): number {
  return Math.max(0, Math.floor((expiresAtMs - nowMs) / 1000));
}

export function formatCountdown(totalSeconds: number): string {
  const clamped = Math.max(0, Math.floor(totalSeconds));
  const mins = Math.floor(clamped / 60);
  const secs = clamped % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}
