/**
 * src/components/ai/PrescriptionChat/MessageList.tsx
 * Renders the sequence of user and AI messages.
 */

import React from 'react';
import { UserAvatar } from '@/components/UserAvatar';
import { SourceBadges, Source } from './SourceBadges';
import { Bot } from 'lucide-react';

export interface Message {
  role: 'user' | 'assistant';
  content: string;
  sources?: Source[];
}

interface Props {
  messages: Message[];
  isGenerating: boolean;
  scrollRef: React.RefObject<HTMLDivElement>;
}

export const MessageList: React.FC<Props> = ({ messages, isGenerating, scrollRef }) => {
  return (
    <div 
      ref={scrollRef}
      className="flex-1 overflow-y-auto p-4 space-y-6 scroll-smooth"
    >
      {messages.length === 0 && (
        <div className="h-full flex flex-col items-center justify-center text-center opacity-40 px-8">
          <Bot className="w-12 h-12 mb-4" />
          <h4 className="text-sm font-semibold">Ready to help</h4>
          <p className="text-xs mt-1">Ask about your medications, past visits, or specific diagnoses.</p>
        </div>
      )}

      {messages.map((msg, idx) => (
        <div 
          key={idx}
          className={`flex gap-3 ${msg.role === 'user' ? 'flex-row-reverse' : ''} animate-in fade-in slide-in-from-bottom-2 duration-300`}
        >
          <div className="flex-shrink-0">
            {msg.role === 'user' ? (
              <UserAvatar name="Patient" role="patient" size="sm" />
            ) : (
              <div className="w-8 h-8 rounded-full bg-accent flex items-center justify-center shadow-lg">
                <Bot className="w-4 h-4 text-white" />
              </div>
            )}
          </div>
          
          <div className={`flex flex-col max-w-[80%] ${msg.role === 'user' ? 'items-end' : 'items-start'}`}>
            <div className={`px-4 py-2.5 rounded-2xl text-sm leading-relaxed shadow-sm ${
              msg.role === 'user' 
                ? 'bg-muted text-foreground rounded-tr-none' 
                : 'bg-card border border-border text-foreground rounded-tl-none'
            }`}>
              {msg.content || (isGenerating && idx === messages.length - 1 ? (
                <span className="flex gap-1 py-1">
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:-0.3s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce [animation-delay:-0.15s]" />
                  <span className="w-1.5 h-1.5 rounded-full bg-accent animate-bounce" />
                </span>
              ) : null)}
            </div>
            
            {msg.sources && msg.sources.length > 0 && (
              <SourceBadges sources={msg.sources} />
            )}
          </div>
        </div>
      ))}
    </div>
  );
};
