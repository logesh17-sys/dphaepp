import { generatePatientSummary, type PatientHealthSummary as SummaryData } from '@/lib/api';
import {
  generateAISummary,
  askFollowUp,
  type AIChatMessage,
} from '@/lib/aiHealth';
import { PrescriptionStatusBadge } from '@/components/PrescriptionStatusBadge';
import { UserAvatar } from '@/components/UserAvatar';
import { motion, AnimatePresence } from 'framer-motion';
import { format } from 'date-fns';
import {
  Heart,
  Pill,
  Stethoscope,
  Clock,
  CheckCircle2,
  FileText,
  CalendarDays,
  Activity,
  Sparkles,
  Send,
  Loader2,
  MessageCircle,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { useState, useRef, useEffect, useCallback } from 'react';


interface PatientHealthSummaryProps {
  patientId: string;
  patientName?: string;
}

/* ══════════════════════════════════════════════════════════════════
   Main Component
   ══════════════════════════════════════════════════════════════════ */

export function PatientHealthSummary({ patientId, patientName }: PatientHealthSummaryProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);
  const [summary, setSummary] = useState<SummaryData | null>(null);

  useEffect(() => {
    if (!patientId) return;
    generatePatientSummary(patientId).then(setSummary).catch(() => setSummary(null));
  }, [patientId]);

  if (!summary) {
    return (
      <div className="clinical-card-static animate-pulse">
        <div className="h-4 bg-muted rounded w-1/3 mb-3" />
        <div className="h-3 bg-muted rounded w-2/3" />
      </div>
    );
  }

  if (summary.totalPrescriptions === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="clinical-card-static"
      >
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Health Summary</h3>
        </div>
        <p className="text-sm text-muted-foreground">{summary.narrativeSummary}</p>
      </motion.div>
    );
  }

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="space-y-4"
    >
      {/* ── AI Health Summary Card ────────────────────────────── */}
      <AISummaryPanel summary={summary} patientName={patientName} />

      {/* Expandable detail sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active Medications */}
        <SummarySection
          icon={<Pill className="w-4 h-4 text-accent" />}
          title="Active Medications"
          count={summary.activeMedicines.length}
          expanded={expandedSection === 'active'}
          onToggle={() => toggleSection('active')}
          accentColor="text-accent"
          emptyMessage="No active medications"
        >
          {summary.activeMedicines.map((med, i) => (
            <div key={`${med.name}-${i}`} className="py-2.5 border-b border-border last:border-0">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{med.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {med.dosage} · {med.frequency}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1 text-[10px] text-accent font-medium bg-accent/10 rounded-full px-2 py-0.5">
                  <Activity className="w-2.5 h-2.5" /> Active
                </span>
              </div>
              <p className="text-[11px] text-muted-foreground mt-1">
                Prescribed by {med.doctor} · {format(new Date(med.prescribedOn), 'dd MMM yyyy')}
              </p>
            </div>
          ))}
        </SummarySection>

        {/* Diagnosis History */}
        <SummarySection
          icon={<Stethoscope className="w-4 h-4 text-primary" />}
          title="Diagnosis History"
          count={summary.diagnoses.length}
          expanded={expandedSection === 'diagnoses'}
          onToggle={() => toggleSection('diagnoses')}
          accentColor="text-primary"
          emptyMessage="No diagnoses recorded"
        >
          {summary.diagnoses.map((d, i) => (
            <div key={`${d.diagnosis}-${i}`} className="py-2.5 border-b border-border last:border-0">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">{d.diagnosis}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {d.doctor} · {format(new Date(d.date), 'dd MMM yyyy')}
                  </p>
                </div>
                <PrescriptionStatusBadge status={d.status} />
              </div>
            </div>
          ))}
        </SummarySection>

        {/* Completed Medications */}
        {summary.completedMedicines.length > 0 && (
          <SummarySection
            icon={<CheckCircle2 className="w-4 h-4 text-muted-foreground" />}
            title="Completed Medications"
            count={summary.completedMedicines.length}
            expanded={expandedSection === 'completed'}
            onToggle={() => toggleSection('completed')}
            accentColor="text-muted-foreground"
            emptyMessage="No completed medications"
          >
            {summary.completedMedicines.map((med, i) => (
              <div key={`${med.name}-${i}`} className="py-2.5 border-b border-border last:border-0">
                <div>
                  <p className="text-sm font-medium text-foreground">{med.name}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {med.dosage} · {med.duration}
                  </p>
                </div>
                <p className="text-[11px] text-muted-foreground mt-1">
                  Prescribed by {med.doctor} · {format(new Date(med.prescribedOn), 'dd MMM yyyy')}
                </p>
              </div>
            ))}
          </SummarySection>
        )}

        {/* Treating Doctors */}
        <SummarySection
          icon={<FileText className="w-4 h-4 text-primary" />}
          title="Treating Doctors"
          count={summary.treatingDoctors.length}
          expanded={expandedSection === 'doctors'}
          onToggle={() => toggleSection('doctors')}
          accentColor="text-primary"
          emptyMessage="No treating doctors"
        >
          {summary.treatingDoctors.map((doc, i) => (
            <div key={`${doc.name}-${i}`} className="py-2.5 border-b border-border last:border-0 flex items-center gap-3">
              <UserAvatar name={doc.name} role="doctor" size="sm" />
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium text-foreground truncate">{doc.name}</p>
                <p className="text-xs text-muted-foreground">{doc.hospital}</p>
              </div>
              <div className="text-right shrink-0">
                <p className="text-xs text-foreground font-medium tabular-nums">{doc.prescriptionCount} Rx</p>
                <p className="text-[10px] text-muted-foreground">Last: {format(new Date(doc.lastVisit), 'dd MMM yy')}</p>
              </div>
            </div>
          ))}
        </SummarySection>
      </div>

      {/* Timeline */}
      {summary.firstVisit && summary.lastVisit && (
        <div className="clinical-card-static flex items-center gap-3">
          <CalendarDays className="w-4 h-4 text-muted-foreground shrink-0" />
          <div className="text-xs text-muted-foreground">
            <span>Medical history from </span>
            <span className="text-foreground font-medium">{format(new Date(summary.firstVisit), 'dd MMM yyyy')}</span>
            <span> to </span>
            <span className="text-foreground font-medium">{format(new Date(summary.lastVisit), 'dd MMM yyyy')}</span>
          </div>
        </div>
      )}
    </motion.div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   AI Summary Panel
   ══════════════════════════════════════════════════════════════════ */

function AISummaryPanel({
  summary,
  patientName,
}: {
  summary: SummaryData;
  patientName?: string;
}) {
  const [aiSummary, setAiSummary] = useState<string | null>(null);
  const [chatHistory, setChatHistory] = useState<AIChatMessage[]>([]);
  const [question, setQuestion] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [showChat, setShowChat] = useState(false);
  const chatEndRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);

  // Scroll chat to bottom
  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [chatHistory, loading]);

  // Generate AI summary on mount
  const generateSummary = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const result = await generateAISummary(summary, patientName);
      setAiSummary(result);
      setChatHistory([{ role: 'model', text: result, timestamp: Date.now() }]);
    } catch (err: any) {
      setError(err.message || 'Failed to generate AI summary');
    } finally {
      setLoading(false);
    }
  }, [summary, patientName]);

  // Auto-generate on mount
  useEffect(() => {
    if (!aiSummary && !loading) {
      generateSummary();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Send follow-up
  const handleAsk = async () => {
    const q = question.trim();
    if (!q || loading) return;

    const userMsg: AIChatMessage = { role: 'user', text: q, timestamp: Date.now() };
    setChatHistory((prev) => [...prev, userMsg]);
    setQuestion('');
    setLoading(true);
    setError(null);

    try {
      const answer = await askFollowUp(summary, chatHistory, q, patientName);
      setChatHistory((prev) => [...prev, { role: 'model', text: answer, timestamp: Date.now() }]);
    } catch (err: any) {
      setError(err.message || 'Failed to get answer');
    } finally {
      setLoading(false);
      inputRef.current?.focus();
    }
  };

  return (
    <div className="clinical-card-static gradient-border overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between mb-3">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-md bg-gradient-to-br from-amber-500 to-orange-500 flex items-center justify-center">
            <Sparkles className="w-3.5 h-3.5 text-white" />
          </div>
          <h3 className="text-sm font-semibold text-foreground">
            AI Health Summary {patientName ? `— ${patientName}` : ''}
          </h3>
          <span className="text-[10px] bg-primary/10 text-primary px-1.5 py-0.5 rounded-full font-medium">Offline AI</span>
        </div>
        <div className="flex items-center gap-1.5">
          {aiSummary && (
            <button
              onClick={() => setShowChat(!showChat)}
              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium transition-colors ${
                showChat
                  ? 'bg-primary/10 text-primary'
                  : 'text-muted-foreground hover:text-foreground hover:bg-muted/50'
              }`}
            >
              <MessageCircle className="w-3 h-3" />
              Ask follow-up
            </button>
          )}
        </div>
      </div>

      {/* Error */}
      {error && (
        <div className="mb-3 p-2.5 rounded-lg bg-destructive/10 border border-destructive/20 flex items-start gap-2">
          <AlertCircle className="w-3.5 h-3.5 text-destructive shrink-0 mt-0.5" />
          <p className="text-xs text-destructive">{error}</p>
        </div>
      )}

      {/* AI Summary Text */}
      {loading && !aiSummary ? (
        <div className="flex items-center gap-2 py-6 justify-center">
          <Loader2 className="w-4 h-4 animate-spin text-primary" />
          <span className="text-xs text-muted-foreground">Analyzing your health records…</span>
        </div>
      ) : aiSummary ? (
        <div className="text-sm text-foreground/85 leading-relaxed whitespace-pre-wrap ai-summary-text">
          <AIFormattedText text={chatHistory[0]?.text || aiSummary} />
        </div>
      ) : (
        <p className="text-sm text-muted-foreground py-4 text-center">
          {summary.narrativeSummary}
        </p>
      )}

      {/* Summary stats row (always visible) */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mt-4 pt-4 border-t border-border">
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground tabular-nums">{summary.totalPrescriptions}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Prescriptions</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground tabular-nums">{summary.activeMedicines.length}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Active Meds</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground tabular-nums">{summary.diagnoses.length}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Diagnoses</p>
        </div>
        <div className="text-center">
          <p className="text-lg font-semibold text-foreground tabular-nums">{summary.treatingDoctors.length}</p>
          <p className="text-[10px] text-muted-foreground uppercase tracking-wider">Doctors</p>
        </div>
      </div>

      {/* Chat Panel */}
      <AnimatePresence>
        {showChat && aiSummary && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="mt-4"
          >
            <div className="border-t border-border pt-4">
              <div className="flex items-center gap-2 mb-3">
                <MessageCircle className="w-3.5 h-3.5 text-primary" />
                <h4 className="text-xs font-semibold text-foreground">Ask a follow-up question</h4>
              </div>

              {/* Chat messages (skip first summary) */}
              {chatHistory.length > 1 && (
                <div className="max-h-64 overflow-y-auto space-y-3 mb-3 pr-1">
                  {chatHistory.slice(1).map((msg, i) => (
                    <div
                      key={i}
                      className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
                    >
                      <div
                        className={`max-w-[85%] px-3 py-2 rounded-xl text-xs leading-relaxed ${
                          msg.role === 'user'
                            ? 'bg-primary text-primary-foreground rounded-br-sm'
                            : 'bg-muted/60 text-foreground border border-border rounded-bl-sm'
                        }`}
                      >
                        {msg.role === 'model' ? (
                          <AIFormattedText text={msg.text} />
                        ) : (
                          msg.text
                        )}
                      </div>
                    </div>
                  ))}

                  {/* Typing indicator */}
                  {loading && (
                    <div className="flex justify-start">
                      <div className="px-3 py-2 rounded-xl bg-muted/60 border border-border rounded-bl-sm">
                        <div className="flex items-center gap-1">
                          <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '0ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '150ms' }} />
                          <span className="w-1.5 h-1.5 rounded-full bg-primary/60 animate-bounce" style={{ animationDelay: '300ms' }} />
                        </div>
                      </div>
                    </div>
                  )}
                  <div ref={chatEndRef} />
                </div>
              )}

              {/* Input */}
              <div className="flex gap-2">
                <input
                  ref={inputRef}
                  type="text"
                  value={question}
                  onChange={(e) => setQuestion(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && handleAsk()}
                  placeholder="e.g. What side effects should I watch for?"
                  disabled={loading}
                  className="flex-1 px-3 py-2 rounded-lg text-xs bg-background border border-border text-foreground placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 disabled:opacity-50"
                />
                <button
                  onClick={handleAsk}
                  disabled={!question.trim() || loading}
                  className="px-3 py-2 rounded-lg bg-primary text-primary-foreground disabled:opacity-50 hover:opacity-90 transition-opacity"
                >
                  {loading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )}
                </button>
              </div>

              <p className="text-[10px] text-muted-foreground mt-2 text-center">
                AI responses are based on your health records only · Not medical advice
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════════════════════════
   AI Text Formatter (basic markdown-like rendering)
   ══════════════════════════════════════════════════════════════════ */

function AIFormattedText({ text }: { text: string }) {
  // Very simple: bold (**text**), bullet points (• or - or *), line breaks
  const lines = text.split('\n');

  return (
    <div className="space-y-1">
      {lines.map((line, i) => {
        const trimmed = line.trim();
        if (!trimmed) return <div key={i} className="h-1.5" />;

        // Bullet points
        if (/^[-•*]\s/.test(trimmed)) {
          const content = trimmed.replace(/^[-•*]\s+/, '');
          return (
            <div key={i} className="flex gap-2 pl-1">
              <span className="text-primary mt-0.5 shrink-0">•</span>
              <span dangerouslySetInnerHTML={{ __html: boldify(content) }} />
            </div>
          );
        }

        return <p key={i} dangerouslySetInnerHTML={{ __html: boldify(trimmed) }} />;
      })}
    </div>
  );
}

function boldify(text: string): string {
  return text.replace(/\*\*(.+?)\*\*/g, '<strong class="font-semibold text-foreground">$1</strong>');
}

/* ══════════════════════════════════════════════════════════════════
   Collapsible section sub-component
   ══════════════════════════════════════════════════════════════════ */

function SummarySection({
  icon,
  title,
  count,
  expanded,
  onToggle,
  accentColor,
  emptyMessage,
  children,
}: {
  icon: React.ReactNode;
  title: string;
  count: number;
  expanded: boolean;
  onToggle: () => void;
  accentColor: string;
  emptyMessage: string;
  children: React.ReactNode;
}) {
  return (
    <div className="clinical-card-static">
      <button
        onClick={onToggle}
        className="w-full flex items-center justify-between group"
      >
        <div className="flex items-center gap-2">
          {icon}
          <h4 className="text-sm font-semibold text-foreground">{title}</h4>
          <span className={`text-[10px] ${accentColor} font-medium bg-current/10 rounded-full px-1.5 py-0.5 tabular-nums opacity-70`}>
            {count}
          </span>
        </div>
        {expanded ? (
          <ChevronUp className="w-3.5 h-3.5 text-muted-foreground transition-transform duration-200" />
        ) : (
          <ChevronDown className="w-3.5 h-3.5 text-muted-foreground transition-transform duration-200" />
        )}
      </button>

      {expanded && (
        <motion.div
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: 'auto' }}
          transition={{ duration: 0.2 }}
          className="mt-3"
        >
          {count === 0 ? (
            <p className="text-xs text-muted-foreground py-2">{emptyMessage}</p>
          ) : (
            children
          )}
        </motion.div>
      )}
    </div>
  );
}
