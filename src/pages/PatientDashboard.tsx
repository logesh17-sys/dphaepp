import DashboardLayout from '@/components/DashboardLayout';
import PrescriptionCard from '@/components/PrescriptionCard';
import { useAuth } from '@/contexts/AuthContext';
import { getPrescriptionsByPatient } from '@/lib/db';
import { PatientHealthSummary } from '@/components/PatientHealthSummary';
import { motion } from 'framer-motion';
import { FileText, Calendar, Activity } from 'lucide-react';
import { useMemo } from 'react';
import { format } from 'date-fns';

function getGreeting(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 17) return 'Good afternoon';
  return 'Good evening';
}

const PatientDashboard = () => {
  const { currentUser } = useAuth();

  const prescriptions = useMemo(() => {
    if (!currentUser) return [];
    return getPrescriptionsByPatient(currentUser.id);
  }, [currentUser]);

  const stats = useMemo(() => {
    const total = prescriptions.length;
    const lastVisit = prescriptions.length > 0
      ? format(new Date(prescriptions[0].createdAt), 'dd MMM')
      : '—';
    const activeMedicines = prescriptions.length > 0
      ? prescriptions.filter((rx) => rx.status === 'active').reduce((sum, rx) => sum + rx.medicines.length, 0)
      : 0;

    return [
      { label: 'Total Prescriptions', value: String(total), icon: FileText },
      { label: 'Last Visit', value: lastVisit, icon: Calendar },
      { label: 'Active Medicines', value: String(activeMedicines), icon: Activity },
    ];
  }, [prescriptions]);

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-8">
        {/* Greeting */}
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
        >
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">
            {getGreeting()}, {currentUser.name.split(' ')[0]}
          </h1>
          <p className="text-sm text-muted-foreground mt-1">
            {format(new Date(), 'EEEE, d MMMM yyyy')} · Your health records at a glance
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

        {/* Health Summary */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">Health Summary</h2>
          <PatientHealthSummary patientId={currentUser.id} />
        </div>

        {/* Prescriptions */}
        <div>
          <h2 className="text-lg font-semibold text-foreground mb-4">My Prescriptions</h2>
          <div className="space-y-3">
            {prescriptions.length === 0 ? (
              <div className="text-center py-12">
                <FileText className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                <p className="text-sm text-muted-foreground">
                  No prescriptions yet. Your doctor's prescriptions will appear here.
                </p>
              </div>
            ) : (
              prescriptions.map((rx) => (
                <PrescriptionCard key={rx.id} prescription={rx} basePath="/patient" />
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientDashboard;
