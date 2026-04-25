import DashboardLayout from '@/components/DashboardLayout';
import PrescriptionCard from '@/components/PrescriptionCard';
import { useAuth } from '@/contexts/AuthContext';
import { MonthlyChart, DiagnosisChart, TopMedicinesChart, WeeklyLoadChart, PatientDemographicsChart } from '@/components/StatsChart';
import { DoctorAvailabilityEditor } from '@/components/DoctorAvailability';
import { motion } from 'framer-motion';
import { FileText, Users, TrendingUp, BarChart2, ShieldCheck } from 'lucide-react';
import { useMemo, useState } from 'react';
import { format } from 'date-fns';
import { useDoctorPrescriptions } from '@/hooks/usePrescriptions';
import { useNavigate, Link } from 'react-router-dom';


function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const DoctorDashboard = () => {
  const { currentUser } = useAuth();
  const [showAnalytics, setShowAnalytics] = useState(false);
  const navigate = useNavigate();

  const { prescriptions } = useDoctorPrescriptions(currentUser?.id);

  const stats = useMemo(() => {
    const total = prescriptions.length;
    const now = new Date();
    const startOfWeek = new Date(now);
    startOfWeek.setDate(now.getDate() - now.getDay());
    startOfWeek.setHours(0, 0, 0, 0);
    const thisWeek = prescriptions.filter((rx) => new Date(rx.createdAt) >= startOfWeek).length;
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
        {/* Greeting */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {getGreeting()}, {currentUser.name}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {format(new Date(), 'EEEE, d MMMM yyyy')} · Overview of your clinical activity
          </p>
        </motion.div>

        {/* Stats */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {stats.map((stat, i) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05, duration: 0.2 }}
              className="clinical-card-static"
            >
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wider font-medium">{stat.label}</p>
                  <p className="text-2xl font-semibold text-foreground mt-1 tabular-nums animate-count-up">{stat.value}</p>
                </div>
                <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
                  <stat.icon className="w-5 h-5 text-primary" />
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Availability — full-width horizontal */}
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.15 }}>
          <DoctorAvailabilityEditor doctorId={currentUser.id} />
        </motion.div>

        {/* Patient Access */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.18 }}
        >
          <div
            className="p-5 rounded-2xl transition-all duration-300 border border-border group relative overflow-hidden"
            style={{
              background: 'linear-gradient(135deg, rgba(239,68,68,0.06), rgba(225,29,72,0.04))',
              boxShadow: 'var(--clinical-shadow)'
            }}
          >
            <div className="absolute top-0 right-0 p-3 opacity-10 group-hover:opacity-20 transition-opacity">
              <ShieldCheck className="w-16 h-16 text-red-500" />
            </div>

            <div className="w-12 h-12 rounded-xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-4 group-hover:scale-110 transition-transform">
              <ShieldCheck className="w-6 h-6 text-red-500" />
            </div>

            <h3 className="text-lg font-bold text-foreground mb-1">Patient Access via OTP</h3>
            <p className="text-xs text-muted-foreground mb-5 leading-relaxed">
              Securely view a patient's full medical history using 2-factor email authentication.
            </p>

            <Link
              to="/doctor/patient-access"
              className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-red-500 text-white text-xs font-bold hover:bg-red-600 transition-colors shadow-lg shadow-red-500/25"
            >
              Start Verification →
            </Link>
          </div>
        </motion.div>


        {/* Core charts */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <MonthlyChart prescriptions={prescriptions} />
          <DiagnosisChart prescriptions={prescriptions} />
        </div>

        {/* Analytics toggle */}
        <div>
          <button
            onClick={() => setShowAnalytics(v => !v)}
            className="flex items-center gap-2 text-sm font-semibold text-foreground mb-4 hover:text-primary transition-colors"
          >
            <BarChart2 className="w-4 h-4" />
            Analytics Dashboard
            <span className="text-xs text-muted-foreground font-normal ml-1">
              {showAnalytics ? '▲ hide' : '▼ show'}
            </span>
          </button>

          {showAnalytics && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className="grid grid-cols-1 lg:grid-cols-2 gap-4"
            >
              <TopMedicinesChart prescriptions={prescriptions} />
              <WeeklyLoadChart prescriptions={prescriptions} />
              <PatientDemographicsChart prescriptions={prescriptions} />
            </motion.div>
          )}
        </div>

        {/* Recent prescriptions */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Recent Prescriptions</h2>
          <div className="max-h-[400px] overflow-y-auto pr-2 clinical-scrollbar">
            <div className="space-y-3">
              {prescriptions.length === 0 ? (
                <div className="text-center py-12">
                  <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    No prescriptions yet. Issue your first prescription to get started.
                  </p>
                </div>
              ) : (
                prescriptions.map((rx) => (
                  <PrescriptionCard key={rx.id} prescription={rx} basePath="/doctor" />
                ))
              )}
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default DoctorDashboard;
