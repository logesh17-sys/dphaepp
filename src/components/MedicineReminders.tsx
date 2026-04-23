import { useState, useEffect, useCallback } from 'react';
import { getPrescriptionsByPatient } from '@/lib/db';
import { Bell, BellOff, Plus, Trash2, AlarmCheck } from 'lucide-react';

interface Alarm {
  id: string;
  medicineName: string;
  dosage: string;
  time: string; // "HH:MM"
  enabled: boolean;
}

function getKey(patientId: string) {
  return `dphep_reminders_${patientId}`;
}

function loadAlarms(patientId: string): Alarm[] {
  try {
    return JSON.parse(localStorage.getItem(getKey(patientId)) || '[]');
  } catch { return []; }
}

function saveAlarms(patientId: string, alarms: Alarm[]) {
  localStorage.setItem(getKey(patientId), JSON.stringify(alarms));
}

function generateId() {
  return Math.random().toString(36).slice(2);
}

export function MedicineReminders({ patientId }: { patientId: string }) {
  const [alarms, setAlarms] = useState<Alarm[]>(() => loadAlarms(patientId));
  const [permGranted, setPermGranted] = useState(false);
  const [adding, setAdding] = useState(false);
  const [newTime, setNewTime] = useState('08:00');
  const [newMed, setNewMed] = useState('');
  const [activeMeds, setActiveMeds] = useState<{ name: string; dosage: string }[]>([]);

  // Load active medicines async from backend
  useEffect(() => {
    if (!patientId) return;
    getPrescriptionsByPatient(patientId).then((rxs) => {
      const meds = rxs
        .filter((r) => r.status === 'active')
        .flatMap((r) => r.medicines.map((m) => ({ name: m.name, dosage: m.dosage })));
      setActiveMeds(meds);
    }).catch(() => setActiveMeds([]));
  }, [patientId]);

  // Request notification permission
  useEffect(() => {
    if ('Notification' in window && Notification.permission === 'granted') {
      setPermGranted(true);
    }
  }, []);

  const requestPermission = async () => {
    if ('Notification' in window) {
      const perm = await Notification.requestPermission();
      setPermGranted(perm === 'granted');
    }
  };

  // Check alarms every 60s
  const checkAlarms = useCallback(() => {
    if (!permGranted) return;
    const now = new Date();
    const hhmm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
    alarms.filter(a => a.enabled && a.time === hhmm).forEach(a => {
      new Notification(`💊 Medicine Reminder — DPHePP`, {
        body: `Time to take ${a.medicineName} ${a.dosage}`,
        icon: '/favicon.ico',
      });
    });
  }, [alarms, permGranted]);

  useEffect(() => {
    const id = setInterval(checkAlarms, 60000);
    return () => clearInterval(id);
  }, [checkAlarms]);

  const addAlarm = () => {
    if (!newMed.trim()) return;
    const med = activeMeds.find(m => m.name === newMed) ?? { name: newMed, dosage: '' };
    const alarm: Alarm = {
      id: generateId(),
      medicineName: med.name,
      dosage: med.dosage,
      time: newTime,
      enabled: true,
    };
    const updated = [...alarms, alarm];
    setAlarms(updated);
    saveAlarms(patientId, updated);
    setAdding(false);
    setNewMed('');
  };

  const toggle = (id: string) => {
    const updated = alarms.map(a => a.id === id ? { ...a, enabled: !a.enabled } : a);
    setAlarms(updated);
    saveAlarms(patientId, updated);
  };

  const remove = (id: string) => {
    const updated = alarms.filter(a => a.id !== id);
    setAlarms(updated);
    saveAlarms(patientId, updated);
  };

  return (
    <div className="clinical-card-static space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <AlarmCheck className="w-4 h-4 text-primary" />
          <h3 className="text-sm font-semibold text-foreground">Medicine Reminders</h3>
        </div>
        <button
          onClick={() => setAdding(true)}
          className="flex items-center gap-1.5 px-3 py-1.5 rounded-md bg-primary/10 text-primary text-xs font-medium hover:bg-primary/20 transition-colors"
        >
          <Plus className="w-3.5 h-3.5" /> Add Alarm
        </button>
      </div>

      {!permGranted && (
        <div className="flex items-center justify-between p-3 rounded-md bg-amber-500/10 border border-amber-500/20">
          <div className="flex items-center gap-2 text-xs text-amber-700 dark:text-amber-400">
            <Bell className="w-3.5 h-3.5 shrink-0" />
            Enable browser notifications for alarms to work
          </div>
          <button
            onClick={requestPermission}
            className="text-xs font-medium text-amber-700 dark:text-amber-400 underline whitespace-nowrap"
          >
            Allow
          </button>
        </div>
      )}

      {adding && (
        <div className="p-3 rounded-md border border-border bg-muted/30 space-y-3">
          <p className="text-xs font-semibold text-foreground">New Reminder</p>
          <div className="space-y-2">
            {activeMeds.length > 0 ? (
              <select
                value={newMed}
                onChange={e => setNewMed(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              >
                <option value="">Select medicine…</option>
                {activeMeds.map((m, i) => (
                  <option key={i} value={m.name}>{m.name}</option>
                ))}
                <option value="__custom__">Custom…</option>
              </select>
            ) : (
              <input
                placeholder="Medicine name"
                value={newMed}
                onChange={e => setNewMed(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            )}
            {newMed === '__custom__' && (
              <input
                placeholder="Enter medicine name"
                onChange={e => setNewMed(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            )}
            <div className="flex items-center gap-2">
              <label className="text-xs text-muted-foreground">Alarm time:</label>
              <input
                type="time"
                value={newTime}
                onChange={e => setNewTime(e.target.value)}
                className="px-3 py-1.5 text-sm rounded-md border border-border bg-background text-foreground focus:outline-none focus:ring-2 focus:ring-primary/30"
              />
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={addAlarm} className="flex-1 px-3 py-2 rounded-md bg-primary text-primary-foreground text-xs font-medium hover:opacity-90">
              Save Alarm
            </button>
            <button onClick={() => setAdding(false)} className="px-3 py-2 rounded-md border border-border text-xs text-muted-foreground hover:bg-muted/50">
              Cancel
            </button>
          </div>
        </div>
      )}

      {alarms.length === 0 && !adding && (
        <div className="text-center py-6">
          <BellOff className="w-7 h-7 text-muted-foreground/40 mx-auto mb-2" />
          <p className="text-xs text-muted-foreground">No reminders set. Add one to get notified for each dose.</p>
        </div>
      )}

      <div className="space-y-2">
        {alarms.map(alarm => (
          <div
            key={alarm.id}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-md border transition-colors ${
              alarm.enabled ? 'border-primary/20 bg-primary/5' : 'border-border bg-muted/20 opacity-60'
            }`}
          >
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-foreground truncate">{alarm.medicineName}</p>
              {alarm.dosage && <p className="text-[11px] text-muted-foreground">{alarm.dosage}</p>}
            </div>
            <span className="text-sm font-semibold text-foreground tabular-nums">{alarm.time}</span>
            <button
              onClick={() => toggle(alarm.id)}
              className="text-muted-foreground hover:text-foreground transition-colors"
              title={alarm.enabled ? 'Disable' : 'Enable'}
            >
              {alarm.enabled ? <Bell className="w-4 h-4 text-primary" /> : <BellOff className="w-4 h-4" />}
            </button>
            <button
              onClick={() => remove(alarm.id)}
              className="text-muted-foreground hover:text-destructive transition-colors"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
