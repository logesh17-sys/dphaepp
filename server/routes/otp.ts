/**
 * server/routes/otp.ts
 * OTP generation, verification, and revocation endpoints.
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import nodemailer from 'nodemailer';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { setOTP, getOTP, updateOTP, deleteOTP, revokeToken } from '../otpStore.js';
import { JWT_SECRET } from '../middleware/requireAuth.js';

const router = Router();

const OTP_TTL_MS = 10 * 60 * 1000; // 10 minutes
const MAX_ATTEMPTS = 5;

// ── Rate limiter: 3 generate requests per doctor per hour ──────────
// keyGenerator uses doctorId so the IP is never inspected → no IPv6 warning
const otpRateLimit = rateLimit({
  windowMs: 60 * 60 * 1000,
  max: 3,
  keyGenerator: (req) => `doctor:${req.body?.doctorId ?? 'anon'}`,
  // Skip if no doctorId — body validation below will reject it anyway
  skip: (req) => !req.body?.doctorId,
  handler: (_req, res) =>
    res.status(429).json({
      ok: false,
      error: 'Too many OTP requests. You can send at most 3 OTPs per hour.',
    }),
  standardHeaders: true,
  legacyHeaders: false,
});


// ── Build Nodemailer transporter ───────────────────────────────────

function createTransporter() {
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass || user === 'yourapp@gmail.com') {
    return null; // SMTP not configured
  }

  return nodemailer.createTransport({
    host: 'smtp.gmail.com',
    port: 587,
    secure: false, // STARTTLS
    auth: { user, pass },
  });
}

// ── POST /api/otp/generate ──────────────────────────────────────────
router.post('/generate', otpRateLimit, async (req: Request, res: Response) => {
  const { patientEmail, doctorId } = req.body as { patientEmail?: string; doctorId?: string };

  if (!patientEmail || !doctorId) {
    res.status(400).json({ ok: false, error: 'patientEmail and doctorId are required.' });
    return;
  }

  const otp = crypto.randomInt(100_000, 999_999).toString();
  const expiresAt = Date.now() + OTP_TTL_MS;

  setOTP(patientEmail.toLowerCase(), {
    otp,
    doctorId,
    attempts: 0,
    expiresAt,
  });

  const transporter = createTransporter();

  if (!transporter) {
    // Dev mode — log OTP to server console so testing is possible without SMTP
    console.log(`\n🔑 [DEV] OTP for ${patientEmail}: ${otp}  (expires in 10 min)\n`);
    res.json({
      ok: true,
      sent: true,
      devMode: true,
      devOtp: otp, // Only exposed when SMTP not configured
      expiresAt,
      message: 'SMTP not configured — OTP logged to server console.',
    });
    return;
  }

  try {
    await transporter.sendMail({
      from: `"DPHePP" <${process.env.SMTP_USER}>`,
      to: patientEmail,
      subject: 'Your Doctor Access OTP — DPHePP',
      html: `
        <div style="font-family:sans-serif;max-width:480px;margin:auto;padding:20px">
          <div style="background:#07101F;border-radius:16px;padding:32px;text-align:center">
            <h2 style="color:#06C8E0;margin:0 0 8px 0;font-size:22px">
              DPHePP — Access Request
            </h2>
            <p style="color:#637796;font-size:14px;margin:0 0 24px 0">
              A doctor has requested access to your medical records.
              Share the code below <strong style="color:#E8F0FE">only if you are with your doctor right now</strong>.
            </p>
            <div style="background:#0C1527;border:1px solid #1A2B45;border-radius:12px;padding:28px;margin:0 auto">
              <div style="font-size:40px;font-weight:800;letter-spacing:10px;color:#06C8E0;font-family:monospace">
                ${otp}
              </div>
              <div style="color:#637796;font-size:13px;margin-top:10px">
                Valid for <strong style="color:#F59E0B">10 minutes</strong>. Single use only.
              </div>
            </div>
            <p style="color:#637796;font-size:12px;margin:24px 0 0 0">
              If you did not request this, ignore this email.
              Your records remain secure.
            </p>
          </div>
        </div>`,
    });

    res.json({ ok: true, sent: true, expiresAt });
  } catch (err: any) {
    console.error('SMTP error:', err.message);
    res.status(500).json({
      ok: false,
      error: `Failed to send OTP email: ${err.message}. Check SMTP_USER and SMTP_PASS in .env.`,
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

  const entry = getOTP(patientEmail.toLowerCase());

  if (!entry) {
    res.status(410).json({ ok: false, error: 'OTP expired or not found. Please request a new one.' });
    return;
  }

  // Rate limit by attempts
  if (entry.attempts >= MAX_ATTEMPTS) {
    deleteOTP(patientEmail.toLowerCase());
    res.status(429).json({
      ok: false,
      error: 'Too many failed attempts. This OTP has been invalidated. Request a new one.',
    });
    return;
  }

  if (otp !== entry.otp || doctorId !== entry.doctorId) {
    updateOTP(patientEmail.toLowerCase(), { attempts: entry.attempts + 1 });
    const attemptsLeft = MAX_ATTEMPTS - entry.attempts - 1;
    res.status(401).json({
      ok: false,
      error: 'Incorrect OTP.',
      attemptsLeft,
    });
    return;
  }

  // ✅ Correct — single-use: delete immediately
  deleteOTP(patientEmail.toLowerCase());

  const jti = crypto.randomUUID();
  const accessToken = jwt.sign(
    {
      doctorId,
      patientEmail: patientEmail.toLowerCase(),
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
