/**
 * server/routes/prescriptions.ts
 * Prescription CRUD + patient search endpoints
 */

import { Router } from 'express';
import {
  createPrescription,
  getPrescriptionsByDoctor,
  getPrescriptionsByPatient,
  getPrescriptionById,
  findPatientByAadhaar,
  searchPatientsByName,
} from '../db.js';

const router = Router();

// POST /api/prescriptions — create a prescription
router.post('/', (req, res) => {
  try {
    const rx = createPrescription(req.body);
    res.status(201).json({ ok: true, prescription: rx });
  } catch (err: any) {
    res.status(400).json({ ok: false, error: err.message });
  }
});

// GET /api/prescriptions/doctor/:id
router.get('/doctor/:id', (req, res) => {
  const prescriptions = getPrescriptionsByDoctor(req.params.id);
  res.json({ ok: true, prescriptions });
});

// GET /api/prescriptions/patient/:id
router.get('/patient/:id', (req, res) => {
  const prescriptions = getPrescriptionsByPatient(req.params.id);
  res.json({ ok: true, prescriptions });
});

// GET /api/prescriptions/:id — must come AFTER named subroutes
router.get('/:id', (req, res) => {
  const rx = getPrescriptionById(req.params.id);
  if (!rx) return res.status(404).json({ ok: false, error: 'Prescription not found.' });
  res.json({ ok: true, prescription: rx });
});

// ── Patient search ──────────────────────────────────────────────

// GET /api/patients/aadhaar/:num
router.get('/patients/aadhaar/:num', (req, res) => {
  const patient = findPatientByAadhaar(req.params.num);
  if (!patient) return res.status(404).json({ ok: false, error: 'Patient not found.' });
  res.json({ ok: true, patient });
});

// GET /api/patients/search?q=...
router.get('/patients/search', (req, res) => {
  const q = String(req.query.q || '');
  const patients = searchPatientsByName(q);
  res.json({ ok: true, patients });
});

export default router;
