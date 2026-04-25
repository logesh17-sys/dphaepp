/**
 * src/components/ai/PrescriptionChat/PipelineStrip.tsx
 * Visualizes the 5-step RAG pipeline process.
 */

import React from 'react';
import { motion } from 'framer-motion';

export type PipelineStep = 'embed' | 'search' | 'inject' | 'generate' | 'stream' | null;

interface Props {
  currentStep: PipelineStep;
}

const STEPS = [
  { id: 'embed', label: 'Embed Query' },
  { id: 'search', label: 'Vector Search' },
  { id: 'inject', label: 'Context Inject' },
  { id: 'generate', label: 'Ollama Generate' },
  { id: 'stream', label: 'Stream Response' },
];

export const PipelineStrip: React.FC<Props> = ({ currentStep }) => {
  if (!currentStep) return null;

  const activeIndex = STEPS.findIndex(s => s.id === currentStep);

  return (
    <div className="px-4 py-2 bg-muted/30 border-t border-border flex items-center justify-between gap-1">
      {STEPS.map((step, idx) => {
        const isActive = idx <= activeIndex;
        const isCurrent = idx === activeIndex;

        return (
          <div key={step.id} className="flex-1 flex flex-col items-center gap-1.5">
            <div className={`h-1 w-full rounded-full transition-all duration-500 ${
              isActive ? 'bg-accent' : 'bg-muted-foreground/20'
            }`}>
              {isCurrent && (
                <motion.div 
                  layoutId="active-bar"
                  className="h-full bg-accent shadow-[0_0_8px_rgba(249,115,22,0.5)]"
                />
              )}
            </div>
            <span className={`text-[8px] font-bold uppercase tracking-widest transition-colors ${
              isActive ? 'text-accent' : 'text-muted-foreground/40'
            }`}>
              {step.label}
            </span>
          </div>
        );
      })}
    </div>
  );
};
