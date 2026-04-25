/**
 * server/index.ts
 * Express entry point — starts the DPHePP backend on port 3001.
 */

import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import { seedDemoData } from './db.js';
import authRouter from './routes/auth.js';
import prescriptionsRouter from './routes/prescriptions.js';
import otpRouter from './routes/otp.js';
import patientsRouter from './routes/patients.js';
import ragRouter from './routes/rag.js';

const app = express();
const PORT = process.env.PORT ?? 3001;

// ── Middleware ─────────────────────────────────────────────────────
app.use(cors({
  origin: [
    'http://localhost:5173',
    'http://localhost:4173',
    'http://localhost:8080',
    'http://192.168.1.4:8080',
  ],
}));
app.use(express.json());

// ── Seed on startup ────────────────────────────────────────────────
seedDemoData();
console.log('✅ Database seeded / verified');

// ── Routes ─────────────────────────────────────────────────────────
app.use('/api/auth', authRouter);
app.use('/api/prescriptions', prescriptionsRouter);
app.use('/api/otp', otpRouter);
app.use('/api/patients', patientsRouter);
app.use('/api/rag', ragRouter);

// ── Health check ───────────────────────────────────────────────────
app.get('/api/health', (_req, res) => {
  res.json({ ok: true, message: 'DPHePP API is running', ts: new Date().toISOString() });
});

// ── Start ──────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`🚀 DPHePP backend running at http://localhost:${PORT}`);
  console.log(`   Database: server/data/dphep.db`);
  if (!process.env.SMTP_USER || !process.env.SMTP_PASS) {
    console.log('⚠️  SMTP not configured — Email OTPs will be logged to console (dev mode)');
  }
  if (!process.env.FAST2SMS_API_KEY) {
    console.log('⚠️  Fast2SMS not configured');
  }
});
