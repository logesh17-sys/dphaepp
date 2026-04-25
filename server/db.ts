/**
 * server/db.ts
 * SQLite database setup via better-sqlite3.
 * Creates tables, exposes typed CRUD helpers.
 */

import Database from 'better-sqlite3';
import bcrypt from 'bcryptjs';
import path from 'path';
import { fileURLToPath } from 'url';
import fs from 'fs';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const DATA_DIR = path.join(__dirname, 'data');
if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR, { recursive: true });

export const db = new Database(path.join(DATA_DIR, 'dphep.db'));

// ── Pragma for performance ─────────────────────────────────────────
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');

// ── Schema ─────────────────────────────────────────────────────────
db.exec(`
  CREATE TABLE IF NOT EXISTS users (
    id              TEXT PRIMARY KEY,
    role            TEXT NOT NULL CHECK(role IN ('doctor','patient')),
    name            TEXT NOT NULL,
    email           TEXT NOT NULL UNIQUE COLLATE NOCASE,
    phone           TEXT NOT NULL,
    password_hash   TEXT NOT NULL,
    aadhaar_number  TEXT,
    license_number  TEXT,
    hospital_name   TEXT,
    created_at      TEXT NOT NULL DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS prescriptions (
    id              TEXT PRIMARY KEY,
    doctor_id       TEXT NOT NULL,
    doctor_name     TEXT NOT NULL,
    hospital_name   TEXT NOT NULL,
    patient_id      TEXT NOT NULL,
    patient_name    TEXT NOT NULL,
    patient_aadhaar TEXT NOT NULL,
    diagnosis       TEXT NOT NULL,
    medicines       TEXT NOT NULL,
    instructions    TEXT NOT NULL DEFAULT '',
    remarks         TEXT NOT NULL DEFAULT '',
    created_at      TEXT NOT NULL DEFAULT (datetime('now')),
    FOREIGN KEY (doctor_id)  REFERENCES users(id),
    FOREIGN KEY (patient_id) REFERENCES users(id)
  );

  CREATE TABLE IF NOT EXISTS seed_flag (
    id   INTEGER PRIMARY KEY CHECK(id = 1),
    done INTEGER NOT NULL DEFAULT 0
  );
  INSERT OR IGNORE INTO seed_flag(id, done) VALUES(1, 0);

  CREATE TABLE IF NOT EXISTS audit_logs (
    id          TEXT PRIMARY KEY,
    actor_id    TEXT NOT NULL,
    target_id   TEXT NOT NULL,
    action      TEXT NOT NULL,
    metadata    TEXT NOT NULL DEFAULT '{}',
    created_at  TEXT NOT NULL DEFAULT (datetime('now'))
  );
`);

// Migration for existing databases
try {
  db.prepare('ALTER TABLE prescriptions ADD COLUMN remarks TEXT NOT NULL DEFAULT ""').run();
} catch (e: any) {
  // Ignore error if column already exists
  if (!e.message.includes('duplicate column name')) {
    console.error('Migration error:', e.message);
  }
}

// ── Types ─────────────────────────────────────────────────────────

