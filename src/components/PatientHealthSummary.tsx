import { generatePatientSummary, type PatientHealthSummary as SummaryData } from '@/lib/api';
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
  Loader2,
  ChevronDown,
  ChevronUp,
  AlertCircle,
} from 'lucide-react';
import { useState, useEffect } from 'react';


interface PatientHealthSummaryProps {
  patientId: string;
  patientName?: string;
  onIssuePrescription?: () => void;
}

/* ══════════════════════════════════════════════════════════════════
   Main Component
   ══════════════════════════════════════════════════════════════════ */

export function PatientHealthSummary({ patientId, patientName, onIssuePrescription }: PatientHealthSummaryProps) {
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
        
        {onIssuePrescription && (
          <div className="mt-6">
            <button
              onClick={onIssuePrescription}
              className="w-full py-2.5 px-4 bg-primary text-primary-foreground rounded-lg font-semibold text-sm flex items-center justify-center gap-2 hover:bg-primary/90 transition-all shadow-md shadow-primary/20"
            >
              <Activity className="w-4 h-4" />
              Issue First Prescription
            </button>
          </div>
        )}
      </motion.div>
    );
  }

  const toggleSection = (section: string) => {
    setExpandedSection(expandedSection === section ? null : section);
  };

  const allRemarks = Array.from(
    new Set(summary.treatingDoctors.flatMap((doc) => doc.remarks || []))
  ).filter(Boolean);

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.15 }}
      className="space-y-4"
    >
      {/* ── Medical History Summary Card ────────────────────────────── */}
      <div className="clinical-card-static border-primary/20 bg-primary/5">
        <div className="flex items-center gap-2 mb-3">
          <FileText className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-bold text-foreground">Medical History Summary</h3>
        </div>
        <p className="text-xs leading-relaxed text-foreground/90">
          {summary.narrativeSummary}
        </p>
        <div className="mt-4 pt-3 border-t border-primary/10 flex items-center justify-between">
          <span className="text-[10px] text-muted-foreground italic font-medium">Verified Medical Record</span>
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-1.5">
              <span className="w-1.5 h-1.5 rounded-full bg-primary" />
              <span className="text-[10px] font-bold text-foreground uppercase tracking-wider">{summary.totalPrescriptions} Total Records</span>
            </div>
          </div>
        </div>
      </div>

      {/* Expandable detail sections */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Active Medications, etc. (existing content) */}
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
                <span className="inline-flex items-center gap-1 text-[10px] text-red-600 font-medium bg-red-500/10 rounded-full px-2 py-0.5">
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

        {/* Remarks */}
        <SummarySection
          icon={<AlertCircle className="w-4 h-4 text-red-600" />}
          title="Remarks"
          count={allRemarks.length}
          expanded={expandedSection === 'remarks'}
          onToggle={() => toggleSection('remarks')}
          accentColor="text-red-600"
          emptyMessage="No remarks found"
        >
          {allRemarks.length > 0 ? (
            <div className="py-2.5">
              <ul className="space-y-2">
                {allRemarks.map((r, i) => (
                  <li key={i} className="flex gap-2 items-start bg-red-600/5 rounded-md p-2.5 border border-red-600/10">
                    <span className="text-red-600/60 mt-0.5">•</span>
                    <span className="text-xs text-foreground/85 leading-relaxed">{r}</span>
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <div className="py-4 flex flex-col items-center justify-center text-center">
              <p className="text-xs text-muted-foreground">No special remarks or allergies listed by treating doctors.</p>
            </div>
          )}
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

      {/* Action Button */}
      {onIssuePrescription && (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.3 }}
          className="pt-2"
        >
          <button
            onClick={onIssuePrescription}
            className="w-full py-4 px-6 bg-red-600 text-white rounded-xl font-bold text-base flex items-center justify-center gap-3 hover:bg-red-700 transition-all shadow-lg shadow-red-600/20 active:scale-[0.98]"
          >
            <Stethoscope className="w-5 h-5" />
            Issue New Prescription
          </button>
        </motion.div>
      )}
    </motion.div>
  );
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
            <div className="max-h-[200px] overflow-y-auto pr-2" style={{ scrollbarWidth: 'thin' }}>
              {children}
            </div>
          )}
        </motion.div>
      )}
    </div>
  );
}
