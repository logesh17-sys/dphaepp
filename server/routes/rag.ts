/**
 * server/routes/rag.ts
 * API endpoints for Retrieval-Augmented Generation.
 */

import { Router } from 'express';
import { retrieveContext } from '../services/retriever.js';
import { generateAnswer } from '../services/generator.js';
import ollama from 'ollama';
import { buildSystemPrompt, buildUserPrompt } from '../services/promptBuilder.js';

const router = Router();

// Middleware placeholder for authentication (in a real app, this would verify JWT)
const authenticate = (req: any, res: any, next: any) => {
  // For this demo, we assume the client sends a patientId or it's in the session
  // In the real app, we'd get this from the JWT token
  next();
};

/**
 * POST /api/rag/query
 * Streaming RAG endpoint
 */
router.post('/query', authenticate, async (req, res) => {
  const { query, patientId } = req.body;

  if (!query || query.trim().length < 2) {
    return res.status(400).json({ error: 'Query too short' });
  }
  if (query.length > 500) {
    return res.status(400).json({ error: 'Query too long' });
  }
  if (!patientId) {
    return res.status(400).json({ error: 'Patient ID required' });
  }

  try {
    // 1. Retrieve relevant prescription chunks
    const hits = await retrieveContext(query, patientId, 4);

    // 2. Stream LLM response
    await generateAnswer(query, hits, res);
  } catch (err) {
    console.error('RAG route error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'RAG pipeline failed' });
    }
  }
});

/**
 * POST /api/rag/query/sync
 * Non-streaming RAG endpoint
 */
router.post('/query/sync', authenticate, async (req, res) => {
  const { query, patientId } = req.body;
  
  if (!query || !patientId) {
    return res.status(400).json({ error: 'Missing query or patientId' });
  }

  try {
    const hits = await retrieveContext(query, patientId, 4);

    const response = await ollama.chat({
      model: process.env.OLLAMA_LLM_MODEL || 'llama3.2:3b',
      stream: false,
      options: { temperature: 0.1, num_predict: 512 },
      messages: [
        { role: 'system', content: buildSystemPrompt() },
        { role: 'user',   content: buildUserPrompt(query, hits) }
      ]
    });

    res.json({
      ok: true,
      answer: response.message.content,
      sources: hits.map(h => ({
        date: h.meta.date,
        diagnosis: h.meta.diagnosis,
        doctor: h.meta.doctor_name,
        score: (h.score * 100).toFixed(0) + '%'
      }))
    });
  } catch (err: any) {
    res.status(500).json({ ok: false, error: err.message });
  }
});

export default router;
