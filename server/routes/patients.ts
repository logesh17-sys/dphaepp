/**
 * server/routes/patients.ts (OTP-gated)
 * Patient-related endpoints — check-email (doctor session) and
 * profile (requires otp_access scoped JWT).
 */

import { Router, Request, Response } from 'express';
import {
  findPatientByEmail,
  findPatientByAadhaar,
  searchPatientsByName,
  getPrescriptionsByPatientId,
  insertAuditLog,
} from '../db.js';
import { requireOTPAccess } from '../middleware/requireAuth.js';

const router = Router();

// ── GET /api/patients/aadhaar/:num  (legacy — used by CreatePrescription) ──
router.get('/aadhaar/:num', (req: Request, res: Response) => {
  const patient = findPatientByAadhaar(req.params.num);
  if (!patient) return res.status(404).json({ ok: false, error: 'Patient not found.' });
  res.json({ ok: true, patient });
});

// ── GET /api/patients/search  (legacy — used by CreatePrescription) ──────
router.get('/search', (req: Request, res: Response) => {
  const q = String(req.query.q || '');
  const patients = searchPatientsByName(q);
  res.json({ ok: true, patients });
});

// ── POST /api/patients/check-email ─────────────────────────────────
// Called in Step 1 — doctor supplies email, we confirm patient exists.
router.post('/check-email', (req: Request, res: Response) => {
  const { email, doctorId } = req.body as { email?: string; doctorId?: string };

  if (!email || !doctorId) {
    res.status(400).json({ ok: false, error: 'email and doctorId are required.' });
    return;
  }

  const patient = findPatientByEmail(email);
  if (!patient) {
    res.status(404).json({ ok: false, error: 'No patient found with this email. Check and re-enter.' });
    return;
  }

  res.json({ ok: true, exists: true, name: patient.name });
});


// ── GET /api/patients/profile ───────────────────────────────────────
// OTP-gated — requires a valid otp_access JWT in Authorization header.
router.get('/profile', requireOTPAccess, (req: Request, res: Response) => {
  const patientEmail = req.patientEmail!;
  const doctorId = req.doctorId!;

  const patient = findPatientByEmail(patientEmail);
  if (!patient) {
    res.status(404).json({ ok: false, error: 'Patient not found.' });
    return;
  }

  const prescriptions = getPrescriptionsByPatientId(patient.id);

  // Write audit log
  try {
    insertAuditLog({
      actorId: doctorId,
      targetId: patient.id,
      action: 'PATIENT_RECORD_ACCESSED_VIA_OTP',
      metadata: {
        accessType: 'otp_grant',
        timestamp: new Date().toISOString(),
        tokenJti: req.tokenJti,
      },
    });
  } catch (e) {
    console.warn('Audit log write failed:', e);
  }

  res.json({
    ok: true,
    patient: {
      id: patient.id,
      name: patient.name,
      email: patient.email,
      phone: patient.phone,
      aadhaarNumber: patient.aadhaarNumber ?? null,
    },
    prescriptions,
  });
});

export default router;
