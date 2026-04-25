/**
 * server/services/retriever.ts
 * Semantic search logic using ChromaDB.
 */

import { embedText } from './embedder.js';
import { getCollection } from './chroma.js';

export interface RetrievalHit {
  text: string;
  meta: any;
  score: number;
  distance: number;
}

export async function retrieveContext(query: string, patientId: string, topK: number = 3): Promise<RetrievalHit[]> {
  try {
    // 1. Embed the user's query
    const queryVector = await embedText(query);

    // 2. Search the patient's private collection
    const collection = await getCollection(patientId);
    const results = await collection.query({
      queryEmbeddings: [queryVector],
      nResults: topK,
      include: ['documents', 'metadatas', 'distances' as any]
    });

    if (!results.documents || !results.documents[0]) return [];

    const docs = results.documents[0];
    const metas = results.metadatas[0];
    const distances = (results as any).distances[0];

    console.log(`[RAG] Searching for: "${query}" (Patient: ${patientId})`);
    
    // Similarity threshold (Distance < 0.75 for moderate match)
    const THRESHOLD = 0.75;
    
    const hits: RetrievalHit[] = docs
      .map((doc, i) => ({
        text: doc as string,
        meta: metas[i],
        score: 1 - (distances[i] as number), // convert cosine distance to similarity
        distance: distances[i] as number
      }))
      .filter(h => {
        const isMatch = h.distance < THRESHOLD;
        console.log(`  - Hit: [${h.meta.diagnosis}] Score: ${h.score.toFixed(4)} Distance: ${h.distance.toFixed(4)} ${isMatch ? '✅' : '❌'}`);
        return isMatch;
      });

    console.log(`[RAG] Found ${hits.length} relevant context chunks.`);
    return hits;
  } catch (error: any) {
    console.error(`[RAG] Retrieval failed for patient ${patientId}:`, error.message);
    return [];
  }
}
