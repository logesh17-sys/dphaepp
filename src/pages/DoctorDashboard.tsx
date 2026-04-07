import DashboardLayout from '@/components/DashboardLayout';
import PrescriptionCard from '@/components/PrescriptionCard';
import { useAuth } from '@/contexts/AuthContext';
import { getPrescriptionsByDoctor } from '@/lib/db';
import { motion } from 'framer-motion';
import { FileText, Users, TrendingUp } from 'lucide-react';
import { useMemo } from 'react';

const DoctorDashboard = () => {
  const { currentUser } = useAuth();

  const prescriptions = useMemo(() => {
    if (!currentUser) return [];
    return getPrescriptionsByDoctor(currentUser.id);
  }, [currentUser]);

  // Compute real stats
  const stats = useMemo(() => {
    const total = prescriptions.length;
    const now = new Date();

    const thisMonth = prescriptions.filter((rx) => {
      const d = new Date(rx.createdAt);
      return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
    }).length;

    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const thisWeek = prescriptions.filter((rx) => new Date(rx.createdAt) >= startOfWeek).length;

    // Count unique patients this month
    const uniquePatients = new Set(
      prescriptions
        .filter((rx) => {
          const d = new Date(rx.createdAt);
          return d.getMonth() === now.getMonth() && d.getFullYear() === now.getFullYear();
        })
        .map((rx) => rx.patientId)
    ).size;

    return [
      { label: 'Total Prescriptions', value: String(total), icon: FileText },
      { label: 'Patients This Month', value: String(uniquePatients), icon: Users },
      { label: 'This Week', value: String(thisWeek), icon: TrendingUp },
    ];
  }, [prescriptions]);

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-8">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">Dashboard</h1>
          <p className="text-sm text-muted-foreground mt-1">Overview of your clinical activity</p>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.2 }}
              className="clinical-card"
              style={{ cursor: 'default' }}
              onMouseEnter={(e) => e.currentTarget.style.transform = 'none'}
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{stat.label}</p>
                  <p className="text-2xl font-semibold text-foreground mt-1 tabular-nums">{stat.value}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <stat.icon className="w-5 h-5 text-primary" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Recent prescriptions */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Prescriptions</h2>
          <div className="space-y-3">
            {prescriptions.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">
                No prescriptions yet. Issue your first prescription to get started.
              </p>
            ) : (
              prescriptions.slice(0, 5).map((rx) => (
                <PrescriptionCard key={rx.id} prescription={rx} basePath="/doctor" />
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
