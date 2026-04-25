/**
 * src/lib/api.ts
 * Typed REST client — wraps all fetch calls to the backend.
 * Mirrors the function signatures that were in db.ts so the
 * rest of the codebase stays untouched.
 */

import type { User, Prescription, PrescriptionStatus } from '@/types';

const BASE = '/api'; // Vite proxies /api → http://localhost:3001

// ── Generic fetch helper ─────────────────────────────────────────

async function request<T>(
  path: string,
  opts?: RequestInit
): Promise<T> {
  const res = await fetch(`${BASE}${path}`, {
    headers: { 'Content-Type': 'application/json' },
    ...opts,
  });
  
  const text = await res.text();
  let json;
  try {
    json = JSON.parse(text);
  } catch (err) {
    throw new Error(`API returned invalid JSON (Status: ${res.status}): "${text}"`);
  }
  
  if (!json.ok) throw new Error(json.error || `API error ${res.status}`);
  return json as T;
}

// ── Types from backend (adapted to frontend User / Prescription) ──

interface ApiUser {
  id: string;
  role: 'doctor' | 'patient';
  name: string;
  email: string;
  phone: string;
  aadhaarNumber?: string;
  licenseNumber?: string;
  hospitalName?: string;
  createdAt: string;
}

interface ApiPrescription {
  id: string;
  doctorId: string;
  doctorName: string;
  hospitalName: string;
  patientId: string;
  patientName: string;
  patientAadhaar: string;
  diagnosis: string;
  medicines: { name: string; dosage: string; frequency: string; duration: string }[];
  instructions: string;
  remarks: string;
  createdAt: string;
}

// ── Prescription status (computed client-side) ────────────────────

export function computePrescriptionStatus(rx: ApiPrescription): PrescriptionStatus {
  const created = new Date(rx.createdAt).getTime();
  const now = Date.now();
  let maxDays = 0;
  for (const med of rx.medicines) {
    const dur = med.duration.toLowerCase();
    const num = parseInt(dur) || 0;
    if (dur.includes('week')) maxDays = Math.max(maxDays, num * 7);
    else if (dur.includes('month')) maxDays = Math.max(maxDays, num * 30);
    else maxDays = Math.max(maxDays, num);
  }
  if (maxDays === 0) return 'active';
  const elapsed = (now - created) / (1000 * 60 * 60 * 24);
  return elapsed > maxDays ? 'completed' : 'active';
}

function adaptPrescription(rx: ApiPrescription): Prescription {
  return { ...rx, status: computePrescriptionStatus(rx) };
}

function adaptUser(u: ApiUser): User {
  return u as User;
}

// ── Auth ─────────────────────────────────────────────────────────

export interface RegisterData {
  role: 'doctor' | 'patient';
  name: string;
  email: string;
  phone: string;
  password: string;
  aadhaarNumber?: string;
  licenseNumber?: string;
  hospitalName?: string;
}

