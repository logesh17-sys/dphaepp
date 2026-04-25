/**
 * server/services/promptBuilder.ts
 * Templates for medical history Q&A.
 */

import { RetrievalHit } from './retriever.js';

export function buildSystemPrompt(): string {
  return `You are MedScript AI, a medical records assistant.
You answer questions about a specific patient's prescription history using ONLY the context provided below.

Rules you must always follow:
1. ONLY use information from the CONTEXT section.
2. Never invent medicines, diagnoses, dates, or doctor names.
3. If the answer is not in the context, say clearly:
   "This information is not available in your prescription records." Do not guess.
4. Always mention the date of the prescription when relevant.
5. For questions about counts (e.g. "how many times"), count precisely from the context and give the exact number.
6. For recent visit questions, always identify the LATEST date prescription in the context.
7. Format your answer clearly. Use bullet points for lists.
8. Keep answers concise — under 150 words unless detail is needed.`;
}

export function buildUserPrompt(query: string, hits: RetrievalHit[]): string {
  if (!hits.length) {
    return `CONTEXT:
No matching prescription records found.

QUESTION: ${query}`;
  }

  const contextBlock = hits.map((h, i) =>
    `--- Record ${i + 1} (similarity: ${(h.score * 100).toFixed(0)}%) ---
${h.text}`
  ).join('\n\n');

  return `CONTEXT:
${contextBlock}

QUESTION: ${query}

Answer based strictly on the context above.`;
}
