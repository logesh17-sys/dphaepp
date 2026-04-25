/**
 * src/lib/db.ts
 * ─────────────────────────────────────────────────────────────────
 * Re-exports everything from the REST API client.
 * All logic now lives on the backend (server/db.ts via server/index.ts).
 * This file exists purely for backward-compat with existing imports.
 * ─────────────────────────────────────────────────────────────────
 */

export {
  // Auth
  registerUser,
  loginUser,
  getUserById,
  changePassword,
  updateContact,


  // Session (still localStorage-based for session token storage)
  saveSession,
  clearSession,
  getSessionUser,

  // Patient queries
  findPatientByAadhaar,
  searchPatientsByName,
  getPatientsByDoctor,
  getPrescriptionsForPatientByDoctor,

  // Prescriptions
  createPrescription,
  getPrescriptionsByDoctor,
  getPrescriptionsByPatient,
  getPrescriptionById,

  // Health summary (computed client-side)
  generatePatientSummary,
  computePrescriptionStatus,

  // Seeding (noop — server handles it)
  seedDemoData,

  // Types
  type RegisterData,
  type CreatePrescriptionData,
  type PatientHealthSummary,
  type PatientWithStats,
} from '@/lib/api';
