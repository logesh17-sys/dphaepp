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

              {/* Clean gradient card */}
              <div style={{
                border: '1.5px solid rgba(239,68,68,0.3)',
                background: 'linear-gradient(135deg, rgba(239,68,68,0.06), rgba(225,29,72,0.04))',
                borderRadius: 16,
                overflow: 'hidden',
                fontFamily: 'Outfit, sans-serif',
              }}>
                {/* Card header */}
                <div style={{
                  background: 'linear-gradient(135deg, rgba(239,68,68,0.1), rgba(225,29,72,0.06))',
                  padding: '20px 22px',
                  borderBottom: '1px solid rgba(239,68,68,0.15)',
                  display: 'flex',
                  alignItems: 'flex-start',
                  justifyContent: 'space-between',
                  gap: 16,
                  flexWrap: 'wrap',
                }}>
                  <div style={{ display: 'flex', gap: 14, alignItems: 'center' }}>
                    <div style={{
                      width: 56, height: 56,
                      borderRadius: '50%',
                      background: 'linear-gradient(135deg, #EF4444, #E11D48)',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontFamily: 'Syne, sans-serif', fontWeight: 800,
                      fontSize: 56 * 0.33,
                      color: '#07101F',
                      flexShrink: 0,
                    }}>
                      {selectedPatient.patient.name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase()}
                    </div>
                    <div>
                      <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 20, color: '#E8F0FE' }}>
                        {selectedPatient.patient.name}
                      </div>
                      <div style={{ fontSize: 13, color: '#637796', marginTop: 2 }}>
                        {selectedPatient.patient.email || 'No email provided'}
                      </div>
                    </div>
                  </div>
                </div>

                <div style={{ padding: '20px 22px' }}>
                  <div style={{ marginBottom: 4 }}>
                    <div style={{
                      fontSize: 11, color: '#637796',
                      textTransform: 'uppercase', letterSpacing: '0.5px', marginBottom: 12,
                      fontWeight: 600,
                    }}>
                      Recent Prescriptions ({selectedPrescriptions.length})
                    </div>
                    {selectedPrescriptions.length === 0 ? (
                      <p style={{ color: '#637796', fontSize: 13 }}>
                        No prescriptions on record.
                      </p>
                    ) : (
                      <div className="max-h-[300px] overflow-y-auto pr-2 clinical-scrollbar">
                        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
                          {selectedPrescriptions.map(rx => (
                            <div key={rx.id} style={{
                              background: '#162240',
                              border: '1px solid #1A2B45',
                              borderRadius: 10,
                              padding: '12px 14px',
                            }}>
                              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 }}>
                                <span style={{ fontWeight: 600, fontSize: 13, color: '#E8F0FE' }}>
                                  {rx.diagnosis}
                                </span>
                                <span style={{
                                  background: 'rgba(6,200,224,0.1)',
                                  border: '1px solid rgba(6,200,224,0.2)',
                                  borderRadius: 6,
                                  padding: '2px 8px',
                                  fontSize: 10,
                                  color: '#06C8E0', flexShrink: 0, marginLeft: 8,
                                }}>
                                  Rx {rx.id.split('-').pop()?.toUpperCase() || rx.id}
                                </span>
                              </div>
                              <div style={{ fontSize: 12, color: '#637796', marginBottom: 4 }}>
                                {rx.medicines.map(m => `${m.name} ${m.dosage}`).join(' · ')}
                              </div>
                              <div style={{ fontSize: 11, color: '#637796' }}>
                                {new Date(rx.createdAt).toLocaleDateString('en-IN', {
                                  day: 'numeric', month: 'short', year: 'numeric',
                                })}
                                {' · '}{rx.doctorName}
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
>
                    )}
                  </div>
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
                <div className="max-h-[600px] overflow-y-auto pr-2 clinical-scrollbar">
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
                            {p.prescriptionCount} Rx · Last: {format(new Date(p.lastVisit), 'dd MMM yy')}
                          </p>
                        </div>
                        <ChevronRight className="w-4 h-4 text-muted-foreground group-hover:text-primary transition-colors" />
                      </motion.button>
                    ))}
                  </div>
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
