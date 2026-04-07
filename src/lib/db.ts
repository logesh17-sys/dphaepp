import { User, Prescription, UserRole } from '@/types';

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

  // Check for duplicate email
  if (users.find((u) => u.email.toLowerCase() === data.email.toLowerCase())) {
    throw new Error('An account with this email already exists.');
  }

  // Check for duplicate Aadhaar (patients only)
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

  if (!user) {
    throw new Error('No account found with this email address.');
  }

  const hash = await hashPassword(password);
  if (hash !== user.passwordHash) {
    throw new Error('Invalid password. Please try again.');
  }

  return sanitizeUser(user);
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
  };

  prescriptions.push(prescription);
  savePrescriptions(prescriptions);

  return prescription;
}

export function getPrescriptionsByDoctor(doctorId: string): Prescription[] {
  return getPrescriptions()
    .filter((p) => p.doctorId === doctorId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPrescriptionsByPatient(patientId: string): Prescription[] {
  return getPrescriptions()
    .filter((p) => p.patientId === patientId)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

export function getPrescriptionById(id: string): Prescription | null {
  return getPrescriptions().find((p) => p.id === id) || null;
}

// ── Seed demo data ──────────────────────────────────────────────────────

export async function seedDemoData(): Promise<void> {
  if (localStorage.getItem(SEEDED_KEY)) return;

  // Seed demo doctor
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

  // Seed demo patient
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

  // Seed prescriptions
  const demoPrescriptions: Prescription[] = [
    {
      id: 'rx-001',
      doctorId: 'doc-1',
      doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital',
      patientId: 'pat-1',
      patientName: 'Rahul Verma',
      patientAadhaar: '4832 7621 9045',
      diagnosis: 'Acute Upper Respiratory Tract Infection',
      medicines: [
        { name: 'Amoxicillin 500mg', dosage: '1 tablet', frequency: 'Three times daily', duration: '7 days' },
        { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '5 days' },
        { name: 'Paracetamol 650mg', dosage: '1 tablet', frequency: 'As needed (max 3/day)', duration: '5 days' },
      ],
      instructions: 'Complete the full course of antibiotics. Stay hydrated. Rest for 2-3 days. Follow up if symptoms persist after 5 days.',
      createdAt: '2026-03-15T10:30:00Z',
    },
    {
      id: 'rx-002',
      doctorId: 'doc-1',
      doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital',
      patientId: 'pat-1',
      patientName: 'Rahul Verma',
      patientAadhaar: '4832 7621 9045',
      diagnosis: 'Vitamin D Deficiency',
      medicines: [
        { name: 'Cholecalciferol 60000 IU', dosage: '1 sachet', frequency: 'Once weekly', duration: '8 weeks' },
        { name: 'Calcium Carbonate 500mg', dosage: '1 tablet', frequency: 'Twice daily after meals', duration: '90 days' },
      ],
      instructions: 'Take Vitamin D sachet with milk on a fixed day each week. Ensure adequate sun exposure (15-20 mins daily). Recheck levels after 3 months.',
      createdAt: '2026-03-10T14:15:00Z',
    },
    {
      id: 'rx-003',
      doctorId: 'doc-1',
      doctorName: 'Dr. Priya Sharma',
      hospitalName: 'Apollo Multispeciality Hospital',
      patientId: 'pat-1',
      patientName: 'Rahul Verma',
      patientAadhaar: '4832 7621 9045',
      diagnosis: 'Seasonal Allergic Rhinitis',
      medicines: [
        { name: 'Montelukast 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '14 days' },
        { name: 'Fluticasone Nasal Spray', dosage: '2 sprays each nostril', frequency: 'Once daily in morning', duration: '14 days' },
      ],
      instructions: 'Avoid known allergens and dust. Use nasal spray before exposure to allergens. Return if symptoms worsen.',
      createdAt: '2026-02-28T09:00:00Z',
    },
  ];

  const existing = getPrescriptions();
  for (const rx of demoPrescriptions) {
    if (!existing.find((e) => e.id === rx.id)) {
      existing.push(rx);
    }
  }
  savePrescriptions(existing);

  localStorage.setItem(SEEDED_KEY, 'true');
}