export async function registerUser(data: RegisterData): Promise<User> {
  const res = await request<{ ok: true; user: ApiUser }>('/auth/register', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return adaptUser(res.user);
}

export async function loginUser(email: string, password: string): Promise<User> {
  const res = await request<{ ok: true; user: ApiUser }>('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });
  return adaptUser(res.user);
}

export async function getUserById(id: string): Promise<User | null> {
  try {
    const res = await request<{ ok: true; user: ApiUser }>(`/auth/user/${id}`);
    return adaptUser(res.user);
  } catch {
    return null;
  }
}

export async function changePassword(
  userId: string,
  currentPassword: string,
  newPassword: string
): Promise<void> {
  await request<{ ok: true }>('/auth/change-password', {
    method: 'POST',
    body: JSON.stringify({ userId, currentPassword, newPassword }),
  });
}

export async function updateContact(
  userId: string,
  email: string,
  phone: string
): Promise<User> {
  const res = await request<{ ok: true; user: ApiUser }>('/auth/update-contact', {
    method: 'POST',
    body: JSON.stringify({ userId, email, phone }),
  });
  return adaptUser(res.user);
}

// ── Session (stored in localStorage like before) ─────────────────

const SESSION_KEY = 'medscript_session';

export function saveSession(userId: string): void {
  localStorage.setItem(SESSION_KEY, userId);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export async function getSessionUser(): Promise<User | null> {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;
  return getUserById(id);
}

// ── Seeding (noop — server does it on start) ──────────────────────

export async function seedDemoData(): Promise<void> {
  // Seeding happens on the server automatically at startup.
  return;
}

// ── Patient queries ───────────────────────────────────────────────

export async function findPatientByAadhaar(aadhaar: string): Promise<User | null> {
  try {
    const encoded = encodeURIComponent(aadhaar.replace(/\s/g, ''));
    const res = await request<{ ok: true; patient: ApiUser }>(`/patients/aadhaar/${encoded}`);
    return adaptUser(res.patient);
  } catch {
    return null;
  }
}

export async function searchPatientsByName(query: string): Promise<User[]> {
  try {
    const encoded = encodeURIComponent(query);
    const res = await request<{ ok: true; patients: ApiUser[] }>(`/patients/search?q=${encoded}`);
    return res.patients.map(adaptUser);
  } catch {
    return [];
  }
}

// ── Doctor: patient list ──────────────────────────────────────────

export interface PatientWithStats {
  patient: User;
  prescriptionCount: number;
  lastVisit: string;
}

export async function getPatientsByDoctor(doctorId: string): Promise<PatientWithStats[]> {
  const prescriptions = await getPrescriptionsByDoctor(doctorId);
  const map = new Map<string, { patient: User; count: number; lastVisit: string }>();
  for (const rx of prescriptions) {
    const existing = map.get(rx.patientId);
    if (!existing) {
      // Build a User object from prescription data (avoid extra fetch)
      const patient: User = {
        id: rx.patientId,
        role: 'patient',
        name: rx.patientName,
        email: '',
        phone: '',
        aadhaarNumber: rx.patientAadhaar,
      };
      map.set(rx.patientId, { patient, count: 1, lastVisit: rx.createdAt });
    } else {
      const isNewer = new Date(rx.createdAt) > new Date(existing.lastVisit);
      map.set(rx.patientId, {
        ...existing,
        count: existing.count + 1,
        lastVisit: isNewer ? rx.createdAt : existing.lastVisit,
      });
    }
  }
  return Array.from(map.values())
    .map((v) => ({ patient: v.patient, prescriptionCount: v.count, lastVisit: v.lastVisit }))
    .sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());
}

export async function getPrescriptionsForPatientByDoctor(
  doctorId: string,
  patientId: string
): Promise<Prescription[]> {
  const all = await getPrescriptionsByDoctor(doctorId);
  return all.filter((rx) => rx.patientId === patientId);
}

// ── Prescriptions ─────────────────────────────────────────────────

export interface CreatePrescriptionData {
  doctorId: string;
  doctorName: string;
  hospitalName: string;
  patientId: string;
  patientName: string;
  patientAadhaar: string;
  diagnosis: string;
  medicines: { name: string; dosage: string; frequency: string; duration: string }[];
  instructions: string;
  remarks: string;
}

export async function createPrescription(data: CreatePrescriptionData): Promise<Prescription> {
  const res = await request<{ ok: true; prescription: ApiPrescription }>('/prescriptions', {
    method: 'POST',
    body: JSON.stringify(data),
  });
  return adaptPrescription(res.prescription);
}

export async function getPrescriptionsByDoctor(doctorId: string): Promise<Prescription[]> {
  const res = await request<{ ok: true; prescriptions: ApiPrescription[] }>(
    `/prescriptions/doctor/${doctorId}`
  );
  return res.prescriptions.map(adaptPrescription);
}

export async function getPrescriptionsByPatient(patientId: string): Promise<Prescription[]> {
  const res = await request<{ ok: true; prescriptions: ApiPrescription[] }>(
    `/prescriptions/patient/${patientId}`
  );
  return res.prescriptions.map(adaptPrescription);
}

export async function getPrescriptionById(id: string): Promise<Prescription | null> {
  try {
    const res = await request<{ ok: true; prescription: ApiPrescription }>(
      `/prescriptions/${id}`
    );
    return adaptPrescription(res.prescription);
  } catch {
    return null;
  }
}

// ── Patient health summary (computed client-side from prescriptions) ─

export interface PatientHealthSummary {
  totalPrescriptions: number;
  totalMedicines: number;
  activeMedicines: { name: string; dosage: string; frequency: string; prescribedOn: string; doctor: string }[];
  completedMedicines: { name: string; dosage: string; duration: string; prescribedOn: string; doctor: string }[];
  diagnoses: { diagnosis: string; date: string; doctor: string; status: PrescriptionStatus }[];
  treatingDoctors: { name: string; hospital: string; prescriptionCount: number; lastVisit: string; remarks: string[] }[];
  firstVisit: string | null;
  lastVisit: string | null;
  narrativeSummary: string;
}

export async function generatePatientSummary(patientId: string): Promise<PatientHealthSummary> {
  const prescriptions = await getPrescriptionsByPatient(patientId);

  const totalPrescriptions = prescriptions.length;

  const diagnoses = prescriptions.map((rx) => ({
    diagnosis: rx.diagnosis,
    date: rx.createdAt,
    doctor: rx.doctorName,
    status: rx.status ?? ('active' as PrescriptionStatus),
  }));

  const activeMedicines: PatientHealthSummary['activeMedicines'] = [];
  const completedMedicines: PatientHealthSummary['completedMedicines'] = [];

  for (const rx of prescriptions) {
    for (const med of rx.medicines) {
      if (rx.status === 'active') {
        activeMedicines.push({
          name: med.name,
          dosage: med.dosage,
          frequency: med.frequency,
          prescribedOn: rx.createdAt,
          doctor: rx.doctorName,
        });
      } else {
        completedMedicines.push({
          name: med.name,
          dosage: med.dosage,
          duration: med.duration,
          prescribedOn: rx.createdAt,
          doctor: rx.doctorName,
        });
      }
    }
  }

  const totalMedicines = activeMedicines.length + completedMedicines.length;

  const doctorMap = new Map<string, { name: string; hospital: string; count: number; lastVisit: string; remarks: string[] }>();
  for (const rx of prescriptions) {
    const existing = doctorMap.get(rx.doctorId);
    const rxRemarks = rx.remarks ? [rx.remarks] : [];
    if (!existing || new Date(rx.createdAt) > new Date(existing.lastVisit)) {
      doctorMap.set(rx.doctorId, {
        name: rx.doctorName,
        hospital: rx.hospitalName,
        count: (existing?.count || 0) + 1,
        lastVisit: rx.createdAt,
        remarks: existing ? [...existing.remarks, ...rxRemarks] : rxRemarks,
      });
    } else {
      doctorMap.set(rx.doctorId, { 
        ...existing, 
        count: existing.count + 1,
        remarks: [...existing.remarks, ...rxRemarks],
      });
    }
  }

  const treatingDoctors = Array.from(doctorMap.values())
    .map((d) => ({ name: d.name, hospital: d.hospital, prescriptionCount: d.count, lastVisit: d.lastVisit, remarks: Array.from(new Set(d.remarks)).filter(Boolean) }))
    .sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());

  const firstVisit = prescriptions.length > 0 ? prescriptions[prescriptions.length - 1].createdAt : null;
  const lastVisit = prescriptions.length > 0 ? prescriptions[0].createdAt : null;

  const narrativeSummary = buildNarrative({
    totalPrescriptions, activeMedicines, completedMedicines,
    diagnoses, treatingDoctors, firstVisit, lastVisit,
  });

  return {
    totalPrescriptions, totalMedicines, activeMedicines,
    completedMedicines, diagnoses, treatingDoctors,
    firstVisit, lastVisit, narrativeSummary,
  };
}

function buildNarrative(data: {
  totalPrescriptions: number;
  activeMedicines: PatientHealthSummary['activeMedicines'];
  completedMedicines: PatientHealthSummary['completedMedicines'];
  diagnoses: PatientHealthSummary['diagnoses'];
  treatingDoctors: PatientHealthSummary['treatingDoctors'];
  firstVisit: string | null;
  lastVisit: string | null;
}): string {
  if (data.totalPrescriptions === 0) {
    return 'No medical history recorded yet. Prescriptions issued by your doctors will generate a health summary here.';
  }
  const parts: string[] = [];
  const uniqueDiagnoses = [...new Set(data.diagnoses.map((d) => d.diagnosis))];
  const doctorCount = data.treatingDoctors.length;
  parts.push(
    `Patient has ${data.totalPrescriptions} prescription${data.totalPrescriptions > 1 ? 's' : ''} on record from ${doctorCount} doctor${doctorCount > 1 ? 's' : ''}.`
  );
  if (uniqueDiagnoses.length > 0) {
    parts.push(`Diagnosed conditions include: ${uniqueDiagnoses.join(', ')}.`);
  }
  const activeCount = data.activeMedicines.length;
  if (activeCount > 0) {
    const names = data.activeMedicines.map((m) => m.name).slice(0, 4);
    const more = activeCount > 4 ? ` and ${activeCount - 4} more` : '';
    parts.push(`Currently on ${activeCount} active medication${activeCount > 1 ? 's' : ''}: ${names.join(', ')}${more}.`);
  } else {
    parts.push('No active medications at this time.');
  }
  const completedCount = data.completedMedicines.length;
  if (completedCount > 0) {
    parts.push(`${completedCount} medication${completedCount > 1 ? 's have' : ' has'} been completed in past treatments.`);
  }
  if (data.firstVisit && data.lastVisit) {
    const diff = Math.round(
      (new Date(data.lastVisit).getTime() - new Date(data.firstVisit).getTime()) / 86400000
    );
    if (diff > 0) parts.push(`Treatment history spans ${diff} day${diff > 1 ? 's' : ''}.`);
  }
  return parts.join(' ');
}
