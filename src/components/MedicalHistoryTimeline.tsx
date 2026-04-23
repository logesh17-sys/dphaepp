import { useState, useEffect } from 'react';
import { getPrescriptionsByPatient } from '@/lib/db';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { Activity, CheckCircle, Clock, Stethoscope } from 'lucide-react';
import { PrescriptionStatusBadge } from '@/components/PrescriptionStatusBadge';
import type { Prescription } from '@/types';

export function MedicalHistoryTimeline({ patientId }: { patientId: string }) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);

  useEffect(() => {
    if (!patientId) return;
    getPrescriptionsByPatient(patientId).then(setPrescriptions).catch(() => setPrescriptions([]));
  }, [patientId]);

  if (prescriptions.length === 0) {
    return (
      <div className="text-center py-10 clinical-card-static">
        <Activity className="w-8 h-8 text-muted-foreground/40 mx-auto mb-2" />
        <p className="text-sm text-muted-foreground">No medical history recorded yet.</p>
      </div>
    );
  }

  // Show oldest → newest
  const sorted = [...prescriptions].sort(
    (a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()
  );

  return (
    <div className="relative">
      {/* vertical line */}
      <div className="absolute left-[22px] top-6 bottom-6 w-px bg-border" />

      <div className="space-y-6">
        {sorted.map((rx, i) => (
          <motion.div
            key={rx.id}
            initial={{ opacity: 0, x: -12 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: i * 0.06, duration: 0.25 }}
            className="flex gap-4"
          >
            {/* Node */}
            <div className="relative z-10 shrink-0 mt-1">
              <div
                className={`w-11 h-11 rounded-full flex items-center justify-center border-2 ${
                  rx.status === 'active'
                    ? 'bg-primary/10 border-primary text-primary'
                    : 'bg-muted border-border text-muted-foreground'
                }`}
              >
                {rx.status === 'active' ? (
                  <Clock className="w-4 h-4" />
                ) : (
                  <CheckCircle className="w-4 h-4" />
                )}
              </div>
            </div>

            {/* Card */}
            <div className="flex-1 clinical-card-static pb-4">
              <div className="flex items-start justify-between gap-2 flex-wrap mb-2">
                <div>
                  <p className="text-xs text-muted-foreground mb-0.5">
                    {format(new Date(rx.createdAt), 'dd MMM yyyy, h:mm a')}
                  </p>
                  <h4 className="text-sm font-semibold text-foreground leading-snug">
                    {rx.diagnosis}
                  </h4>
                </div>
                <PrescriptionStatusBadge status={rx.status ?? 'active'} />
              </div>

              {/* Doctor */}
              <div className="flex items-center gap-1.5 mb-3 text-xs text-muted-foreground">
                <Stethoscope className="w-3.5 h-3.5" />
                <span>{rx.doctorName} · {rx.hospitalName}</span>
              </div>

              {/* Medicines */}
              <div className="flex flex-wrap gap-1.5">
                {rx.medicines.map((m, j) => (
                  <span
                    key={j}
                    className="px-2 py-0.5 rounded-md bg-primary/8 text-primary border border-primary/15 text-[11px] font-medium"
                  >
                    {m.name} {m.dosage}
                  </span>
                ))}
              </div>

              {rx.instructions && (
                <p className="mt-2 text-[11px] text-muted-foreground italic border-t border-border pt-2">
                  {rx.instructions}
                </p>
              )}
            </div>
          </motion.div>
        ))}
      </div>
    </div>
  );
}
