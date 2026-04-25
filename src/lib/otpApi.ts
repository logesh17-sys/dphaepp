/**
 * src/lib/otpApi.ts
 * Typed fetch helpers for all OTP-gated endpoints.
 */

const BASE = '/api';

async function request<T>(
  path: string,
  opts?: RequestInit,
  accessToken?: string,
): Promise<T> {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 15000); // 15s timeout

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (accessToken) {
    headers['Authorization'] = `Bearer ${accessToken}`;
  }
  
  try {
    const res = await fetch(`${BASE}${path}`, { 
      headers, 
      ...opts,
      signal: controller.signal 
    });
    clearTimeout(timeoutId);
    
    const json = await res.json();
    if (!json.ok) throw new Error(json.error ?? `API error ${res.status}`);
    return json as T;
  } catch (err: any) {
    clearTimeout(timeoutId);
    if (err.name === 'AbortError') {
      throw new Error('Request timed out. Please check your connection or server status.');
    }
    throw err;
  }
}

// Step 1 — Check patient phone
export async function checkPatientPhone(
  phone: string,
  doctorId: string,
): Promise<{ name: string; maskedPhone: string }> {
  const res = await request<{ ok: true; name: string; maskedPhone: string }>('/patients/check-phone', {
    method: 'POST',
    body: JSON.stringify({ phone, doctorId }),
  });
  return { name: res.name, maskedPhone: res.maskedPhone };
}

// Step 2 — Generate + send OTP
export interface GenerateOTPResult {
  sent: boolean;
  expiresAt: number;
  devMode?: boolean;
  devOtp?: string;
  message?: string;
  status?: string;
}
export async function generateOTP(
  phone: string,
  doctorId: string,
): Promise<GenerateOTPResult> {
  const res = await request<{ ok: true } & GenerateOTPResult>('/otp/send', {
    method: 'POST',
    body: JSON.stringify({ phone, doctorId }),
  });
  return res;
}

// Step 3 — Verify OTP
export interface VerifyOTPResult {
  accessToken: string;
  expiresIn: number; // seconds
}
export async function verifyOTP(
  phone: string,
  otp: string,
  doctorId: string,
): Promise<VerifyOTPResult> {
  const res = await request<{ ok: true } & VerifyOTPResult>('/otp/verify', {
    method: 'POST',
    body: JSON.stringify({ phone, otp, doctorId }),
  });
  return { accessToken: res.accessToken, expiresIn: res.expiresIn };
}

// Step 4 — Fetch patient profile
export interface OTPPatientPrescription {
  id: string;
  diagnosis: string;
  medicines: { name: string; dosage: string; frequency: string; duration: string }[];
  instructions: string;
  createdAt: string;
  doctorName: string;
  hospitalName: string;
}

export interface OTPPatientProfile {
  id: string;
  name: string;
  email: string;
  phone: string;
  aadhaarNumber: string | null;
}

export async function fetchPatientProfile(accessToken: string): Promise<{
  patient: OTPPatientProfile;
  prescriptions: OTPPatientPrescription[];
}> {
  const res = await request<{
    ok: true;
    patient: OTPPatientProfile;
    prescriptions: OTPPatientPrescription[];
  }>('/patients/profile', { method: 'GET' }, accessToken);
  return { patient: res.patient, prescriptions: res.prescriptions };
}

// Revoke access token
export async function revokeOTPAccess(jti: string): Promise<void> {
  await fetch(`${BASE}/otp/revoke`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ jti }),
  });
}

// Extract jti from a JWT without verifying (client-side only — server verifies)
export function extractJti(token: string): string | null {
  try {
    const payload = JSON.parse(atob(token.split('.')[1]));
    return payload.jti ?? null;
  } catch {
    return null;
  }
}
