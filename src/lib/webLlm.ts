import * as webllm from "@mlc-ai/web-llm";

// Configuration for the model
const MODEL_ID = "Llama-3.2-1B-Instruct-q4f16_1-MLC";

let engine: webllm.MLCEngine | null = null;

export type LoadingProgress = {
  progress: number;
  text: string;
};

export const isWebGPUSupported = async () => {
  return "gpu" in navigator;
};

export const loadModel = async (onProgress: (p: LoadingProgress) => void) => {
  if (engine) return engine;

  try {
    engine = new webllm.MLCEngine();
    engine.setInitProgressCallback((report: webllm.InitProgressReport) => {
      onProgress({
        progress: report.progress,
        text: report.text
      });
    });

    await engine.reload(MODEL_ID);
    return engine;
  } catch (error) {
    console.error("WebLLM Error:", error);
    engine = null;
    throw error;
  }
};

export const generateResponse = async (
  prompt: string,
  onToken: (text: string) => void
) => {
  if (!engine) throw new Error("Model not loaded");

  const messages: webllm.ChatCompletionMessageParam[] = [
    { role: "user", content: prompt }
  ];

  const chunks = await engine.chat.completions.create({
    messages,
    stream: true,
  });

  let fullText = "";
  for await (const chunk of chunks) {
    const content = chunk.choices[0]?.delta?.content || "";
    fullText += content;
    onToken(fullText);
  }

  return fullText;
};

export const getEngine = () => engine;
