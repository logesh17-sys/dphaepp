/**
 * src/components/ai/PrescriptionChat/index.tsx
 * Main RAG Chat Interface component.
 */

import React, { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { 
  Send, Bot, X, Maximize2, Minimize2, 
  ShieldCheck, AlertCircle, Sparkles 
} from 'lucide-react';
import { Message, MessageList } from './MessageList';
import { PipelineStrip, PipelineStep } from './PipelineStrip';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';

interface Props {
  patientId: string;
}

export const PrescriptionChat: React.FC<Props> = ({ patientId }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [isMaximized, setIsMaximized] = useState(false);
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentStep, setCurrentStep] = useState<PipelineStep>(null);
  const [error, setError] = useState<string | null>(null);
  
  const scrollRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  // Auto-scroll to bottom
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isGenerating]);

  const handleSend = async () => {
    if (!input.trim() || isGenerating) return;

    const query = input.trim();
    setInput('');
    setError(null);
    setMessages(prev => [...prev, { role: 'user', content: query }]);
    setIsGenerating(true);

    // Pipeline visualization simulation (first 3 steps happen on server, we simulate the progress)
    setCurrentStep('embed');
    
    try {
      const response = await fetch('/api/rag/query', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ query, patientId })
      });

      if (!response.ok) {
        const errData = await response.json();
        throw new Error(errData.error || 'Failed to query RAG pipeline');
      }

      // Start processing stream
      setCurrentStep('generate');
      
      const reader = response.body?.getReader();
      const decoder = new TextDecoder();
      if (!reader) throw new Error('Stream reader not available');

      setMessages(prev => [...prev, { role: 'assistant', content: '' }]);
      let accumulatedText = '';
      let buffer = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split('\n\n');
        buffer = lines.pop() || '';

        for (const line of lines) {
          if (!line.startsWith('data: ')) continue;
          
          try {
            const data = JSON.parse(line.slice(6));
            
            if (data.delta) {
              setCurrentStep('stream');
              accumulatedText += data.delta;
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1].content = accumulatedText;
                return updated;
              });
            }

            if (data.done) {
              setMessages(prev => {
                const updated = [...prev];
                updated[updated.length - 1].sources = data.sources;
                return updated;
              });
              setCurrentStep(null);
            }
            
            if (data.error) throw new Error(data.error);
          } catch (e) {
            console.warn('Failed to parse SSE line:', line);
          }
        }
      }

    } catch (err: any) {
      console.error('Chat error:', err);
      setError(err.message);
      setMessages(prev => [...prev, { 
        role: 'assistant', 
        content: "I'm sorry, I encountered an error connecting to the local AI engine. Please ensure Ollama and ChromaDB are running." 
      }]);
    } finally {
      setIsGenerating(false);
      setCurrentStep(null);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const suggestedQuestions = [
    "What is the dosage of my medicine?",
    "When was my last visit?",
    "Who was the doctor for my cold?",
    "List all my medications.",
    "What are the remarks for my test?",
    "How many prescriptions do I have?"
  ];

  return (
    <>
      {/* Floating Trigger */}
      <button
        onClick={() => setIsOpen(true)}
        className={`fixed bottom-6 right-6 w-14 h-14 rounded-full bg-accent text-white shadow-2xl flex items-center justify-center transition-all duration-500 hover:scale-110 active:scale-95 z-50 ${isOpen ? 'scale-0 opacity-0' : 'scale-100 opacity-100'}`}
      >
        <Sparkles className="w-6 h-6" />
        <span className="absolute -top-1 -right-1 w-4 h-4 bg-green-500 border-2 border-background rounded-full animate-pulse" />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            initial={{ opacity: 0, scale: 0.9, y: 20 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.9, y: 20 }}
            className={`fixed bottom-6 right-6 bg-card border border-border shadow-2xl rounded-2xl overflow-hidden flex flex-col z-50 transition-all duration-300 ${isMaximized ? 'w-[800px] h-[80vh]' : 'w-[400px] h-[600px]'}`}
          >
            {/* Header */}
            <div className="p-4 border-b border-border bg-muted/30 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-accent/10 flex items-center justify-center text-accent">
                  <Bot className="w-6 h-6" />
                </div>
                <div>
                  <h3 className="text-sm font-bold flex items-center gap-2">
                    MedScript AI Assistant
                    <span className="w-2 h-2 rounded-full bg-green-500" title="Ollama Active" />
                  </h3>
                  <p className="text-[10px] text-muted-foreground font-medium uppercase tracking-wider">
                    llama3.2:3b · Local RAG Pipeline
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1">
                <button 
                  onClick={() => setIsMaximized(!isMaximized)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground"
                >
                  {isMaximized ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
                </button>
                <button 
                  onClick={() => setIsOpen(false)}
                  className="p-2 hover:bg-muted rounded-lg transition-colors text-muted-foreground"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Content Area */}
            <div className="flex-1 flex overflow-hidden">
              {/* Sidebar (Only on maximized) */}
              {isMaximized && (
                <div className="w-64 border-r border-border bg-muted/10 p-4 overflow-y-auto hidden md:block">
                  <h4 className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mb-4">Try Asking</h4>
                  <div className="space-y-2">
                    {suggestedQuestions.map((q, i) => (
                      <button
                        key={i}
                        onClick={() => setInput(q)}
                        className="w-full text-left p-3 rounded-xl border border-border bg-card hover:border-accent hover:text-accent transition-all text-xs font-medium"
                      >
                        {q}
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Chat Area */}
              <div className="flex-1 flex flex-col overflow-hidden relative">
                <MessageList 
                  messages={messages} 
                  isGenerating={isGenerating} 
                  scrollRef={scrollRef} 
                />
                
                <PipelineStrip currentStep={currentStep} />
                
                {error && (
                  <div className="mx-4 mb-2 p-2 bg-destructive/10 border border-destructive/20 rounded-lg flex items-center gap-2 text-xs text-destructive">
                    <AlertCircle className="w-3.5 h-3.5" />
                    <span>{error}</span>
                  </div>
                )}

                <div className="p-4 pt-2">
                  <form 
                    onSubmit={(e) => { e.preventDefault(); handleSend(); }}
                    className="relative"
                  >
                    <Textarea
                      ref={inputRef}
                      value={input}
                      onChange={(e) => setInput(e.target.value)}
                      onKeyDown={handleKeyDown}
                      placeholder="Type your medical question..."
                      className="pr-12 min-h-[50px] max-h-[150px] resize-none py-3 px-4 rounded-2xl bg-muted/50 border-border focus:ring-accent"
                    />
                    <Button
                      type="submit"
                      disabled={!input.trim() || isGenerating}
                      size="icon"
                      className="absolute right-2 bottom-2 w-8 h-8 rounded-xl shadow-lg transition-transform active:scale-95"
                    >
                      <Send className="w-4 h-4" />
                    </Button>
                  </form>
                  <div className="mt-3 flex items-center justify-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-green-500" />
                    <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">
                      ChromaDB · 100% Private
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
