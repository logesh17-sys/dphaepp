import React, { useState } from 'react';
import { Stethoscope, Plus, X, Search, Activity, AlertCircle, ShieldAlert } from 'lucide-react';
import { generateResponse, getEngine } from '../../lib/webLlm';
import { buildSymptomPrompt } from '../../lib/promptBuilder';
import { Prescription } from '../../types';

interface SymptomCheckerProps {
  history: Prescription[];
}

export const SymptomChecker: React.FC<SymptomCheckerProps> = ({ history }) => {
  const [symptoms, setSymptoms] = useState<string[]>([]);
  const [inputValue, setInputValue] = useState('');
  const [analysis, setAnalysis] = useState<string | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);

  const addSymptom = () => {
    if (inputValue.trim() && !symptoms.includes(inputValue.trim())) {
      setSymptoms([...symptoms, inputValue.trim()]);
      setInputValue('');
    }
  };

  const removeSymptom = (s: string) => {
    setSymptoms(symptoms.filter(sym => sym !== s));
  };

  const runAnalysis = async () => {
    const engine = getEngine();
    if (!engine || symptoms.length === 0) return;

    setIsAnalyzing(true);
    setAnalysis('');

    try {
      const prompt = buildSymptomPrompt(symptoms, history);
      await generateResponse(prompt, (token) => {
        setAnalysis(token);
      });
    } catch (e) {
      setAnalysis("Error analyzing symptoms. Ensure the AI model is loaded.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="clinical-card-static p-0 overflow-hidden flex flex-col h-full bg-background border border-border shadow-xl rounded-2xl">
      {/* Header */}
      <div className="p-5 border-b border-border bg-primary/5 flex items-center gap-4">
        <div className="w-12 h-12 rounded-2xl bg-primary/10 flex items-center justify-center text-primary">
          <Stethoscope className="w-6 h-6" />
        </div>
        <div>
          <h3 className="text-lg font-bold text-foreground">AI Symptom Analysis</h3>
          <p className="text-xs text-muted-foreground uppercase tracking-widest font-medium">Preliminary health insights</p>
        </div>
      </div>

      <div className="flex-1 overflow-y-auto p-6 space-y-6 custom-scrollbar">
        {/* Input Section */}
        <div className="space-y-4">
          <label className="text-sm font-bold text-foreground block px-1">Describe your symptoms</label>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
              <input
                type="text"
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addSymptom()}
                placeholder="e.g., Fever, headache, sore throat"
                className="w-full pl-10 pr-4 py-2.5 bg-muted/30 border border-border rounded-xl text-sm focus:ring-2 focus:ring-primary/20 focus:border-primary outline-none transition-all"
              />
            </div>
            <button
              onClick={addSymptom}
              className="px-4 py-2 bg-primary text-primary-foreground rounded-xl font-bold hover:opacity-90 transition-opacity"
            >
              <Plus className="w-5 h-5" />
            </button>
          </div>

          <div className="flex flex-wrap gap-2 min-h-[40px]">
            {symptoms.map(s => (
              <span key={s} className="inline-flex items-center gap-2 px-3 py-1.5 bg-primary/10 text-primary border border-primary/20 rounded-lg text-xs font-bold animate-in zoom-in-50">
                {s}
                <button onClick={() => removeSymptom(s)} className="hover:text-destructive transition-colors">
                  <X className="w-3.5 h-3.5" />
                </button>
              </span>
            ))}
            {symptoms.length === 0 && (
              <p className="text-xs text-muted-foreground italic px-1 pt-1">No symptoms added yet...</p>
            )}
          </div>
        </div>

        {/* Results Section */}
        {isAnalyzing || analysis ? (
          <div className="space-y-4 animate-in fade-in slide-in-from-bottom-4">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <div className="flex items-center gap-2">
                <Activity className="w-4 h-4 text-primary" />
                <h4 className="text-sm font-bold text-foreground">Analysis Results</h4>
              </div>
              {isAnalyzing && <div className="flex items-center gap-2 text-xs text-primary font-bold animate-pulse">
                <AlertCircle className="w-3 h-3" /> ANALYZING...
              </div>}
            </div>

            <div className="p-5 bg-muted/30 rounded-2xl border border-border/50 text-sm leading-relaxed text-foreground/90 whitespace-pre-wrap font-medium">
              {analysis || "Our AI is analyzing your symptoms and medical context..."}
            </div>

            <div className="p-4 bg-orange-500/10 border border-orange-500/20 rounded-xl flex gap-3">
              <ShieldAlert className="w-5 h-5 text-orange-500 shrink-0" />
              <div>
                <p className="text-[11px] font-bold text-orange-600 uppercase tracking-tight">Medical Disclaimer</p>
                <p className="text-xs text-orange-600/80 mt-0.5 leading-snug">
                  This analysis is for informational purposes only and is not a medical diagnosis. 
                  Always seek the advice of a qualified health provider with any questions regarding a medical condition.
                </p>
              </div>
            </div>
          </div>
        ) : (
          <div className="h-48 flex flex-col items-center justify-center text-center opacity-40 border-2 border-dashed border-border rounded-2xl">
            <Activity className="w-10 h-10 mb-3" />
            <p className="text-sm font-medium">Add symptoms to begin analysis</p>
          </div>
        )}
      </div>

      {/* Footer Action */}
      <div className="p-5 bg-muted/20 border-t border-border">
        <button
          onClick={runAnalysis}
          disabled={symptoms.length === 0 || isAnalyzing}
          className="w-full py-3.5 bg-primary text-primary-foreground rounded-xl font-bold flex items-center justify-center gap-2 hover:opacity-90 disabled:opacity-30 transition-all shadow-lg shadow-primary/20"
        >
          {isAnalyzing ? <Loader2 className="w-5 h-5 animate-spin" /> : <Search className="w-5 h-5" />}
          ANALYZE SYMPTOMS
        </button>
      </div>
    </div>
  );
};
