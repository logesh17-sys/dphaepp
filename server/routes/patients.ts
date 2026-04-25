/**
 * server/routes/patients.ts (OTP-gated)
 */

import { Router, Request, Response } from 'express';
import {
  findPatientByEmail,
  findPatientByPhone,
  findPatientByAadhaar,
  searchPatientsByName,
  getPrescriptionsByPatientId,
  insertAuditLog,
} from '../db.js';
import { requireOTPAccess } from '../middleware/requireAuth.js';

const router = Router();

// ── GET /api/patients/aadhaar/:num ────────────────────────────────
router.get(
  '/aadhaar/:num',
  (req: Request<{ num: string }>, res: Response) => {
    const num = req.params.num;

    const patient = findPatientByAadhaar(num);

    if (!patient) {
      return res.status(404).json({ ok: false, error: 'Patient not found.' });
    }

    res.json({ ok: true, patient });
  }
);

// ── GET /api/patients/search ─────────────────────────────────────
router.get('/search', (req: Request, res: Response) => {
  let q = '';

  const queryQ = req.query.q;

  if (typeof queryQ === 'string') {
    q = queryQ;
  } else if (Array.isArray(queryQ)) {
    const first = queryQ[0];
    if (typeof first === 'string') {
      q = first; // ✅ fully safe now
    }
  }

  const patients = searchPatientsByName(q);

  res.json({ ok: true, patients });
});

// ── POST /api/patients/check-email ───────────────────────────────
router.post('/check-email', (req: Request, res: Response) => {
  const body = req.body as { email?: unknown; doctorId?: unknown };

  const email = typeof body.email === 'string' ? body.email : undefined;
  const doctorId = typeof body.doctorId === 'string' ? body.doctorId : undefined;

  if (!email || !doctorId) {
    return res.status(400).json({
      ok: false,
      error: 'email and doctorId are required.',
    });
  }

  const patient = findPatientByEmail(email);

  if (!patient) {
    return res.status(404).json({
      ok: false,
      error: 'No patient found with this email address. Check and re-enter.',
    });
  }

  res.json({
    ok: true,
    exists: true,
    name: patient.name,
  });
});

// ── GET /api/patients/profile (OTP protected) ────────────────────
router.get('/profile', requireOTPAccess, (req: Request, res: Response) => {
  if (
    typeof req.patientEmail !== 'string' ||
    typeof req.doctorId !== 'string'
  ) {
    return res.status(401).json({
      ok: false,
      error: 'Unauthorized',
    });
  }

  const patientEmail = req.patientEmail;
  const doctorId = req.doctorId;

  const patient = findPatientByEmail(patientEmail);

  if (!patient) {
    return res.status(404).json({
      ok: false,
      error: 'Patient not found.',
    });
  }

  const prescriptions = getPrescriptionsByPatientId(patient.id);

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
