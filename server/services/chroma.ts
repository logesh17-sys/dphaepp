/**
 * server/services/chroma.ts
 * ChromaDB client setup and collection isolation.
 */

import { ChromaClient } from 'chromadb';

const CHROMA_URL = process.env.CHROMA_URL || 'http://localhost:8000';

export const chroma = new ChromaClient({
  path: CHROMA_URL
});

/**
 * Each patient gets their own isolated collection to prevent data leakage.
 */
export async function getCollection(patientId: string) {
  try {
    // Sanitize ID for collection name (must be alphanumeric/underscore/hyphen, 3-63 chars)
    const sanitizedId = patientId.replace(/[^a-zA-Z0-9]/g, '_');
    const collectionName = `patient_${sanitizedId}`.slice(0, 63);

    return await chroma.getOrCreateCollection({
      name: collectionName,
      metadata: { 'hnsw:space': 'cosine' },
      embeddingFunction: { generate: async () => [] } // We handle embeddings manually
    });
  } catch (error: any) {
    console.error('Failed to get Chroma collection:', error.message);
    throw new Error('ChromaDB connection failed. Is the Chroma server running on port 8000?');
  }
}
