import { User, Prescription, PrescriptionStatus, UserRole } from '@/types';

// ── Keys ───────────────────────────────────────────────────────────────
const USERS_KEY = 'medscript_users';
const PRESCRIPTIONS_KEY = 'medscript_prescriptions';
const SEEDED_KEY = 'medscript_seeded';
const SESSION_KEY = 'medscript_session';

// ── Helpers ────────────────────────────────────────────────────────────

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

async function hashPassword(password: string): Promise<string> {
  const encoder = new TextEncoder();
  const data = encoder.encode(password + 'medscript_salt_2026');
  const hashBuffer = await crypto.subtle.digest('SHA-256', data);
  const hashArray = Array.from(new Uint8Array(hashBuffer));
  return hashArray.map((b) => b.toString(16).padStart(2, '0')).join('');
}

/**
 * Compute status from the medicines' durations.
 * If the longest medicine duration has elapsed since createdAt, status = 'completed'.
 */
export function computePrescriptionStatus(rx: Prescription): PrescriptionStatus {
  const created = new Date(rx.createdAt).getTime();
  const now = Date.now();

  // Parse the max duration from medicines (look for number + "days"/"weeks"/"months")
  let maxDays = 0;
  for (const med of rx.medicines) {
    const dur = med.duration.toLowerCase();
    const num = parseInt(dur) || 0;
    if (dur.includes('week')) maxDays = Math.max(maxDays, num * 7);
    else if (dur.includes('month')) maxDays = Math.max(maxDays, num * 30);
    else maxDays = Math.max(maxDays, num); // assume days
  }

  if (maxDays === 0) return 'active'; // can't determine, assume active
  const elapsed = (now - created) / (1000 * 60 * 60 * 24);
  return elapsed > maxDays ? 'completed' : 'active';
}

// ── Storage read/write ─────────────────────────────────────────────────

interface StoredUser extends User {
  passwordHash: string;
}

function getUsers(): StoredUser[] {
  try {
    return JSON.parse(localStorage.getItem(USERS_KEY) || '[]');
  } catch {
    return [];
  }
}

function saveUsers(users: StoredUser[]): void {
  localStorage.setItem(USERS_KEY, JSON.stringify(users));
}

function getPrescriptions(): Prescription[] {
  try {
    return JSON.parse(localStorage.getItem(PRESCRIPTIONS_KEY) || '[]');
  } catch {
    return [];
  }
}

function savePrescriptions(prescriptions: Prescription[]): void {
  localStorage.setItem(PRESCRIPTIONS_KEY, JSON.stringify(prescriptions));
}

/** Strip passwordHash before returning a user to the UI */
function sanitizeUser(stored: StoredUser): User {
  const { passwordHash, ...user } = stored;
  return user;
}

// ── Auth ────────────────────────────────────────────────────────────────

export interface RegisterData {
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  password: string;
  aadhaarNumber?: string;
  licenseNumber?: string;
  hospitalName?: string;
}

