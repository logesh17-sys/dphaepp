import React, { useState, useRef, useEffect } from 'react';
import { Send, X, Bot, User, Loader2, Sparkles, ShieldCheck, Maximize2, Minimize2 } from 'lucide-react';
import { loadModel, generateResponse, LoadingProgress, isWebGPUSupported } from '../../lib/webLlm';
import { buildMedicalPrompt } from '../../lib/promptBuilder';
import { Prescription } from '../../types';
import { ModelLoader } from './ModelLoader';

interface Message {
  role: 'user' | 'assistant';
  content: string;
}

interface ChatInterfaceProps {
  prescriptions: Prescription[];
}

export const ChatInterface: React.FC<ChatInterfaceProps> = ({ prescriptions }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [aiProvider, setAiProvider] = useState<'webllm' | 'ollama' | null>(null);
  const [loadingModel, setLoadingModel] = useState(false);
  const [modelReady, setModelReady] = useState(false);
  const [loadingProgress, setLoadingProgress] = useState<LoadingProgress | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const initAI = async () => {
    // 1. Check for Ollama first
    const { checkOllamaStatus } = await import('../../lib/ollama');
    const hasOllama = await checkOllamaStatus();

    if (hasOllama) {
      setAiProvider('ollama');
      setModelReady(true);
      return;
    }

    // 2. Fallback to WebLLM
    const supported = await isWebGPUSupported();
    if (!supported) {
      setError("WebGPU is not supported in this browser. Please use Chrome 113+ or Edge 113+.");
      return;
    }

    setLoadingModel(true);
    setAiProvider('webllm');
    try {
      await loadModel((p) => setLoadingProgress(p));
      setModelReady(true);
      setLoadingModel(false);
    } catch (e) {
      setError("Failed to load AI model. Please check your internet connection and reload.");
      setLoadingModel(false);
    }
  };

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return;

    if (!modelReady) {
      await initAI();
      if (error) return;
    }

    const userMsg = input.trim();
    setInput('');
    setMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    setIsGenerating(true);

    try {
      const prompt = buildMedicalPrompt(prescriptions, userMsg);
      
      // Add empty assistant message to stream into
      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);

      if (aiProvider === 'ollama') {
        const { generateOllamaResponse } = await import('../../lib/ollama');
        await generateOllamaResponse(prompt, (token) => {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1].content = token;
            return updated;
          });
        });
      } else {
        await generateResponse(prompt, (token) => {
          setMessages(prev => {
            const updated = [...prev];
            updated[updated.length - 1].content = token;
            return updated;
          });
        });
      }

    } catch (e: any) {
      const fallbackMsg = e.message?.includes('Ollama') 
        ? "Failed to connect to local Ollama instance."
        : "I'm sorry, I encountered an error processing your request.";
      setMessages(prev => [...prev, { role: 'assistant', content: fallbackMsg }]);
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <>
      {/* Floating Bubble */}
      <button
        onClick={() => {
          setIsOpen(true);
          if (!modelReady && !loadingModel) initAI();
        }}
        className={`fixed bottom-6 right-6 w-16 h-16 rounded-full bg-primary text-primary-foreground shadow-2xl flex items-center justify-center transition-all duration-500 hover:scale-110 z-50 ${isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <Bot className="w-8 h-8" />
        <div className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 border-2 border-background rounded-full animate-pulse" />
      </button>

      {/* Chat Window */}
      <div className={`fixed transition-all duration-500 z-50 overflow-hidden bg-background border border-border shadow-2xl flex flex-col ${
        isOpen ? 'opacity-100 scale-100' : 'opacity-0 scale-95 pointer-events-none'
      } ${
        isMaximized 
          ? 'inset-6 rounded-3xl' 
          : 'bottom-6 right-6 w-[420px] h-[600px] max-h-[calc(100vh-48px)] rounded-2xl'
      }`}>
        {/* Header */}
        <div className="p-4 border-b border-border bg-primary/5 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-primary flex items-center justify-center text-primary-foreground">
              <Bot className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-foreground flex items-center gap-2">
                MedScript AI Assistant
                {modelReady && <span className="w-2 h-2 rounded-full bg-green-500" />}
              </h3>
              <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                {aiProvider === 'ollama' ? 'Ollama (Local)' : 'WebLLM (In-Browser)'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <button 
              onClick={() => setIsMaximized(!isMaximized)}
              className="p-2 hover:bg-primary/10 rounded-lg text-muted-foreground transition-colors"
            >
              {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
            </button>
            <button 
              onClick={() => setIsOpen(false)}
              className="p-2 hover:bg-destructive/10 hover:text-destructive rounded-lg text-muted-foreground transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 overflow-hidden flex flex-col">
          {loadingModel ? (
            <ModelLoader loading={true} progress={loadingProgress} error={error} onRetry={initAI} />
          ) : !modelReady && error ? (
            <ModelLoader loading={false} progress={null} error={error} onRetry={initAI} />
          ) : (
            <div ref={scrollRef} className="flex-1 overflow-y-auto p-4 space-y-4 custom-scrollbar bg-dots">
              {messages.length === 0 && (
                <div className="h-full flex flex-col items-center justify-center text-center p-8 space-y-4">
                  <div className="w-16 h-16 bg-primary/10 rounded-3xl flex items-center justify-center text-primary animate-bounce-slow">
                    <Sparkles className="w-8 h-8" />
                  </div>
                  <div className="space-y-2">
                    <h4 className="text-lg font-bold text-foreground">How can I help you today?</h4>
                    <p className="text-sm text-muted-foreground">Ask me about your prescriptions, symptoms, or general medical info.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-2 w-full max-w-[280px]">
                    {[
                      "What are my current medicines?",
                      "Which doctors have I visited?",
                      "When was my last diagnosis?"
                    ].map((q) => (
                      <button
                        key={q}
                        onClick={() => setInput(q)}
                        className="text-xs font-medium p-3 rounded-xl border border-border hover:bg-primary/5 hover:border-primary/30 transition-all text-left"
                      >
                        "{q}"
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {messages.map((m, i) => (
                <div key={i} className={`flex ${m.role === 'user' ? 'justify-end' : 'justify-start'} animate-in slide-in-from-bottom-2`}>
                  <div className={`flex gap-3 max-w-[85%] ${m.role === 'user' ? 'flex-row-reverse' : ''}`}>
                    <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${
                      m.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-muted text-muted-foreground'
                    }`}>
                      {m.role === 'user' ? <User className="w-4 h-4" /> : <Bot className="w-4 h-4" />}
                    </div>
                    <div className={`p-3 rounded-2xl text-sm leading-relaxed ${
                      m.role === 'user' 
                        ? 'bg-primary text-primary-foreground rounded-tr-none shadow-lg shadow-primary/20' 
                        : 'bg-muted/50 text-foreground rounded-tl-none border border-border/50'
                    }`}>
                      {m.content || <Loader2 className="w-4 h-4 animate-spin opacity-50" />}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Footer / Input */}
        <div className="p-4 border-t border-border bg-background">
          <form 
            onSubmit={(e) => { e.preventDefault(); handleSend(); }}
            className="relative"
          >
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={modelReady ? "Type your question..." : "Waiting for AI model..."}
              disabled={loadingModel || isGenerating}
              className="w-full pl-4 pr-12 py-3 bg-muted/30 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-primary/20 focus:border-primary transition-all disabled:opacity-50"
            />
            <button
              disabled={!input.trim() || isGenerating || loadingModel}
              className="absolute right-2 top-1/2 -translate-y-1/2 p-2 bg-primary text-primary-foreground rounded-lg hover:opacity-90 disabled:opacity-30 transition-all"
            >
              {isGenerating ? <Loader2 className="w-4 h-4 animate-spin" /> : <Send className="w-4 h-4" />}
            </button>
          </form>
          <div className="mt-3 flex items-center justify-center gap-2">
            <ShieldCheck className="w-3.5 h-3.5 text-green-500" />
            <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
              {aiProvider === 'ollama' ? 'Local Ollama Engine' : 'In-Browser LLM'} • 100% Private
            </span>
          </div>
        </div>
      </div>
    </>
  );
};
