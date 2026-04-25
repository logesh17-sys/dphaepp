/**
 * server/services/embedder.ts
 * Generates embeddings using Ollama's nomic-embed-text model.
 */

import ollama from 'ollama';

const EMBED_MODEL = process.env.OLLAMA_EMBED_MODEL || 'nomic-embed-text';

export async function embedText(text: string): Promise<number[]> {
  try {
    const response = await ollama.embeddings({
      model: EMBED_MODEL,
      prompt: text
    });
    return response.embedding;
  } catch (error: any) {
    console.error('Failed to generate embedding:', error.message);
    throw new Error('Embedding generation failed. Is Ollama running and the model pulled?');
  }
}

export async function embedBatch(texts: string[]): Promise<number[][]> {
  // Process in parallel for speed
  return await Promise.all(texts.map(embedText));
}
