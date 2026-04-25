/**
 * server/routes/otp.ts
 * OTP generation, verification, and revocation endpoints.
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { setOTP, getOTP, updateOTP, deleteOTP, revokeToken } from '../otpStore.js';
import { JWT_SECRET } from '../middleware/requireAuth.js';

const router = Router();

import { sendOTPEmail } from '../services/mailer.js';

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// ── Rate limiter: 5 generate requests per email per hour ──────────
const otpRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 5,
  keyGenerator: (req) => `email:${req.body?.patientEmail ?? 'anon'}`,
  handler: (_req, res) =>
    res.status(429).json({
      ok: false,
      error: 'Too many OTP requests. Please try again later.',
    }),
  standardHeaders: true,
  legacyHeaders: false,
});

// ── POST /api/otp/generate ──────────────────────────────────────────
router.post('/generate', otpRateLimit, async (req: Request, res: Response) => {
  const { patientEmail, doctorId } = req.body as { patientEmail?: string; doctorId?: string };

  if (!patientEmail || !doctorId) {
    res.status(400).json({ ok: false, error: 'patientEmail and doctorId are required.' });
    return;
  }

  const otp = crypto.randomInt(100_000, 999_999).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;

  setOTP(patientEmail, {
    otp,
    doctorId,
    attempts: 0,
    expiresAt,
  });

  try {
    const result = await sendOTPEmail(patientEmail, otp);
    res.json({ ok: true, sent: result.sent, devMode: result.devMode, expiresAt });
  } catch (err: any) {
    console.error('Mailer error:', err);
    res.status(500).json({
      ok: false,
      sent: false,
      error: `Email failed: ${err.message}`,
    });
  }
});

// ── POST /api/otp/verify ────────────────────────────────────────────
router.post('/verify', (req: Request, res: Response) => {
  const { patientEmail, otp, doctorId } = req.body as {
    patientEmail?: string;
    otp?: string;
    doctorId?: string;
  };

  if (!patientEmail || !otp || !doctorId) {
    res.status(400).json({ ok: false, error: 'patientEmail, otp, and doctorId are required.' });
    return;
  }

  const entry = getOTP(patientEmail);

  if (!entry) {
    res.status(410).json({ ok: false, error: 'OTP expired or not found. Please request a new one.' });
    return;
  }

  if (entry.attempts >= MAX_ATTEMPTS) {
    deleteOTP(patientEmail);
    res.status(429).json({
      ok: false,
      error: 'Too many failed attempts. This OTP has been invalidated.',
    });
    return;
  }

  const isDevMode = !process.env.SMTP_USER || !process.env.SMTP_PASS;

  if (otp !== entry.otp || doctorId !== entry.doctorId) {
    // ── DEV BYPASS ───────────────────────────────────────────────────
    // Allow 000000 in dev mode for easier testing
    if (isDevMode && otp === '000000') {
      console.log(`[OTP] Dev Bypass used for ${patientEmail}`);
    } else {
      updateOTP(patientEmail, { attempts: entry.attempts + 1 });
      const attemptsLeft = MAX_ATTEMPTS - entry.attempts - 1;
      res.status(401).json({
        ok: false,
        error: 'Incorrect OTP.',
        attemptsLeft,
      });
      return;
    }
  }

  // ✅ Correct — single-use: delete immediately
  deleteOTP(patientEmail);

  const jti = crypto.randomUUID();
  const accessToken = jwt.sign(
    {
      doctorId,
      patientEmail,
      scope: 'patient_read',
      type: 'otp_access',
      jti,
    },
    JWT_SECRET,
    { expiresIn: '10m' }
  );

  res.json({ ok: true, accessToken, expiresIn: 600 });
});

// ── POST /api/otp/revoke ────────────────────────────────────────────
router.post('/revoke', (req: Request, res: Response) => {
  const { jti } = req.body as { jti?: string };
  if (jti) revokeToken(jti);
  res.json({ ok: true });
});

export default router;
