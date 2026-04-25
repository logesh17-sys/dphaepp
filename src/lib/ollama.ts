/**
 * src/lib/ollama.ts
 * Service for interacting with a locally running Ollama instance.
 */

const OLLAMA_URL = 'http://localhost:11434';

export interface OllamaResponse {
  model: string;
  created_at: string;
  response: string;
  done: boolean;
}

/**
 * Checks if Ollama is accessible at localhost:11434
 */
export async function checkOllamaStatus(): Promise<boolean> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/tags`, {
      method: 'GET',
    });
    return response.ok;
  } catch (error) {
    return false;
  }
}

/**
 * Generates a response using the Ollama /api/generate endpoint.
 * Supports streaming via callback.
 */
export async function generateOllamaResponse(
  prompt: string,
  onToken: (token: string) => void,
  model: string = 'llama3.2'
): Promise<string> {
  try {
    const response = await fetch(`${OLLAMA_URL}/api/generate`, {
      method: 'POST',
      body: JSON.stringify({
        model,
        prompt,
        stream: true,
      }),
    });

    if (!response.ok) {
      throw new Error(`Ollama error: ${response.statusText}`);
    }

    const reader = response.body?.getReader();
    if (!reader) throw new Error('ReadableStream not supported');

    let fullText = '';
    const decoder = new TextDecoder();

    while (true) {
      const { done, value } = await reader.read();
      if (done) break;

      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');

      for (const line of lines) {
        if (!line.trim()) continue;
        try {
          const json = JSON.parse(line) as OllamaResponse;
          fullText += json.response;
          onToken(fullText);
        } catch (e) {
          console.warn('Failed to parse Ollama chunk:', line);
        }
      }
    }

    return fullText;
  } catch (error: any) {
    console.error('Ollama generation failed:', error);
    throw error;
  }
}
