/**
 * server/services/chunker.ts
 * Converts a prescription object into a human-readable sentence block for embedding.
 */

import { DBPrescription } from '../db.js';

function formatDate(isoString: string): string {
  return new Date(isoString).toLocaleDateString('en-GB', {
    day: 'numeric',
    month: 'short',
    year: 'numeric'
  });
}

export function buildChunk(rx: DBPrescription): string {
  const meds = rx.medicines.map(m =>
    `${m.name} at ${m.dosage}, ${m.frequency} for ${m.duration}`
  ).join('; ');

  return `
    Prescription date: ${formatDate(rx.createdAt)}.
    Doctor: ${rx.doctorName} at ${rx.hospitalName}.
    Diagnosis: ${rx.diagnosis}.
    Medicines prescribed: ${meds}.
    Instructions: ${rx.instructions || 'none'}.
    Remarks: ${rx.remarks || 'none'}.
  `.trim().replace(/\s+/g, ' ');
}
