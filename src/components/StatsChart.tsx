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
} from 'recharts';
import { useMemo } from 'react';

interface StatsChartProps {
  prescriptions: Prescription[];
}

const COLORS = [
  'hsl(221, 83%, 53%)',
  'hsl(142, 71%, 45%)',
  'hsl(38, 92%, 50%)',
  'hsl(280, 65%, 60%)',
  'hsl(0, 84%, 60%)',
  'hsl(195, 85%, 45%)',
];

export function MonthlyChart({ prescriptions }: StatsChartProps) {
  const data = useMemo(() => {
    const months: { [key: string]: number } = {};
    const now = new Date();

    // Initialize last 6 months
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
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.2, duration: 0.3 }}
      className="clinical-card-static"
    >
      <h3 className="text-sm font-semibold text-foreground mb-4">Prescriptions (Last 6 Months)</h3>
      <div className="h-48">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} margin={{ top: 0, right: 0, left: -20, bottom: 0 }}>
            <XAxis
              dataKey="month"
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }}
            />
            <YAxis
              axisLine={false}
              tickLine={false}
              tick={{ fontSize: 11, fill: 'hsl(215, 16%, 47%)' }}
              allowDecimals={false}
            />
            <Tooltip
              contentStyle={{
                background: 'hsl(var(--card))',
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
                fontSize: '12px',
                boxShadow: 'var(--clinical-shadow)',
              }}
              cursor={{ fill: 'hsl(var(--muted) / 0.5)' }}
            />
            <Bar
              dataKey="count"
              fill="hsl(var(--primary))"
              radius={[4, 4, 0, 0]}
              maxBarSize={40}
            />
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
      // Shorten long diagnoses
      const shortDiag = rx.diagnosis.length > 25 ? rx.diagnosis.slice(0, 22) + '...' : rx.diagnosis;
      diagMap[shortDiag] = (diagMap[shortDiag] || 0) + 1;
    }
    return Object.entries(diagMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, value]) => ({ name, value }));
  }, [prescriptions]);

  if (data.length === 0) return null;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: 0.3, duration: 0.3 }}
      className="clinical-card-static"
    >
      <h3 className="text-sm font-semibold text-foreground mb-4">Top Diagnoses</h3>
      <div className="h-48 flex items-center">
        <div className="w-1/2 h-full">
          <ResponsiveContainer width="100%" height="100%">
            <PieChart>
              <Pie
                data={data}
                cx="50%"
                cy="50%"
                innerRadius={35}
                outerRadius={65}
                paddingAngle={3}
                dataKey="value"
                stroke="none"
              >
                {data.map((_, idx) => (
                  <Cell key={idx} fill={COLORS[idx % COLORS.length]} />
                ))}
              </Pie>
              <Tooltip
                contentStyle={{
                  background: 'hsl(var(--card))',
                  border: '1px solid hsl(var(--border))',
                  borderRadius: '8px',
                  fontSize: '12px',
                  boxShadow: 'var(--clinical-shadow)',
                }}
              />
            </PieChart>
          </ResponsiveContainer>
        </div>
        <div className="w-1/2 space-y-2">
          {data.map((d, i) => (
            <div key={d.name} className="flex items-center gap-2 text-xs">
              <div
                className="w-2.5 h-2.5 rounded-full shrink-0"
                style={{ background: COLORS[i % COLORS.length] }}
              />
              <span className="text-muted-foreground truncate">{d.name}</span>
              <span className="text-foreground font-medium ml-auto tabular-nums">{d.value}</span>
            </div>
          ))}
        </div>
      </div>
    </motion.div>
  );
}
