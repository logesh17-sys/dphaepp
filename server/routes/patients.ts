/**
 * server/routes/patients.ts (OTP-gated)
 * Patient-related endpoints — check-email (doctor session) and
 * profile (requires otp_access scoped JWT).
 */

import { Router, Request, Response } from 'express';
import {
  findPatientByPhone,
  findPatientByAadhaar,
  searchPatientsByName,
  getPrescriptionsByPatientId,
  insertAuditLog,
} from '../db.js';
import { parsePhoneNumber, isValidPhoneNumber } from 'libphonenumber-js';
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

// ── POST /api/patients/check-phone ─────────────────────────────────
// Called in Step 1 — doctor supplies phone, we confirm patient exists.
router.post('/check-phone', (req: Request, res: Response) => {
  const { phone, doctorId } = req.body as { phone?: string; doctorId?: string };

  if (!phone || !doctorId) {
    res.status(400).json({ ok: false, error: 'phone and doctorId are required.' });
    return;
  }

  if (!isValidPhoneNumber(phone)) {
    res.status(400).json({ ok: false, error: 'Invalid phone format.' });
    return;
  }

  const e164Phone = parsePhoneNumber(phone).format('E.164');
  const patient = findPatientByPhone(e164Phone);
  
  if (!patient) {
    res.status(404).json({ ok: false, error: 'No patient found with this number. Check and re-enter.' });
    return;
  }

  // Mask phone for response
  const maskedPhone = e164Phone.slice(0, -4).replace(/\d/g, '*') + e164Phone.slice(-4);
  res.json({ ok: true, exists: true, name: patient.name, maskedPhone });
});


// ── GET /api/patients/profile ───────────────────────────────────────
// OTP-gated — requires a valid otp_access JWT in Authorization header.
router.get('/profile', requireOTPAccess, (req: Request, res: Response) => {
  const patientPhone = req.patientPhone!;
  const doctorId = req.doctorId!;

  const patient = findPatientByPhone(patientPhone);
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
