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

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// ── Rate limiter: 3 generate requests per doctor per hour ──────────
const otpRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => `doctor:${req.body?.doctorId ?? 'anon'}`,
  skip: (req) => !req.body?.doctorId,
  handler: (_req, res) =>
    res.status(429).json({
      ok: false,
      error: 'Too many OTP requests. You can send at most 3 OTPs per hour.',
    }),
  standardHeaders: true,
  legacyHeaders: false,
});

// ── POST /api/otp/generate ──────────────────────────────────────────
router.post('/generate', otpRateLimit, async (req: Request, res: Response) => {
  const { patientPhone, doctorId } = req.body as { patientPhone?: string; doctorId?: string };

  if (!patientPhone || !doctorId) {
    res.status(400).json({ ok: false, error: 'patientPhone and doctorId are required.' });
    return;
  }

  const normPhone = patientPhone.replace(/\s+/g, '');

  const otp = crypto.randomInt(100_000, 999_999).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;

  setOTP(normPhone, {
    otp,
    doctorId,
    attempts: 0,
    expiresAt,
  });

  const apiKey = process.env.FAST2SMS_API_KEY;

  if (!apiKey) {
    // Dev mode — log OTP to server console so testing is possible without Fast2SMS
    console.log(`\n🔑 [DEV] OTP for ${normPhone}: ${otp}  (expires in 10 min)\n`);
    res.status(200).json({
      ok: true,
      sent: false,
      devMode: true,
      devOtp: otp,
      expiresAt,
      message: 'Fast2SMS not configured in .env. Using console log dev mode.',
    });
    return;
  }

  try {
    const fetchResponse = await fetch("https://www.fast2sms.com/dev/bulkV2", {
      method: "POST",
      headers: {
        "authorization": apiKey,
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        route: "q",
        message: `DPHePP: A doctor has requested access to your records. Share this code ONLY if you are with them: ${otp}. Valid for 10 minutes.`,
        flash: 0,
        numbers: normPhone // e.g. "9876543210" or "+919876543210"
      })
    });

    const data = await fetchResponse.json();
    
    if (!data.return) {
      throw new Error(data.message || 'Fast2SMS API failed');
    }

    res.json({ ok: true, sent: true, expiresAt });
  } catch (err: any) {
    console.error('Fast2SMS error:', err);
    res.status(500).json({
      ok: false,
      sent: false,
      error: `SMS failed: ${err.message}. Check your .env credentials.`,
    });
  }
});

// ── POST /api/otp/verify ────────────────────────────────────────────
router.post('/verify', (req: Request, res: Response) => {
  const { patientPhone, otp, doctorId } = req.body as {
    patientPhone?: string;
    otp?: string;
    doctorId?: string;
  };

  if (!patientPhone || !otp || !doctorId) {
    res.status(400).json({ ok: false, error: 'patientPhone, otp, and doctorId are required.' });
    return;
  }

  const normPhone = patientPhone.replace(/\s+/g, '');

  const entry = getOTP(normPhone);

  if (!entry) {
    res.status(410).json({ ok: false, error: 'OTP expired or not found. Please request a new one.' });
    return;
  }

  // Rate limit by attempts
  if (entry.attempts >= MAX_ATTEMPTS) {
    deleteOTP(normPhone);
    res.status(429).json({
      ok: false,
      error: 'Too many failed attempts. This OTP has been invalidated. Request a new one.',
    });
    return;
  }

  if (otp !== entry.otp || doctorId !== entry.doctorId) {
    updateOTP(normPhone, { attempts: entry.attempts + 1 });
    const attemptsLeft = MAX_ATTEMPTS - entry.attempts - 1;
    res.status(401).json({
      ok: false,
      error: 'Incorrect OTP.',
      attemptsLeft,
    });
    return;
  }

  // ✅ Correct — single-use: delete immediately
  deleteOTP(normPhone);

  const jti = crypto.randomUUID();
  const accessToken = jwt.sign(
    {
      doctorId,
      patientPhone: normPhone,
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