export interface DBUser {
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

export interface DBPrescription {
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

// ── Helpers ────────────────────────────────────────────────────────

function generateId(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function rowToUser(row: any): DBUser {
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email,
    phone: row.phone,
    ...(row.aadhaar_number  ? { aadhaarNumber: row.aadhaar_number }  : {}),
    ...(row.license_number  ? { licenseNumber: row.license_number }  : {}),
    ...(row.hospital_name   ? { hospitalName:  row.hospital_name }   : {}),
    createdAt: row.created_at,
  };
}

function rowToRx(row: any): DBPrescription {
  return {
    id: row.id,
    doctorId: row.doctor_id,
    doctorName: row.doctor_name,
    hospitalName: row.hospital_name,
    patientId: row.patient_id,
    patientName: row.patient_name,
    patientAadhaar: row.patient_aadhaar,
    diagnosis: row.diagnosis,
    medicines: JSON.parse(row.medicines),
    instructions: row.instructions,
    remarks: row.remarks || '',
    createdAt: row.created_at,
  };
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

export function registerUser(data: RegisterData): DBUser {
  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(data.email);
  if (existing) throw new Error('An account with this email already exists.');

  if (data.role === 'patient' && data.aadhaarNumber) {
    const norm = data.aadhaarNumber.replace(/\s/g, '');
    const dup = db.prepare("SELECT id FROM users WHERE replace(aadhaar_number,' ','') = ?").get(norm);
    if (dup) throw new Error('An account with this Aadhaar number already exists.');
  }

  let formattedPhone = data.phone;
  try {
    if (isValidPhoneNumber(data.phone)) {
      formattedPhone = parsePhoneNumber(data.phone).format('E.164');
    }
  } catch (e) {}

  const hash = bcrypt.hashSync(data.password, 10);
  const id = generateId(data.role === 'doctor' ? 'doc' : 'pat');

  db.prepare(`
    INSERT INTO users (id, role, name, email, phone, password_hash, aadhaar_number, license_number, hospital_name)
    VALUES (@id, @role, @name, @email, @phone, @hash, @aadhaar, @license, @hospital)
  `).run({
    id,
    role: data.role,
    name: data.name,
    email: data.email,
    phone: formattedPhone,
    hash,
    aadhaar:  data.aadhaarNumber  ?? null,
    license:  data.licenseNumber  ?? null,
    hospital: data.hospitalName   ?? null,
  });

  return rowToUser(db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any);
}

export function loginUser(email: string, password: string): DBUser {
  const row: any = db.prepare('SELECT * FROM users WHERE email = ? COLLATE NOCASE').get(email);
  if (!row) throw new Error('No account found with this email address.');
  if (!bcrypt.compareSync(password, row.password_hash)) throw new Error('Invalid password. Please try again.');
  return rowToUser(row);
}

export function getUserById(id: string): DBUser | null {
  const row = db.prepare('SELECT * FROM users WHERE id = ?').get(id) as any;
  return row ? rowToUser(row) : null;
}

export function changePassword(userId: string, currentPassword: string, newPassword: string): void {
  const row: any = db.prepare('SELECT * FROM users WHERE id = ?').get(userId);
  if (!row) throw new Error('User not found.');
  if (!bcrypt.compareSync(currentPassword, row.password_hash)) throw new Error('Current password is incorrect.');
  const newHash = bcrypt.hashSync(newPassword, 10);
  db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(newHash, userId);
}

export function updateUserContact(userId: string, email: string, phone: string): DBUser {
  // Check if email belongs to someone else
  const existingEmail = db.prepare('SELECT id FROM users WHERE email = ? COLLATE NOCASE AND id != ?').get(email, userId);
  if (existingEmail) throw new Error('An account with this email already exists.');

  let formattedPhone = phone;
  try {
    if (isValidPhoneNumber(phone)) {
      formattedPhone = parsePhoneNumber(phone).format('E.164');
    }
  } catch (e) {}

  db.prepare('UPDATE users SET email = ?, phone = ? WHERE id = ?').run(email, formattedPhone, userId);
  return getUserById(userId) as DBUser;
}

// ── Patient queries ───────────────────────────────────────────────

export function findPatientByAadhaar(aadhaar: string): DBUser | null {
  const norm = aadhaar.replace(/\s/g, '');
  const row: any = db.prepare(
    "SELECT * FROM users WHERE role='patient' AND replace(aadhaar_number,' ','') = ?"
  ).get(norm);
  return row ? rowToUser(row) : null;
}

export function searchPatientsByName(query: string): DBUser[] {
  const rows: any[] = db.prepare(
    "SELECT * FROM users WHERE role='patient' AND name LIKE ? LIMIT 20"
  ).all(`%${query.trim()}%`);
  return rows.map(rowToUser);
}

export function findPatientByEmail(email: string): DBUser | null {
  const row: any = db.prepare(
    "SELECT * FROM users WHERE email = ? COLLATE NOCASE AND role='patient'"
  ).get(email.trim());
  return row ? rowToUser(row) : null;
}

export function findPatientByPhone(phone: string): DBUser | null {
  // Try exact match
  let row: any = db.prepare(
    "SELECT * FROM users WHERE phone = ? AND role='patient'"
  ).get(phone.trim());
  if (row) return rowToUser(row);

  // Try matching against stripped phones in DB
  const normInput = phone.replace(/[^\d+]/g, '');
  row = db.prepare(`
    SELECT * FROM users 
    WHERE replace(replace(replace(replace(phone, ' ', ''), '-', ''), '(', ''), ')', '') = ? 
    AND role='patient'
  `).get(normInput);
  if (row) return rowToUser(row);

  // Exhaustive search parsing existing DB numbers to E.164
  let e164Input = '';
  try {
    if (isValidPhoneNumber(phone)) e164Input = parsePhoneNumber(phone).format('E.164');
  } catch (e) {}

  if (e164Input) {
    const allPatients = db.prepare("SELECT * FROM users WHERE role='patient'").all() as any[];
    for (const p of allPatients) {
      try {
        if (isValidPhoneNumber(p.phone, 'IN')) {
          if (parsePhoneNumber(p.phone, 'IN').format('E.164') === e164Input) {
            return rowToUser(p);
          }
        }
      } catch (e) {}
    }
  }

  return null;
}

export function getPrescriptionsByPatientId(patientId: string) {
  const rows: any[] = db.prepare(
    'SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC LIMIT 10'
  ).all(patientId);
  return rows.map(rowToRx);
}

// ── Audit Log ─────────────────────────────────────────────────────

export function insertAuditLog(entry: {
  actorId: string;
  targetId: string;
  action: string;
  metadata?: Record<string, unknown>;
}): void {
  const id = `log-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 7)}`;
  db.prepare(`
    INSERT INTO audit_logs (id, actor_id, target_id, action, metadata)
    VALUES (?, ?, ?, ?, ?)
  `).run(
    id,
    entry.actorId,
    entry.targetId,
    entry.action,
    JSON.stringify(entry.metadata ?? {}),
  );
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

export function createPrescription(data: CreatePrescriptionData): DBPrescription {
  const id = generateId('rx');
  db.prepare(`
    INSERT INTO prescriptions
      (id, doctor_id, doctor_name, hospital_name, patient_id, patient_name, patient_aadhaar, diagnosis, medicines, instructions, remarks)
    VALUES
      (@id, @doctorId, @doctorName, @hospitalName, @patientId, @patientName, @patientAadhaar, @diagnosis, @medicines, @instructions, @remarks)
  `).run({
    id,
    doctorId:       data.doctorId,
    doctorName:     data.doctorName,
    hospitalName:   data.hospitalName,
    patientId:      data.patientId,
    patientName:    data.patientName,
    patientAadhaar: data.patientAadhaar,
    diagnosis:      data.diagnosis,
    medicines:      JSON.stringify(data.medicines),
    instructions:   data.instructions,
    remarks:        data.remarks,
  });
  return rowToRx(db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id) as any);
}

export function getPrescriptionsByDoctor(doctorId: string): DBPrescription[] {
  const rows: any[] = db.prepare(
    'SELECT * FROM prescriptions WHERE doctor_id = ? ORDER BY created_at DESC'
  ).all(doctorId);
  return rows.map(rowToRx);
}

export function getPrescriptionsByPatient(patientId: string): DBPrescription[] {
  const rows: any[] = db.prepare(
    'SELECT * FROM prescriptions WHERE patient_id = ? ORDER BY created_at DESC'
  ).all(patientId);
  return rows.map(rowToRx);
}

export function getPrescriptionById(id: string): DBPrescription | null {
  const row = db.prepare('SELECT * FROM prescriptions WHERE id = ?').get(id) as any;
  return row ? rowToRx(row) : null;
}

// ── Seed demo data ────────────────────────────────────────────────

export function seedDemoData(): void {
  const flag: any = db.prepare('SELECT done FROM seed_flag WHERE id = 1').get();
  if (flag?.done) return;

  // Doctor
  const docExists = db.prepare('SELECT id FROM users WHERE id = ?').get('doc-1');
  if (!docExists) {
    const hash = bcrypt.hashSync('doctor123', 10);
    db.prepare(`
      INSERT INTO users (id, role, name, email, phone, password_hash, license_number, hospital_name)
      VALUES (?,?,?,?,?,?,?,?)
    `).run('doc-1','doctor','Dr. Priya Sharma','priya.sharma@hospital.in',
           '+91 98765 43210', hash, 'MED-2024-8832', 'Apollo Multispeciality Hospital');
  }

  // Patient
  const patExists = db.prepare('SELECT id FROM users WHERE id = ?').get('pat-1');
  if (!patExists) {
    const hash = bcrypt.hashSync('patient123', 10);
    db.prepare(`
      INSERT INTO users (id, role, name, email, phone, password_hash, aadhaar_number)
      VALUES (?,?,?,?,?,?,?)
    `).run('pat-1','patient','Rahul Verma','rahul.verma@gmail.com',
           '+91 91234 56789', hash, '4832 7621 9045');
  } else {
    // Migration: update email to gmail if it's still the old non-gmail seed value
    db.prepare(`
      UPDATE users SET email = 'rahul.verma@gmail.com'
      WHERE id = 'pat-1' AND email = 'rahul.verma@email.com'
    `).run();
  }

  // Demo prescriptions
  const demoPrescriptions = [
    {
      id: 'rx-001',
      doctor_id: 'doc-1', doctor_name: 'Dr. Priya Sharma',
      hospital_name: 'Apollo Multispeciality Hospital',
      patient_id: 'pat-1', patient_name: 'Rahul Verma', patient_aadhaar: '4832 7621 9045',
      diagnosis: 'Acute Upper Respiratory Tract Infection',
      medicines: JSON.stringify([
        { name: 'Amoxicillin 500mg', dosage: '1 tablet', frequency: 'Three times daily', duration: '7 days' },
        { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '5 days' },
        { name: 'Paracetamol 650mg', dosage: '1 tablet', frequency: 'As needed (max 3/day)', duration: '5 days' },
      ]),
      instructions: 'Complete the full course of antibiotics. Stay hydrated. Rest for 2-3 days.',
      created_at: '2026-03-15T10:30:00Z',
    },
    {
      id: 'rx-002',
      doctor_id: 'doc-1', doctor_name: 'Dr. Priya Sharma',
      hospital_name: 'Apollo Multispeciality Hospital',
      patient_id: 'pat-1', patient_name: 'Rahul Verma', patient_aadhaar: '4832 7621 9045',
      diagnosis: 'Vitamin D Deficiency',
      medicines: JSON.stringify([
        { name: 'Cholecalciferol 60000 IU', dosage: '1 sachet', frequency: 'Once weekly', duration: '8 weeks' },
        { name: 'Calcium Carbonate 500mg', dosage: '1 tablet', frequency: 'Twice daily after meals', duration: '90 days' },
      ]),
      instructions: 'Take Vitamin D sachet with milk on a fixed day each week. Adequate sun exposure recommended.',
      created_at: '2026-03-10T14:15:00Z',
    },
    {
      id: 'rx-003',
      doctor_id: 'doc-1', doctor_name: 'Dr. Priya Sharma',
      hospital_name: 'Apollo Multispeciality Hospital',
      patient_id: 'pat-1', patient_name: 'Rahul Verma', patient_aadhaar: '4832 7621 9045',
      diagnosis: 'Seasonal Allergic Rhinitis',
      medicines: JSON.stringify([
        { name: 'Montelukast 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '14 days' },
        { name: 'Fluticasone Nasal Spray', dosage: '2 sprays each nostril', frequency: 'Once daily in morning', duration: '14 days' },
      ]),
      instructions: 'Avoid known allergens and dust. Use nasal spray before exposure.',
      created_at: '2026-02-28T09:00:00Z',
    },
  ];

  for (const rx of demoPrescriptions) {
    const exists = db.prepare('SELECT id FROM prescriptions WHERE id = ?').get(rx.id);
    if (!exists) {
      db.prepare(`
        INSERT INTO prescriptions
          (id, doctor_id, doctor_name, hospital_name, patient_id, patient_name, patient_aadhaar, diagnosis, medicines, instructions, created_at)
        VALUES
          (@id, @doctor_id, @doctor_name, @hospital_name, @patient_id, @patient_name, @patient_aadhaar, @diagnosis, @medicines, @instructions, @created_at)
      `).run(rx);
    }
  }

  db.prepare('UPDATE seed_flag SET done = 1 WHERE id = 1').run();
}
