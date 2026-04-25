import { Prescription } from '@/types';
import { motion } from 'framer-motion';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  PieChart,
  Pie,
  Cell,
  LineChart,
  Line,
  CartesianGrid,
} from 'recharts';
import { useMemo } from 'react';
import { startOfWeek, subWeeks, format, isWithinInterval, endOfWeek } from 'date-fns';

interface StatsChartProps {
  prescriptions: Prescription[];
}

const COLORS = [
  'hsl(221, 83%, 53%)',
  'hsl(142, 71%, 45%)',
  'hsl(0, 84%, 60%)',
  'hsl(280, 65%, 60%)',
  'hsl(355, 85%, 55%)',
  'hsl(195, 85%, 45%)',
];

const tooltipStyle = {
  contentStyle: {
    background: 'hsl(var(--card))',
    border: '1px solid hsl(var(--border))',
    borderRadius: '8px',
    fontSize: '12px',
    boxShadow: 'var(--clinical-shadow)',
    color: '#EF4444',
  },
  labelStyle: { color: '#EF4444' },
  itemStyle: { color: '#EF4444' },
};

export function MonthlyChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const months: { [key: string]: number } = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = d.toLocaleString('default', { month: 'short' });
      months[key] = 0;
    }
    for (const rx of prescriptions) {
      const d = new Date(rx.createdAt);
      const key = d.toLocaleString('default', { month: 'short' });
      if (key in months) months[key]++;
    }
    return Object.entries(months).map(([month, count]) => ({ month, count }));
  }, [prescriptions]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2, duration: 0.3 }} className="clinical-card-static">
      <h3 className="text-sm font-semibold text-foreground mb-4">Prescriptions (Last 6 Months)</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }} allowDecimals={false} />
            <Tooltip {...tooltipStyle} cursor={{ fill: 'hsl(var(--muted) / 0.5)' }} />
            <Bar dataKey="count" fill="hsl(var(--primary))" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

export function DiagnosisChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const diagMap: { [key: string]: number } = {};
    for (const rx of prescriptions) {
      const shortDiag = rx.diagnosis.length > 25 ? rx.diagnosis.slice(0, 22) + '...' : rx.diagnosis;
      diagMap[shortDiag] = (diagMap[shortDiag] || 0) + 1;
    }
    return Object.entries(diagMap).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([name, value]) => ({ name, value }));
  }, [prescriptions]);

  if (data.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.3 }} className="clinical-card-static">
      <h3 className="text-sm font-semibold text-foreground mb-4">Top Diagnoses</h3>
      <div className="h-48 flex items-center">
        <div className="w-1/2 h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie data={data} cx="50%" cy="50%" innerRadius={35} outerRadius={65} paddingAngle={3} dataKey="value" stroke="none">
                {data.map((_, idx) => <Cell key={idx} fill={COLORS[idx % COLORS.length]} />)}
              </Pie>
              <Tooltip {...tooltipStyle} />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="w-1/2 space-y-2">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2 text-xs">
              <div className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: COLORS[i % COLORS.length] }} />
              <span className="text-muted-foreground truncate">{d.name}</span>
              <span className="text-foreground font-medium ml-auto tabular-nums">{d.value}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}

/* ── NEW: Top Prescribed Medicines ── */
export function TopMedicinesChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const map: Record<string, number> = {};
    for (const rx of prescriptions) {
      for (const med of rx.medicines) {
        const name = med.name.replace(/\s*\d+.*$/, '').trim();
        map[name] = (map[name] || 0) + 1;
      }
    }
    return Object.entries(map).sort((a, b) => b[1] - a[1]).slice(0, 8)
      .map(([name, count]) => ({ name: name.length > 18 ? name.slice(0, 16) + '…' : name, count }));
  }, [prescriptions]);

  if (data.length === 0) return null;

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.2 }} className="clinical-card-static">
      <h3 className="text-sm font-semibold text-foreground mb-4">Most Prescribed Medicines</h3>
      <div className="h-56">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }}>
            <XAxis type="number" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} allowDecimals={false} />
            <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} width={100} />
            <Tooltip {...tooltipStyle} cursor={{ fill: 'hsl(var(--muted)/0.5)' }} />
            <Bar dataKey="count" fill="hsl(var(--accent))" radius={[0, 4, 4, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

/* ── NEW: Weekly Prescription Load ── */
export function WeeklyLoadChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const now = new Date();
    return Array.from({ length: 8 }, (_, i) => {
      const weekStart = startOfWeek(subWeeks(now, 7 - i));
      const weekEnd = endOfWeek(weekStart);
      const count = prescriptions.filter(rx =>
        isWithinInterval(new Date(rx.createdAt), { start: weekStart, end: weekEnd })
      ).length;
      return { week: format(weekStart, 'dd MMM'), count };
    });
  }, [prescriptions]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }} className="clinical-card-static">
      <h3 className="text-sm font-semibold text-foreground mb-4">Weekly Prescription Load (Last 8 Weeks)</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <LineChart data={data} margin={{ top: 4, right: 8, left: -20, bottom: 0 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
            <XAxis dataKey="week" axisLine={false} tickLine={false} tick={{ fontSize: 10, fill: 'hsl(215,16%,47%)' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} allowDecimals={false} />
            <Tooltip {...tooltipStyle} />
            <Line type="monotone" dataKey="count" stroke="hsl(var(--primary))" strokeWidth={2} dot={{ fill: 'hsl(var(--primary))', r: 3 }} activeDot={{ r: 5 }} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}

/* ── NEW: Unique Patients per Month ── */
export function PatientDemographicsChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const months: Record<string, Set<string>> = {};
    const now = new Date();
    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      months[format(d, 'MMM')] = new Set();
    }
    for (const rx of prescriptions) {
      const key = format(new Date(rx.createdAt), 'MMM');
      if (key in months) months[key].add(rx.patientId);
    }
    return Object.entries(months).map(([month, set]) => ({ month, patients: set.size }));
  }, [prescriptions]);

  return (
    <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }} className="clinical-card-static">
      <h3 className="text-sm font-semibold text-foreground mb-4">Unique Patients per Month</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} />
            <YAxis axisLine={false} tickLine={false} tick={{ fontSize: 11, fill: 'hsl(215,16%,47%)' }} allowDecimals={false} />
            <Tooltip {...tooltipStyle} cursor={{ fill: 'hsl(var(--muted)/0.5)' }} />
            <Bar dataKey="patients" fill="hsl(280, 65%, 60%)" radius={[4, 4, 0, 0]} maxBarSize={40} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </motion.div>
  );
}
