import { generatePatientSummary, type PatientHealthSummary as SummaryData } from '@/lib/db';
import { PrescriptionStatusBadge } from '@/components/PrescriptionStatusBadge';
import { UserAvatar } from '@/components/UserAvatar';
import { Separator } from '@/components/ui/separator';
import { motion } from 'framer-motion';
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
} from 'lucide-react';
import { useMemo, useState } from 'react';

interface PatientHealthSummaryProps {
  patientId: string;
  patientName?: string;
}

export function PatientHealthSummary({ patientId, patientName }: PatientHealthSummaryProps) {
  const [expandedSection, setExpandedSection] = useState<string | null>(null);

  const summary = useMemo(() => {
    return generatePatientSummary(patientId);
  }, [patientId]);

  if (summary.totalPrescriptions === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        className="clinical-card-static"
      >
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-red-500" />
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
      {/* Narrative summary card */}
      <div className="clinical-card-static gradient-border">
        <div className="flex items-center gap-2 mb-3">
          <Heart className="w-4 h-4 text-red-500" />
          <h3 className="text-sm font-semibold text-foreground">
            Health Summary {patientName ? `— ${patientName}` : ''}
          </h3>
        </div>
        <p className="text-sm text-foreground/80 leading-relaxed" style={{ textWrap: 'pretty' } as React.CSSProperties}>
          {summary.narrativeSummary}
        </p>

        {/* Summary stats row */}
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
      </div>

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

// ── Collapsible section sub-component ───────────────────────────────────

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
        <Clock
          className={`w-3.5 h-3.5 text-muted-foreground transition-transform duration-200 ${
            expanded ? 'rotate-180' : ''
          }`}
          style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0deg)' }}
        />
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
