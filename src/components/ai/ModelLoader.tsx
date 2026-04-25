import React from 'react';
import { Loader2, AlertTriangle, Cpu, ShieldCheck } from 'lucide-react';
import { LoadingProgress } from '../../lib/webLlm';

interface ModelLoaderProps {
  loading: boolean;
  progress: LoadingProgress | null;
  error: string | null;
  onRetry: () => void;
}

export const ModelLoader: React.FC<ModelLoaderProps> = ({ loading, progress, error, onRetry }) => {
  if (error) {
    return (
      <div className="p-6 text-center space-y-4 animate-in fade-in zoom-in">
        <div className="w-16 h-16 bg-destructive/10 rounded-full flex items-center justify-center mx-auto text-destructive">
          <AlertTriangle className="w-8 h-8" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">Model Loading Failed</h3>
          <p className="text-sm text-muted-foreground mt-1">{error}</p>
        </div>
        <button
          onClick={onRetry}
          className="px-6 py-2 bg-primary text-primary-foreground rounded-xl font-medium hover:opacity-90 transition-opacity"
        >
          Retry Loading
        </button>
      </div>
    );
  }

  return (
    <div className="p-8 text-center space-y-6">
      <div className="relative w-20 h-20 mx-auto">
        <div className="absolute inset-0 border-4 border-primary/20 rounded-full" />
        <div 
          className="absolute inset-0 border-4 border-primary rounded-full border-t-transparent animate-spin" 
          style={{ animationDuration: '1.5s' }}
        />
        <div className="absolute inset-0 flex items-center justify-center text-primary">
          <Cpu className="w-8 h-8" />
        </div>
      </div>

      <div className="space-y-2">
        <h3 className="text-xl font-bold text-foreground tracking-tight">Initializing Offline AI</h3>
        <p className="text-sm text-muted-foreground max-w-[280px] mx-auto">
          Downloading medical model to your browser. This only happens once.
        </p>
      </div>

      <div className="space-y-3">
        <div className="h-2 w-full bg-muted rounded-full overflow-hidden">
          <div 
            className="h-full bg-primary transition-all duration-300 ease-out"
            style={{ width: `${(progress?.progress || 0) * 100}%` }}
          />
        </div>
        <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest text-muted-foreground">
          <span>{progress?.text || 'Connecting...'}</span>
          <span>{Math.round((progress?.progress || 0) * 100)}%</span>
        </div>
      </div>

      <div className="flex items-center justify-center gap-2 px-4 py-2 bg-primary/5 rounded-lg border border-primary/10">
        <ShieldCheck className="w-4 h-4 text-primary" />
        <span className="text-xs font-medium text-primary">Data remains 100% on this device</span>
      </div>
    </div>
  );
};
