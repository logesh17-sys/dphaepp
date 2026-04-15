/**
 * AI Health Summary module — powered by Google Gemini API.
 *
 * Uses the patient's structured health data from db.ts to generate
 * a professional clinical summary and answer follow-up questions.
 */

import type { PatientHealthSummary } from '@/lib/db';

const STORAGE_KEY = 'dphep_gemini_key';

/* ── API key management ──────────────────────────────────────────── */

export function getGeminiKey(): string | null {
  return localStorage.getItem(STORAGE_KEY);
}

export function setGeminiKey(key: string) {
  localStorage.setItem(STORAGE_KEY, key);
}

export function clearGeminiKey() {
  localStorage.removeItem(STORAGE_KEY);
}

/* ── Build a clinical context string from structured data ──────── */

function buildClinicalContext(summary: PatientHealthSummary, patientName?: string): string {
  const parts: string[] = [];

  parts.push(`=== PATIENT HEALTH RECORD${patientName ? ` — ${patientName}` : ''} ===`);
  parts.push('');

  // Overview
  parts.push(`Total Prescriptions: ${summary.totalPrescriptions}`);
  parts.push(`Total Medicines Prescribed: ${summary.totalMedicines}`);
  parts.push(`Active Medications: ${summary.activeMedicines.length}`);
  parts.push(`Completed Medications: ${summary.completedMedicines.length}`);
  if (summary.firstVisit) parts.push(`First Visit: ${summary.firstVisit}`);
  if (summary.lastVisit) parts.push(`Latest Visit: ${summary.lastVisit}`);
  parts.push('');

  // Diagnoses
  if (summary.diagnoses.length > 0) {
    parts.push('--- DIAGNOSIS HISTORY ---');
    summary.diagnoses.forEach((d) => {
      parts.push(`• ${d.diagnosis} — diagnosed ${d.date} by ${d.doctor} [${d.status}]`);
    });
    parts.push('');
  }

  // Active Medications
  if (summary.activeMedicines.length > 0) {
    parts.push('--- ACTIVE MEDICATIONS ---');
    summary.activeMedicines.forEach((m) => {
      parts.push(`• ${m.name} (${m.dosage}, ${m.frequency}) — prescribed ${m.prescribedOn} by ${m.doctor}`);
    });
    parts.push('');
  }

  // Completed Medications
  if (summary.completedMedicines.length > 0) {
    parts.push('--- COMPLETED MEDICATIONS ---');
    summary.completedMedicines.forEach((m) => {
      parts.push(`• ${m.name} (${m.dosage}, ${m.duration}) — prescribed ${m.prescribedOn} by ${m.doctor}`);
    });
    parts.push('');
  }

  // Treating Doctors
  if (summary.treatingDoctors.length > 0) {
    parts.push('--- TREATING DOCTORS ---');
    summary.treatingDoctors.forEach((d) => {
      parts.push(`• ${d.name} at ${d.hospital} — ${d.prescriptionCount} prescriptions, last visit ${d.lastVisit}`);
    });
    parts.push('');
  }

  return parts.join('\n');
}

/* ── System prompt for the AI ──────────────────────────────────── */

const SYSTEM_PROMPT = `You are DPHePP AI Health Assistant, a friendly and professional clinical summariser embedded inside the Digital Patient Health & e-Prescription Portal (DPHePP).

Your role:
1. When first shown a patient's health record, generate a clear, empathetic, easy-to-read health summary written for the PATIENT (not a doctor). Use simple language. Highlight key takeaways: active conditions, current medicines, next steps.
2. When the patient asks follow-up questions, answer based ONLY on the provided health data. Do NOT diagnose or prescribe — remind them to consult their doctor for clinical decisions.
3. Keep responses concise (3-5 short paragraphs max for summaries, 1-3 paragraphs for follow-ups).
4. Use bullet points and bold key terms where helpful.
5. If asked about something not in the health data, say "I don't have that information in your records. Please consult your treating doctor."

Important: You are a summariser, NOT a medical advisor. Never give medical advice beyond what's stated in the records.`;

/* ── Chat message type ─────────────────────────────────────────── */

export interface AIChatMessage {
  role: 'user' | 'model';
  text: string;
  timestamp: number;
}

/* ── Call Gemini API ───────────────────────────────────────────── */

async function callGemini(
  apiKey: string,
  history: { role: string; parts: { text: string }[] }[],
  userMessage: string
): Promise<string> {
  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.0-flash:generateContent?key=${apiKey}`;

  const body = {
    system_instruction: {
      parts: [{ text: SYSTEM_PROMPT }],
    },
    contents: [
      ...history,
      { role: 'user', parts: [{ text: userMessage }] },
    ],
    generationConfig: {
      temperature: 0.4,
      maxOutputTokens: 1024,
      topP: 0.9,
    },
  };

  const res = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });

  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(
      err?.error?.message || `Gemini API error: ${res.status} ${res.statusText}`
    );
  }

  const data = await res.json();
  const text =
    data?.candidates?.[0]?.content?.parts?.[0]?.text || 'No response generated.';
  return text;
}

/* ── Generate initial AI summary ───────────────────────────────── */

export async function generateAISummary(
  summary: PatientHealthSummary,
  patientName?: string
): Promise<string> {
  const apiKey = getGeminiKey();
  if (!apiKey) throw new Error('GEMINI_API_KEY_MISSING');

  const context = buildClinicalContext(summary, patientName);
  const prompt = `Here is my health record data:\n\n${context}\n\nPlease generate a comprehensive, patient-friendly health summary for me.`;

  return callGemini(apiKey, [], prompt);
}

/* ── Follow-up Q&A ─────────────────────────────────────────────── */

export async function askFollowUp(
  summary: PatientHealthSummary,
  chatHistory: AIChatMessage[],
  question: string,
  patientName?: string
): Promise<string> {
  const apiKey = getGeminiKey();
  if (!apiKey) throw new Error('GEMINI_API_KEY_MISSING');

  const context = buildClinicalContext(summary, patientName);

  // Build the Gemini-format history
  const history: { role: string; parts: { text: string }[] }[] = [
    {
      role: 'user',
      parts: [{ text: `Here is my health record data:\n\n${context}\n\nPlease generate a comprehensive, patient-friendly health summary for me.` }],
    },
  ];

  // Add prior exchanges
  for (const msg of chatHistory) {
    history.push({
      role: msg.role === 'model' ? 'model' : 'user',
      parts: [{ text: msg.text }],
    });
  }

  return callGemini(apiKey, history, question);
}