export async function registerUser(data: RegisterData): Promise<User> {
  const users = getUsers();

  if (users.find((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }

  if (data.role === 'patient' && data.aadhaarNumber) {
    const normalized = data.aadhaarNumber.replace(/\s/g, '');
    if (users.find((u) => u.aadhaarNumber?.replace(/\s/g, '') === normalized)) {
      throw new Error('An account with this Aadhaar number already exists.');
    }
  }

  const hash = await hashPassword(data.password);

  const stored: StoredUser = {
    id: generateId(data.role === 'doctor' ? 'doc' : 'pat'),
    role: data.role,
    name: data.name,
    email: data.email,
    phone: data.phone,
    passwordHash: hash,
    ...(data.aadhaarNumber ? { aadhaarNumber: data.aadhaarNumber } : {}),
    ...(data.licenseNumber ? { licenseNumber: data.licenseNumber } : {}),
    ...(data.hospitalName ? { hospitalName: data.hospitalName } : {}),
  };

  users.push(stored);
  saveUsers(users);
  return sanitizeUser(stored);
}

export async function loginUser(email: string, password: string): Promise<User> {
  const users = getUsers();
  const user = users.find((u) => u.email.toLowerCase() === email.toLowerCase());

  if (!user) throw new Error('No account found with this email address.');

  const hash = await hashPassword(password);
  if (hash !== user.passwordHash) throw new Error('Invalid password. Please try again.');

  return sanitizeUser(user);
}

export async function changePassword(userId: string, currentPassword: string, newPassword: string): Promise<void> {
  const users = getUsers();
  const user = users.find((u) => u.id === userId);

  if (!user) throw new Error('User not found.');

  const currentHash = await hashPassword(currentPassword);
  if (currentHash !== user.passwordHash) throw new Error('Current password is incorrect.');

  user.passwordHash = await hashPassword(newPassword);
  saveUsers(users);
}

// ── Session ─────────────────────────────────────────────────────────────

export function saveSession(userId: string): void {
  localStorage.setItem(SESSION_KEY, userId);
}

export function clearSession(): void {
  localStorage.removeItem(SESSION_KEY);
}

export function getSessionUser(): User | null {
  const id = localStorage.getItem(SESSION_KEY);
  if (!id) return null;

  const users = getUsers();
  const user = users.find((u) => u.id === id);
  return user ? sanitizeUser(user) : null;
}

// ── User queries ────────────────────────────────────────────────────────

export function getUserById(id: string): User | null {
  const users = getUsers();
  const user = users.find((u) => u.id === id);
  return user ? sanitizeUser(user) : null;
}

export function findPatientByAadhaar(aadhaar: string): User | null {
  const normalized = aadhaar.replace(/\s/g, '');
  const users = getUsers();
  const user = users.find(
    (u) => u.role === 'patient' && u.aadhaarNumber?.replace(/\s/g, '') === normalized
  );
  return user ? sanitizeUser(user) : null;
}

export function searchPatientsByName(query: string): User[] {
  if (!query.trim()) return [];
  const lower = query.toLowerCase();
  const users = getUsers();
  return users
    .filter((u) => u.role === 'patient' && u.name.toLowerCase().includes(lower))
    .map(sanitizeUser);
}

/** Get unique patients a doctor has prescribed to */
export function getPatientsByDoctor(doctorId: string): Array<{
  patient: User;
  prescriptionCount: number;
  lastVisit: string;
}> {
  const prescriptions = getPrescriptions().filter((p) => p.doctorId === doctorId);
  const patientMap = new Map<string, { count: number; lastVisit: string }>();

  for (const rx of prescriptions) {
    const existing = patientMap.get(rx.patientId);
    if (!existing || new Date(rx.createdAt) > new Date(existing.lastVisit)) {
      patientMap.set(rx.patientId, {
        count: (existing?.count || 0) + 1,
        lastVisit: rx.createdAt,
      });
    } else {
      patientMap.set(rx.patientId, { ...existing, count: existing.count + 1 });
    }
  }

  const results: Array<{ patient: User; prescriptionCount: number; lastVisit: string }> = [];
  for (const [patientId, data] of patientMap) {
    const patient = getUserById(patientId);
    if (patient) {
      results.push({
        patient,
        prescriptionCount: data.count,
        lastVisit: data.lastVisit,
      });
    }
  }

  return results.sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());
}

// ── Prescriptions ───────────────────────────────────────────────────────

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
}

export function createPrescription(data: CreatePrescriptionData): Prescription {
  const prescriptions = getPrescriptions();

  const prescription: Prescription = {
    id: generateId('rx'),
    ...data,
    createdAt: new Date().toISOString(),
    status: 'active',
  };

  prescriptions.push(prescription);
  savePrescriptions(prescriptions);
  return prescription;
}

