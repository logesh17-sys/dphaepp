/**
 * server/routes/otp.ts
 * OTP generation, verification, and revocation endpoints using Twilio SMS + Redis.
 */

import { Router, Request, Response } from 'express';
import crypto from 'crypto';
import jwt from 'jsonwebtoken';
import rateLimit from 'express-rate-limit';
import { redis } from '../services/redis.js';
import { twilioClient } from '../services/twilio.js';
import { JWT_SECRET } from '../middleware/requireAuth.js';
import { revokeToken } from '../otpStore.js'; // Keep for revocation logic or move it

const router = Router();

const OTP_TTL_SEC = 10 * 60; // 10 minutes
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

// ── POST /api/otp/send ──────────────────────────────────────────
router.post('/send', otpRateLimit, async (req: Request, res: Response) => {
  const { phone, doctorId } = req.body as { phone?: string; doctorId?: string };

  if (!phone || !doctorId) {
    res.status(400).json({ ok: false, error: 'phone and doctorId are required.' });
    return;
  }

  try {
    if (!twilioClient) {
      // Dev mode when Twilio is not configured
      console.log(`\n🔑 [DEV] Simulated SMS OTP for ${phone}  (expires in 10 min)\n`);
      
      await redis.set(
        `otp_session:${phone}`,
        JSON.stringify({ doctorId, attempts: 0, phone }),
        { EX: OTP_TTL_SEC }
      );
      
      res.status(200).json({
        ok: true,
        sent: true,
        devMode: true,
        devOtp: '123456', // Simulated fixed OTP for dev mode
        expiresAt: Date.now() + OTP_TTL_SEC * 1000,
        status: 'pending',
        message: 'Twilio not configured in .env. Using simulated dev mode.',
      });
      return;
    }

    const verification = await twilioClient.verify.v2
      .services(process.env.TWILIO_VERIFY_SID!)
      .verifications.create({ to: phone, channel: 'sms' });

    if (verification.status !== 'pending') {
      res.status(500).json({ ok: false, error: 'Failed to send OTP' });
      return;
    }

    // Store doctor→patient binding in Redis (10 min TTL)
    await redis.set(
      `otp_session:${phone}`,
      JSON.stringify({ doctorId, attempts: 0, phone }),
      { EX: OTP_TTL_SEC }
    );

    res.json({
      ok: true,
      sent: true,
      status: verification.status,
      expiresAt: Date.now() + OTP_TTL_SEC * 1000,
      expiresIn: OTP_TTL_SEC,
    });
  } catch (err: any) {
    console.error('Twilio Error:', err);
    if (err.code === 60200) {
      res.status(400).json({ ok: false, error: 'Invalid phone number format.' });
    } else if (err.code === 60203) {
      res.status(429).json({ ok: false, error: 'Too many OTP requests. Wait 10 minutes.' });
    } else {
      res.status(500).json({ ok: false, error: err.message ?? 'Failed to send OTP via Twilio' });
    }
  }
});

// ── POST /api/otp/verify ────────────────────────────────────────────
router.post('/verify', async (req: Request, res: Response) => {
  const { phone, otp, doctorId } = req.body as {
    phone?: string;
    otp?: string;
    doctorId?: string;
  };

  if (!phone || !otp || !doctorId) {
    res.status(400).json({ ok: false, error: 'phone, otp, and doctorId are required.' });
    return;
  }

  try {
    // Check session still valid
    const sessionStr = await redis.get(`otp_session:${phone}`);
    if (!sessionStr) {
      res.status(410).json({
        ok: false,
        error: 'OTP expired or not requested. Start again.'
      });
      return;
    }

    const session = JSON.parse(sessionStr);

    // Ensure same doctor who sent the OTP
    if (session.doctorId !== doctorId) {
      res.status(403).json({ ok: false, error: 'Session mismatch. Unauthorized.' });
      return;
    }

    // Rate limit: max 5 wrong attempts
    if (session.attempts >= MAX_ATTEMPTS) {
      await redis.del(`otp_session:${phone}`);
      res.status(429).json({
        ok: false,
        error: 'Too many wrong attempts. Request a new OTP.'
      });
      return;
    }

    let isApproved = false;

    if (!twilioClient) {
      // Dev mode
      isApproved = otp === '123456';
    } else {
      const check = await twilioClient.verify.v2
        .services(process.env.TWILIO_VERIFY_SID!)
        .verificationChecks.create({ to: phone, code: otp });
      
      isApproved = check.status === 'approved';
    }

    if (isApproved) {
      // Single use: delete session
      await redis.del(`otp_session:${phone}`);

      const jti = crypto.randomUUID();
      const accessToken = jwt.sign(
        {
          doctorId,
          patientPhone: phone,
          scope: 'patient_read',
          type: 'sms_otp_access',
          jti,
        },
        JWT_SECRET,
        { expiresIn: '10m' }
      );

      res.json({ ok: true, verified: true, accessToken, expiresIn: 600 });
      return;
    }

    // Wrong code — increment attempts in Redis
    session.attempts += 1;
    await redis.set(`otp_session:${phone}`, JSON.stringify(session), { KEEPTTL: true });

    res.status(401).json({
      ok: false,
      error: 'Invalid OTP',
      attemptsLeft: MAX_ATTEMPTS - session.attempts
    });
  } catch (err: any) {
    console.error('Verify Error:', err);
    res.status(500).json({ ok: false, error: err.message ?? 'Verification failed' });
  }
});

// ── POST /api/otp/revoke ────────────────────────────────────────────
router.post('/revoke', (req: Request, res: Response) => {
  const { jti } = req.body as { jti?: string };
  if (jti) revokeToken(jti);
  res.json({ ok: true });
});

export default router;
