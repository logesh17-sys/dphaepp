import { useState, useEffect } from 'react';
import { Circle, CalendarOff, Clock3 } from 'lucide-react';
import { format, addDays } from 'date-fns';

export type AvailabilityStatus =
  | { type: 'available' }
  | { type: 'leave'; until: string }
  | { type: 'busy' };

function getKey(doctorId: string) {
  return `dphep_availability_${doctorId}`;
}

export function loadAvailability(doctorId: string): AvailabilityStatus {
  try {
    const raw = localStorage.getItem(getKey(doctorId));
    if (raw) return JSON.parse(raw);
  } catch { /* ignore */ }
  return { type: 'available' };
}

export function saveAvailability(doctorId: string, status: AvailabilityStatus) {
  localStorage.setItem(getKey(doctorId), JSON.stringify(status));
}

/* ── Read-only badge (for prescription cards / patient view) ── */
export function AvailabilityBadge({ doctorId }: { doctorId: string }) {
  const [status] = useState<AvailabilityStatus>(() => loadAvailability(doctorId));

  if (status.type === 'available') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-green-500/10 text-green-600 border border-green-500/20">
        <Circle className="w-2 h-2 fill-current" /> Available today
      </span>
    );
  }
  if (status.type === 'leave') {
    return (
      <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-orange-500/10 text-orange-600 border border-orange-500/20">
        <CalendarOff className="w-2.5 h-2.5" />
        On leave until {status.until ? format(new Date(status.until), 'EEE d MMM') : '—'}
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[11px] font-medium bg-amber-500/10 text-amber-600 border border-amber-500/20">
      <Clock3 className="w-2.5 h-2.5" /> Busy — appointments only
    </span>
  );
}

/* ── Editor (for doctor profile / sidebar) ── */
export function DoctorAvailabilityEditor({ doctorId }: { doctorId: string }) {
  const [status, setStatus] = useState<AvailabilityStatus>(() => loadAvailability(doctorId));
  const [leaveDate, setLeaveDate] = useState<string>(
    format(addDays(new Date(), 3), 'yyyy-MM-dd')
  );
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (status.type === 'leave') {
      setLeaveDate((status as { type: 'leave'; until: string }).until?.split('T')[0] ?? format(addDays(new Date(), 3), 'yyyy-MM-dd'));
    }
  }, [status]);

  const handleSave = () => {
    const toSave: AvailabilityStatus =
      status.type === 'leave' ? { type: 'leave', until: leaveDate } : status;
    saveAvailability(doctorId, toSave);
    setStatus(toSave);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <div className="clinical-card-static">
      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
        {/* Title */}
        <h3 className="text-sm font-semibold text-foreground whitespace-nowrap shrink-0">Availability Status</h3>

        {/* Radio options — horizontal row */}
        <div className="flex flex-wrap gap-2 flex-1">
          {[
            { label: 'Available today', value: 'available', icon: '🟢' },
            { label: 'On leave', value: 'leave', icon: '🟠' },
            { label: 'Busy — appointments only', value: 'busy', icon: '🟡' },
          ].map((opt) => (
            <label
              key={opt.value}
              className={`inline-flex items-center gap-2 px-3 py-2 rounded-lg cursor-pointer border text-xs font-medium transition-colors ${
                status.type === opt.value
                  ? 'border-primary/40 bg-primary/8 text-primary'
                  : 'border-border hover:bg-muted/50 text-muted-foreground'
              }`}
            >
              <input
                type="radio"
                name="availability"
                value={opt.value}
                checked={status.type === opt.value}
                onChange={() => setStatus({ type: opt.value as AvailabilityStatus['type'] } as AvailabilityStatus)}
                className="sr-only"
              />
              <span className="text-sm">{opt.icon}</span>
              {opt.label}
            </label>
          ))}
        </div>

        {/* Leave date (only when on-leave selected) */}
        {status.type === 'leave' && (
          <input
            type="date"
            value={leaveDate}
            min={format(new Date(), 'yyyy-MM-dd')}
            onChange={(e) => setLeaveDate(e.target.value)}
            className="px-3 py-2 text-xs rounded-lg border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30 shrink-0 w-36"
          />
        )}

        {/* Save button */}
        <button
          onClick={handleSave}
          className="px-5 py-2 rounded-lg bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity whitespace-nowrap shrink-0"
        >
          {saved ? '✓ Saved' : 'Update'}
        </button>

        {/* Current badge */}
        <div className="shrink-0">
          <AvailabilityBadge doctorId={doctorId} />
        </div>
      </div>
    </div>
  );
}
