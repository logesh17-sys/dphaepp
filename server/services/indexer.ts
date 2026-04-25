/**
 * server/services/indexer.ts
 * Logic for indexing and deleting prescription vectors.
 */

import { embedText } from './embedder.js';
import { getCollection } from './chroma.js';
import { buildChunk } from './chunker.js';
import { DBPrescription } from '../db.js';

export async function indexPrescription(rx: DBPrescription): Promise<void> {
  try {
    const collection = await getCollection(rx.patientId);

    const chunk = buildChunk(rx);
    const vector = await embedText(chunk);

    await collection.upsert({
      ids: [rx.id],
      embeddings: [vector],
      documents: [chunk],
      metadatas: [{
        prescription_id: rx.id,
        patient_id:      rx.patientId,
        doctor_name:     rx.doctorName,
        hospital:        rx.hospitalName,
        diagnosis:       rx.diagnosis,
        date:            new Date(rx.createdAt).toISOString(),
        medicines:       JSON.stringify(rx.medicines)
      }]
    });

    console.log(`[RAG] Indexed prescription ${rx.id} for patient ${rx.patientId}`);
  } catch (error: any) {
    console.error(`[RAG] Indexing failed for RX ${rx.id}:`, error.message);
    // Don't throw - we don't want to crash the main DB transaction
  }
}

export async function deleteIndex(prescriptionId: string, patientId: string): Promise<void> {
  try {
    const collection = await getCollection(patientId);
    await collection.delete({ ids: [prescriptionId] });
    console.log(`[RAG] Deleted index for RX ${prescriptionId}`);
  } catch (error: any) {
    console.error(`[RAG] Index deletion failed for RX ${prescriptionId}:`, error.message);
  }
}
