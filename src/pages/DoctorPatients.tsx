import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { getPatientsByDoctor, getPrescriptionsForPatientByDoctor, type PatientWithStats } from '@/lib/db';
import { UserAvatar } from '@/components/UserAvatar';
import { PrescriptionCard } from '@/components/PrescriptionCard';
import { PatientHealthSummary } from '@/components/PatientHealthSummary';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search, ChevronRight, ArrowLeft, Users } from 'lucide-react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'framer-motion';
import { useState, useEffect, useMemo } from 'react';
import type { Prescription } from '@/types';

const DoctorPatients = () => {
  const { currentUser } = useAuth();
  const [search, setSearch] = useState('');
  const [selectedPatientId, setSelectedPatientId] = useState<string | null>(null);
  const [patients, setPatients] = useState<PatientWithStats[]>([]);
  const [selectedPrescriptions, setSelectedPrescriptions] = useState<Prescription[]>([]);

  // Load all patients for this doctor
  useEffect(() => {
    if (!currentUser) return;
    getPatientsByDoctor(currentUser.id).then(setPatients).catch(() => setPatients([]));
  }, [currentUser]);

  // Load prescriptions when a patient is selected
  useEffect(() => {
    if (!currentUser || !selectedPatientId) { setSelectedPrescriptions([]); return; }
    getPrescriptionsForPatientByDoctor(currentUser.id, selectedPatientId)
      .then(setSelectedPrescriptions)
      .catch(() => setSelectedPrescriptions([]));
  }, [currentUser, selectedPatientId]);

  const filtered = useMemo(() =>
    patients.filter((p) =>
      p.patient.name.toLowerCase().includes(search.toLowerCase()) ||
      (p.patient.aadhaarNumber || '').includes(search.replace(/\s/g, ''))
    ),
    [patients, search]
  );

  const selectedPatient = patients.find((p) => p.patient.id === selectedPatientId);

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <AnimatePresence mode="wait">
          {selectedPatientId && selectedPatient ? (
            <motion.div
              key="detail"
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.2 }}
              className="space-y-6"
            >
              <Button
                variant="ghost"
                size="sm"
                onClick={() => setSelectedPatientId(null)}
                className="gap-2 text-muted-foreground"
              >
                <ArrowLeft className="w-4 h-4" /> Back to all patients
              </Button>

              <div className="clinical-card-static flex items-center gap-4">
                <UserAvatar name={selectedPatient.patient.name} role="patient" size="lg" />
                <div>
                  <h2 className="text-lg font-semibold text-foreground">{selectedPatient.patient.name}</h2>
                  <p className="text-sm text-muted-foreground tabular-nums">
                    Aadhaar: {selectedPatient.patient.aadhaarNumber || '—'}
                  </p>
                  <p className="text-xs text-muted-foreground mt-1">
                    {selectedPatient.prescriptionCount} prescriptions · Last visit {format(new Date(selectedPatient.lastVisit), 'dd MMM yyyy')}
                  </p>
                </div>
              </div>

              {/* Health Summary */}
              <PatientHealthSummary
                patientId={selectedPatient.patient.id}
                patientName={selectedPatient.patient.name}
              />

              <div>
                <h3 className="text-sm font-semibold text-foreground mb-3">Prescription History</h3>
                <div className="space-y-3">
                  {selectedPrescriptions.map((rx) => (
                    <PrescriptionCard key={rx.id} prescription={rx} basePath="/doctor" />
                  ))}
                </div>
              </div>
            </motion.div>
          ) : (
            <motion.div
              key="list"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="space-y-6"
            >
              <div>
                <h1 className="text-2xl font-semibold text-foreground tracking-tight">My Patients</h1>
                <p className="text-sm text-muted-foreground mt-1">All patients you have prescribed to</p>
              </div>

              <div className="relative max-w-sm">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
                <Input
                  placeholder="Search by name or Aadhaar..."
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>

              {filtered.length === 0 ? (
                <div className="text-center py-12">
                  <Users className="w-10 h-10 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm text-muted-foreground">
                    {patients.length === 0
                      ? 'No patients yet. Issue your first prescription to see patients here.'
                      : 'No patients found matching your search.'}
                  </p>
                </div>
              ) : (
                <div className="space-y-2">
                  {filtered.map((p, i) => (
                    <motion.button
                      key={p.patient.id}
                      initial={{ opacity: 0, y: 10 }}
                      animate={{ opacity: 1, y: 0 }}
                      transition={{ delay: i * 0.03 }}
                      onClick={() => setSelectedPatientId(p.patient.id)}
                      className="w-full clinical-card flex items-center gap-4 text-left group"
                    >
                      <UserAvatar name={p.patient.name} role="patient" size="md" />
                      <div className="flex-1 min-w-0">
                        <p className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                          {p.patient.name}
                        </p>
                        <p className="text-xs text-muted-foreground tabular-nums">
                          {p.patient.aadhaarNumber || '—'} · {p.prescriptionCount} Rx · Last: {format(new Date(p.lastVisit), 'dd MMM yy')}
                        </p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                    </motion.button>
                  ))}
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </DashboardLayout>
  );
};

export default DoctorPatients;
