/**
 * server/otpStore.ts
 * In-memory OTP store with TTL enforcement.
 * Drop-in replaceable with Redis by swapping setOTP/getOTP/deleteOTP.
 */

export interface OTPEntry {
  otp: string;
  doctorId: string;
  attempts: number;
  expiresAt: number; // Unix ms
}

// patientEmail → OTPEntry
const store = new Map<string, OTPEntry>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}, 5 * 60 * 1000);

export function setOTP(email: string, entry: OTPEntry): void {
  store.set(email, entry);
}

export function getOTP(email: string): OTPEntry | undefined {
  const entry = store.get(email);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(email);
    return undefined;
  }
  return entry;
}

export function updateOTP(email: string, updates: Partial<OTPEntry>): void {
  const entry = store.get(email);
  if (entry) store.set(email, { ...entry, ...updates });
}

export function deleteOTP(email: string): void {
  store.delete(email);
}

// In-memory set of revoked access token IDs (jti)
const revokedTokens = new Set<string>();

export function revokeToken(jti: string): void {
  revokedTokens.add(jti);
  // Auto-clean after 11 min (access tokens live 10 min)
  setTimeout(() => revokedTokens.delete(jti), 11 * 60 * 1000);
}

export function isTokenRevoked(jti: string): boolean {
  return revokedTokens.has(jti);
}
