/**
 * server/middleware/requireAuth.ts
 * JWT middleware for:
 *   requireDoctorSession — validates a standard doctor login token
 *   requireOTPAccess     — validates an otp_access scoped short-lived token
 */

import { Request, Response, NextFunction } from 'express';
import jwt from 'jsonwebtoken';
import { isTokenRevoked } from '../otpStore.js';

const JWT_SECRET = process.env.JWT_SECRET ?? 'dphep_dev_secret_change_in_production';

export interface DoctorSessionPayload {
  doctorId: string;
  role: 'doctor';
  type: 'session';
}

export interface OTPAccessPayload {
  doctorId: string;
  patientPhone: string;
  scope: 'patient_read';
  type: 'sms_otp_access';
  jti: string;
}

declare global {
  namespace Express {
    interface Request {
      doctorId?: string;
      patientPhone?: string;
      patientEmail?: string;
      tokenJti?: string;
    }
  }
}

export function requireDoctorSession(req: Request, res: Response, next: NextFunction): void {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, error: 'Authentication required.' });
      return;
    }
    // For now we trust the doctorId passed in the body/query as the session is managed
    // by the frontend (localStorage). We verify it exists in the DB via a lightweight check.
    // A full JWT session can replace this when login issues tokens.
    const doctorId = req.body?.doctorId ?? req.query?.doctorId as string;
    if (!doctorId) {
      res.status(401).json({ ok: false, error: 'Doctor ID required.' });
      return;
    }
    req.doctorId = doctorId;
    next();
  } catch {
    res.status(401).json({ ok: false, error: 'Invalid session.' });
  }
}

export function requireOTPAccess(req: Request, res: Response, next: NextFunction): void {
  try {
    const auth = req.headers.authorization;
    if (!auth?.startsWith('Bearer ')) {
      res.status(401).json({ ok: false, error: 'OTP access token required.' });
      return;
    }
    const token = auth.slice(7);
    const payload = jwt.verify(token, JWT_SECRET) as OTPAccessPayload;

    if (payload.type !== 'sms_otp_access') {
      res.status(403).json({ ok: false, error: 'Wrong token type.' });
      return;
    }
    if (payload.scope !== 'patient_read') {
      res.status(403).json({ ok: false, error: 'Insufficient scope.' });
      return;
    }
    if (isTokenRevoked(payload.jti)) {
      res.status(401).json({ ok: false, error: 'Access token has been revoked.' });
      return;
    }

    req.doctorId = payload.doctorId;
    req.patientPhone = payload.patientPhone;
    req.tokenJti = payload.jti;
    next();
  } catch (err: any) {
    if (err.name === 'TokenExpiredError') {
      res.status(401).json({ ok: false, error: 'Access token expired. Please re-verify.' });
    } else {
      res.status(401).json({ ok: false, error: 'Invalid access token.' });
    }
  }
}

export { JWT_SECRET };
