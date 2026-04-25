/**
 * server/services/generator.ts
 * Streams LLM responses from Ollama to the client via SSE.
 */

import ollama from 'ollama';
import { Response } from 'express';
import { buildSystemPrompt, buildUserPrompt } from './promptBuilder.js';
import { RetrievalHit } from './retriever.js';

const LLM_MODEL = process.env.OLLAMA_LLM_MODEL || 'llama3.2:3b';

export async function generateAnswer(query: string, hits: RetrievalHit[], res: Response): Promise<void> {
  try {
    const system = buildSystemPrompt();
    const user = buildUserPrompt(query, hits);

    const stream = await ollama.chat({
      model: LLM_MODEL,
      stream: true,
      options: {
        temperature: 0.1, // LOW -> factual
        top_p: 0.9,
        num_predict: 512,
      },
      messages: [
        { role: 'system', content: system },
        { role: 'user',   content: user   }
      ]
    });

    // Set SSE headers if not already set
    if (!res.headersSent) {
      res.setHeader('Content-Type', 'text/event-stream');
      res.setHeader('Cache-Control', 'no-cache');
      res.setHeader('Connection', 'keep-alive');
      res.setHeader('X-Accel-Buffering', 'no');
    }

    let fullText = '';
    for await (const chunk of stream) {
      const delta = chunk.message.content;
      fullText += delta;
      res.write(`data: ${JSON.stringify({ delta })}\n\n`);
    }

    // Send metadata at the end
    res.write(`data: ${JSON.stringify({
      done: true,
      sources: hits.map(h => ({
        date:      h.meta.date,
        diagnosis: h.meta.diagnosis,
        doctor:    h.meta.doctor_name,
        score:     (h.score * 100).toFixed(0) + '%'
      }))
    })}\n\n`);
    
    res.end();
  } catch (error: any) {
    console.error('[RAG] Generation failed:', error.message);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Generation failed' });
    } else {
      res.write(`data: ${JSON.stringify({ error: 'Generation failed mid-stream' })}\n\n`);
      res.end();
    }
  }
}