export function getPrescriptionsByDoctor(doctorId: string): Prescription[] {
  return getPrescriptions()
    .filter((p) => p.doctorId === doctorId)
    .map((p) => ({ ...p, status: computePrescriptionStatus(p) }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPrescriptionsByPatient(patientId: string): Prescription[] {
  return getPrescriptions()
    .filter((p) => p.patientId === patientId)
    .map((p) => ({ ...p, status: computePrescriptionStatus(p) }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPrescriptionById(id: string): Prescription | null {
  const rx = getPrescriptions().find((p) => p.id === id);
  if (!rx) return null;
  return { ...rx, status: computePrescriptionStatus(rx) };
}

export function getPrescriptionsForPatientByDoctor(doctorId: string, patientId: string): Prescription[] {
  return getPrescriptions()
    .filter((p) => p.doctorId === doctorId && p.patientId === patientId)
    .map((p) => ({ ...p, status: computePrescriptionStatus(p) }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// ── Patient Health Summary ──────────────────────────────────────────────

export interface PatientHealthSummary {
  totalPrescriptions: number;
  totalMedicines: number;
  activeMedicines: { name: string; dosage: string; frequency: string; prescribedOn: string; doctor: string }[];
  completedMedicines: { name: string; dosage: string; duration: string; prescribedOn: string; doctor: string }[];
  diagnoses: { diagnosis: string; date: string; doctor: string; status: PrescriptionStatus }[];
  treatingDoctors: { name: string; hospital: string; prescriptionCount: number; lastVisit: string }[];
  firstVisit: string | null;
  lastVisit: string | null;
  narrativeSummary: string;
}

export function generatePatientSummary(patientId: string): PatientHealthSummary {
  const prescriptions = getPrescriptions()
    .filter((p) => p.patientId === patientId)
    .map((p) => ({ ...p, status: computePrescriptionStatus(p) }))
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());

  const totalPrescriptions = prescriptions.length;

  // All diagnoses
  const diagnoses = prescriptions.map((rx) => ({
    diagnosis: rx.diagnosis,
    date: rx.createdAt,
    doctor: rx.doctorName,
    status: rx.status || ('completed' as PrescriptionStatus),
  }));

  // Active medicines (from active prescriptions)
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

  // Treating doctors
  const doctorMap = new Map<string, { name: string; hospital: string; count: number; lastVisit: string }>();
  for (const rx of prescriptions) {
    const existing = doctorMap.get(rx.doctorId);
    if (!existing || new Date(rx.createdAt) > new Date(existing.lastVisit)) {
      doctorMap.set(rx.doctorId, {
        name: rx.doctorName,
        hospital: rx.hospitalName,
        count: (existing?.count || 0) + 1,
        lastVisit: rx.createdAt,
      });
    } else {
      doctorMap.set(rx.doctorId, { ...existing, count: existing.count + 1 });
    }
  }
  const treatingDoctors = Array.from(doctorMap.values())
    .map((d) => ({ name: d.name, hospital: d.hospital, prescriptionCount: d.count, lastVisit: d.lastVisit }))
    .sort((a, b) => new Date(b.lastVisit).getTime() - new Date(a.lastVisit).getTime());

  const firstVisit = prescriptions.length > 0 ? prescriptions[prescriptions.length - 1].createdAt : null;
  const lastVisit = prescriptions.length > 0 ? prescriptions[0].createdAt : null;

  // Generate narrative summary
  const narrativeSummary = buildNarrativeSummary({
    totalPrescriptions,
    activeMedicines,
    completedMedicines,
    diagnoses,
    treatingDoctors,
    firstVisit,
    lastVisit,
  });

  return {
    totalPrescriptions,
    totalMedicines,
    activeMedicines,
    completedMedicines,
    diagnoses,
    treatingDoctors,
    firstVisit,
    lastVisit,
    narrativeSummary,
  };
}

function buildNarrativeSummary(data: {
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

  // Overview
  const uniqueDiagnoses = [...new Set(data.diagnoses.map((d) => d.diagnosis))];
  const doctorCount = data.treatingDoctors.length;
  parts.push(
    `Patient has ${data.totalPrescriptions} prescription${data.totalPrescriptions > 1 ? 's' : ''} on record from ${doctorCount} doctor${doctorCount > 1 ? 's' : ''}.`
  );

  // Diagnoses history
  if (uniqueDiagnoses.length > 0) {
    parts.push(
      `Diagnosed conditions include: ${uniqueDiagnoses.join(', ')}.`
    );
  }

  // Active medications
  const activeCount = data.activeMedicines.length;
  if (activeCount > 0) {
    const activeNames = data.activeMedicines.map((m) => m.name).slice(0, 4);
    const more = activeCount > 4 ? ` and ${activeCount - 4} more` : '';
    parts.push(
      `Currently on ${activeCount} active medication${activeCount > 1 ? 's' : ''}: ${activeNames.join(', ')}${more}.`
    );
  } else {
    parts.push('No active medications at this time.');
  }

  // Completed
  const completedCount = data.completedMedicines.length;
  if (completedCount > 0) {
    parts.push(
      `${completedCount} medication${completedCount > 1 ? 's have' : ' has'} been completed in past treatments.`
    );
  }

  // Timeline
  if (data.firstVisit && data.lastVisit) {
    const first = new Date(data.firstVisit);
    const last = new Date(data.lastVisit);
    const daysDiff = Math.round((last.getTime() - first.getTime()) / (1000 * 60 * 60 * 24));
    if (daysDiff > 0) {
      parts.push(
        `Treatment history spans ${daysDiff} day${daysDiff > 1 ? 's' : ''}.`
      );
    }
  }

  return parts.join(' ');
}

// ── Seed demo data ──────────────────────────────────────────────────────

export async function seedDemoData(): Promise<void> {
  if (localStorage.getItem(SEEDED_KEY)) return;

  const docHash = await hashPassword('doctor123');
  const demoDoctor: StoredUser = {
    id: 'doc-1',
    role: 'doctor',
    name: 'Dr. Priya Sharma',
    email: 'priya.sharma@hospital.in',
    phone: '+91 98765 43210',
    licenseNumber: 'MED-2024-8832',
    hospitalName: 'Apollo Multispeciality Hospital',
    passwordHash: docHash,
  };

  const patHash = await hashPassword('patient123');
  const demoPatient: StoredUser = {
    id: 'pat-1',
    role: 'patient',
    name: 'Rahul Verma',
    email: 'rahul.verma@email.com',
    phone: '+91 91234 56789',
    aadhaarNumber: '4832 7621 9045',
    passwordHash: patHash,
  };

  const users = getUsers();
  if (!users.find((u) => u.id === 'doc-1')) users.push(demoDoctor);
  if (!users.find((u) => u.id === 'pat-1')) users.push(demoPatient);
  saveUsers(users);

  const demoPrescriptions: Prescription[] = [
    {
      id: 'rx-001', doctorId: 'doc-1', doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital', patientId: 'pat-1',
      patientName: 'Rahul Verma', patientAadhaar: '4832 7621 9045',
      diagnosis: 'Acute Upper Respiratory Tract Infection',
      medicines: [
        { name: 'Amoxicillin 500mg', dosage: '1 tablet', frequency: 'Three times daily', duration: '7 days' },
        { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '5 days' },
        { name: 'Paracetamol 650mg', dosage: '1 tablet', frequency: 'As needed (max 3/day)', duration: '5 days' },
      ],
      instructions: 'Complete the full course of antibiotics. Stay hydrated. Rest for 2-3 days.',
      createdAt: '2026-03-15T10:30:00Z',
    },
    {
      id: 'rx-002', doctorId: 'doc-1', doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital', patientId: 'pat-1',
      patientName: 'Rahul Verma', patientAadhaar: '4832 7621 9045',
      diagnosis: 'Vitamin D Deficiency',
      medicines: [
        { name: 'Cholecalciferol 60000 IU', dosage: '1 sachet', frequency: 'Once weekly', duration: '8 weeks' },
        { name: 'Calcium Carbonate 500mg', dosage: '1 tablet', frequency: 'Twice daily after meals', duration: '90 days' },
      ],
      instructions: 'Take Vitamin D sachet with milk on a fixed day each week. Adequate sun exposure recommended.',
      createdAt: '2026-03-10T14:15:00Z',
    },
    {
      id: 'rx-003', doctorId: 'doc-1', doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital', patientId: 'pat-1',
      patientName: 'Rahul Verma', patientAadhaar: '4832 7621 9045',
      diagnosis: 'Seasonal Allergic Rhinitis',
      medicines: [
        { name: 'Montelukast 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '14 days' },
        { name: 'Fluticasone Nasal Spray', dosage: '2 sprays each nostril', frequency: 'Once daily in morning', duration: '14 days' },
      ],
      instructions: 'Avoid known allergens and dust. Use nasal spray before exposure.',
      createdAt: '2026-02-28T09:00:00Z',
    },
  ];

  const existing = getPrescriptions();
  for (const rx of demoPrescriptions) {
    if (!existing.find((e) => e.id === rx.id)) existing.push(rx);
  }
  savePrescriptions(existing);

  localStorage.setItem(SEEDED_KEY, 'true');
}
