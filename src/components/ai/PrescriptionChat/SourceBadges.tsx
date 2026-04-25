/**
 * src/components/ai/PrescriptionChat/SourceBadges.tsx
 * Renders small badges for each prescription record used as context.
 */

import React from 'react';
import { FileText, Calendar, User } from 'lucide-react';

export interface Source {
  date: string;
  diagnosis: string;
  doctor: string;
  score: string;
}

interface Props {
  sources: Source[];
}

export const SourceBadges: React.FC<Props> = ({ sources }) => {
  if (!sources || sources.length === 0) return null;

  return (
    <div className="mt-4 flex flex-wrap gap-2 animate-in fade-in slide-in-from-bottom-2 duration-500">
      {sources.map((source, idx) => (
        <div 
          key={idx}
          className="flex items-center gap-2 px-2 py-1 bg-accent/10 border border-accent/20 rounded-md text-[10px] font-medium text-accent"
          title={`Similarity: ${source.score}`}
        >
          <Calendar className="w-2.5 h-2.5" />
          <span>{new Date(source.date).toLocaleDateString('en-GB', { day: 'numeric', month: 'short' })}</span>
          <span className="opacity-40">|</span>
          <FileText className="w-2.5 h-2.5" />
          <span className="truncate max-w-[80px]">{source.diagnosis}</span>
        </div>
      ))}
    </div>
  );
};
