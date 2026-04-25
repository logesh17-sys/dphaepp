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

// patientPhone → OTPEntry
const store = new Map<string, OTPEntry>();

// Clean up expired entries every 5 minutes
setInterval(() => {
  const now = Date.now();
  for (const [key, entry] of store.entries()) {
    if (entry.expiresAt <= now) store.delete(key);
  }
}, 5 * 60 * 1000);

export function setOTP(phone: string, entry: OTPEntry): void {
  store.set(phone, entry);
}

export function getOTP(phone: string): OTPEntry | undefined {
  const entry = store.get(phone);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    store.delete(phone);
    return undefined;
  }
  return entry;
}

export function updateOTP(phone: string, updates: Partial<OTPEntry>): void {
  const entry = store.get(phone);
  if (entry) store.set(phone, { ...entry, ...updates });
}

export function deleteOTP(phone: string): void {
  store.delete(phone);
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
