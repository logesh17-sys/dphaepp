import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { findPatientByAadhaar, searchPatientsByName, createPrescription } from '@/lib/db';
import { User } from '@/types';
import { UserAvatar } from '@/components/UserAvatar';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion } from 'framer-motion';
import { Plus, Trash2, CheckCircle2, Search, AlertCircle, Send, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { DrugInteractionChecker } from '@/components/DrugInteractionChecker';
import { PatientHealthSummary } from '@/components/PatientHealthSummary';
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import { Mail, ArrowRight, ShieldCheck, Stethoscope as StethIcon } from 'lucide-react';

interface MedicineInput {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

const CreatePrescription = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [searchMode, setSearchMode] = useState<'aadhaar' | 'name'>('aadhaar');
  const [aadhaar, setAadhaar] = useState('');
  const [nameQuery, setNameQuery] = useState('');
  const [nameResults, setNameResults] = useState<User[]>([]);
  const [foundPatient, setFoundPatient] = useState<User | null>(null);
  const [patientNotFound, setPatientNotFound] = useState(false);
  const [searching, setSearching] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [remarks, setRemarks] = useState('');
  const [prescriptionDate, setPrescriptionDate] = useState(new Date().toISOString().split('T')[0]);
  const [medicines, setMedicines] = useState<MedicineInput[]>([
    { name: '', dosage: '', frequency: '', duration: '' },
  ]);
  const [submitted, setSubmitted] = useState(false);

  // Workflow stages: SEARCH -> OTP -> SUMMARY -> FORM
  const [stage, setStage] = useState<'SEARCH' | 'OTP' | 'SUMMARY' | 'FORM'>('SEARCH');
  const [otpValue, setOtpValue] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [accessToken, setAccessToken] = useState<string | null>(null);

  const formatAadhaar = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const handleAadhaarSearch = async () => {
    setPatientNotFound(false);
    setFoundPatient(null);
    setNameResults([]);
    if (aadhaar.replace(/\s/g, '').length !== 12) return;
    setSearching(true);
    try {
      const patient = await findPatientByAadhaar(aadhaar);
      if (patient) setFoundPatient(patient);
      else setPatientNotFound(true);
    } finally {
      setSearching(false);
    }
  };

  const handleNameSearch = async () => {
    setPatientNotFound(false);
    setFoundPatient(null);
    if (!nameQuery.trim()) return;
    setSearching(true);
    try {
      const results = await searchPatientsByName(nameQuery);
      setNameResults(results);
      if (results.length === 0) setPatientNotFound(true);
    } finally {
      setSearching(false);
    }
  };

  const selectPatient = (patient: User) => {
    setFoundPatient(patient);
    setNameResults([]);
    setStage('OTP');
  };

  const handleSendOTP = async () => {
    if (!foundPatient || !currentUser) return;
    setVerifying(true);
    try {
      const res = await fetch('/api/otp/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientEmail: foundPatient.email, doctorId: currentUser.id }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      toast.success('OTP sent to patient email');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const handleVerifyOTP = async () => {
    if (!foundPatient || !currentUser || !otpValue) return;
    setVerifying(true);
    try {
      const res = await fetch('/api/otp/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ patientEmail: foundPatient.email, otp: otpValue, doctorId: currentUser.id }),
      });
      const data = await res.json();
      if (!data.ok) throw new Error(data.error);
      setAccessToken(data.accessToken);
      setStage('SUMMARY');
      toast.success('Verification successful');
    } catch (err: any) {
      toast.error(err.message);
    } finally {
      setVerifying(false);
    }
  };

  const addMedicine = () => {
    setMedicines([...medicines, { name: '', dosage: '', frequency: '', duration: '' }]);
  };

  const removeMedicine = (idx: number) => {
    setMedicines(medicines.filter((_, i) => i !== idx));
  };

  const updateMedicine = (idx: number, field: keyof MedicineInput, value: string) => {
    const updated = [...medicines];
    updated[idx] = { ...updated[idx], [field]: value };
    setMedicines(updated);
  };

  const handleSubmit = async () => {
    if (!currentUser || !foundPatient) return;

    if (medicines.some((m) => !m.name.trim())) {
      toast.error('Please fill in the medicine name for all entries.');
      return;
    }

    try {
      await createPrescription({
        doctorId: currentUser.id,
        doctorName: currentUser.name,
        hospitalName: currentUser.hospitalName || '',
        patientId: foundPatient.id,
        patientName: foundPatient.name,
        patientAadhaar: foundPatient.aadhaarNumber || '',
        diagnosis,
        medicines,
        instructions,
        remarks,
        createdAt: new Date(prescriptionDate).toISOString(),
      });

      setSubmitted(true);
      toast.success('Prescription issued successfully!', {
        description: `E-prescription for ${foundPatient.name} is now accessible in their portal.`,
      });

      setTimeout(() => navigate('/doctor/prescriptions'), 2000);
    } catch (err: any) {
      toast.error(err.message || 'Failed to create prescription.');
    }
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="max-w-4xl">
        <div className="mb-8">
          <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Issue New Prescription</h1>
          <p className="text-sm text-muted-foreground">Follow the verification process to access patient records and issue a prescription</p>
        </div>

        {/* ── STAGE 1: SEARCH ────────────────────────────────────────── */}
        {stage === 'SEARCH' && (
          <div className="max-w-2xl space-y-6">
            <div className="clinical-card-static">
              <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Patient Identification</Label>

              <div className="flex gap-1 mt-3 bg-muted rounded-lg p-1 w-fit">
                <button
                  type="button"
                  onClick={() => { setSearchMode('aadhaar'); setFoundPatient(null); setPatientNotFound(false); setNameResults([]); }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${searchMode === 'aadhaar' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  🔢 By Aadhaar
                </button>
                <button
                  type="button"
                  onClick={() => { setSearchMode('name'); setFoundPatient(null); setPatientNotFound(false); setNameResults([]); }}
                  className={`px-3 py-1.5 rounded-md text-xs font-medium transition-all ${searchMode === 'name' ? 'bg-background text-foreground shadow-sm' : 'text-muted-foreground hover:text-foreground'}`}
                >
                  👤 By Name
                </button>
              </div>

              {searchMode === 'aadhaar' ? (
                <div className="flex gap-2 mt-3">
                  <Input
                    placeholder="0000 0000 0000"
                    value={aadhaar}
                    onChange={(e) => {
                      setAadhaar(formatAadhaar(e.target.value));
                      setFoundPatient(null);
                      setPatientNotFound(false);
                    }}
                    className="tabular-nums flex-1"
                    maxLength={14}
                  />
                  <Button type="button" variant="outline" onClick={handleAadhaarSearch} disabled={searching}>
                    {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                  </Button>
                </div>
              ) : (
                <div className="mt-3">
                  <div className="flex gap-2">
                    <Input
                      placeholder="Enter patient name..."
                      value={nameQuery}
                      onChange={(e) => {
                        setNameQuery(e.target.value);
                        setFoundPatient(null);
                        setPatientNotFound(false);
                      }}
                      className="flex-1"
                    />
                    <Button type="button" variant="outline" onClick={handleNameSearch} disabled={searching}>
                      {searching ? <Loader2 className="w-4 h-4 animate-spin" /> : <Search className="w-4 h-4" />}
                    </Button>
                  </div>
                  {nameResults.length > 0 && (
                    <motion.div
                      initial={{ opacity: 0, y: -5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="mt-2 border border-border rounded-lg overflow-hidden"
                    >
                      {nameResults.map((patient) => (
                        <button
                          key={patient.id}
                          type="button"
                          onClick={() => selectPatient(patient)}
                          className="w-full flex items-center gap-3 px-3 py-2.5 hover:bg-muted/50 transition-colors text-left border-b border-border last:border-0"
                        >
                          <UserAvatar name={patient.name} role="patient" size="sm" />
                          <div>
                            <p className="text-sm font-medium text-foreground">{patient.name}</p>
                            <p className="text-[10px] text-muted-foreground uppercase tracking-wider">{patient.aadhaarNumber}</p>
                          </div>
                          <ArrowRight className="w-3.5 h-3.5 ml-auto text-muted-foreground" />
                        </button>
                      ))}
                    </motion.div>
                  )}
                </div>
              )}

              {patientNotFound && (
                <motion.div
                  initial={{ opacity: 0, y: -5 }}
                  animate={{ opacity: 1, y: 0 }}
                  className="flex items-center gap-2 mt-3 text-sm text-destructive"
                >
                  <AlertCircle className="w-4 h-4" />
                  <span className="font-medium">No patient found. Make sure they have registered.</span>
                </motion.div>
              )}
            </div>
          </div>
        )}

        {/* ── STAGE 2: OTP VERIFICATION ─────────────────────────────── */}
        {stage === 'OTP' && foundPatient && (
          <div className="max-w-md mx-auto py-8">
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              className="clinical-card-static text-center space-y-6"
            >
              <div className="flex justify-center">
                <div className="w-16 h-16 rounded-full bg-primary/10 flex items-center justify-center">
                  <ShieldCheck className="w-8 h-8 text-primary" />
                </div>
              </div>
              
              <div className="space-y-2">
                <h2 className="text-xl font-bold text-foreground">Verify Patient Access</h2>
                <p className="text-sm text-muted-foreground">
                  To access <strong>{foundPatient.name}</strong>'s medical records, please send and verify an OTP.
                </p>
              </div>

              <div className="p-3 bg-muted/50 rounded-lg flex items-center gap-3 border border-border">
                <Mail className="w-4 h-4 text-primary" />
                <span className="text-sm font-medium text-foreground truncate">{foundPatient.email}</span>
              </div>

              <div className="space-y-4">
                <Button 
                  onClick={handleSendOTP} 
                  disabled={verifying} 
                  variant="outline" 
                  className="w-full"
                >
                  {verifying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <Send className="w-4 h-4 mr-2" />}
                  Send OTP to Email
                </Button>

                <div className="flex flex-col items-center gap-4 pt-4 border-t border-border">
                  <Label className="text-xs uppercase font-bold text-muted-foreground tracking-widest">Enter 6-Digit Code</Label>
                  <InputOTP
                    maxLength={6}
                    value={otpValue}
                    onChange={(v) => setOtpValue(v)}
                    disabled={verifying}
                  >
                    <InputOTPGroup>
                      <InputOTPSlot index={0} />
                      <InputOTPSlot index={1} />
                      <InputOTPSlot index={2} />
                      <InputOTPSlot index={3} />
                      <InputOTPSlot index={4} />
                      <InputOTPSlot index={5} />
                    </InputOTPGroup>
                  </InputOTP>

                  <Button 
                    onClick={handleVerifyOTP} 
                    disabled={verifying || otpValue.length < 6} 
                    className="w-full mt-2"
                  >
                    {verifying ? <Loader2 className="w-4 h-4 animate-spin mr-2" /> : <CheckCircle2 className="w-4 h-4 mr-2" />}
                    Verify & Access Records
                  </Button>
                </div>
              </div>

              <button 
                onClick={() => setStage('SEARCH')} 
                className="text-xs text-muted-foreground hover:text-foreground underline underline-offset-4"
              >
                Go back to search
              </button>
            </motion.div>
          </div>
        )}

        {/* ── STAGE 3: SUMMARY ───────────────────────────────────────── */}
        {stage === 'SUMMARY' && foundPatient && (
          <div className="max-w-3xl mx-auto space-y-6">
            <div className="flex items-center justify-between mb-2">
              <div className="flex items-center gap-3">
                <UserAvatar name={foundPatient.name} role="patient" size="md" />
                <div>
                  <h2 className="text-lg font-bold text-foreground">{foundPatient.name}</h2>
                  <p className="text-xs text-muted-foreground">{foundPatient.aadhaarNumber} · Verified Access</p>
                </div>
              </div>
              <Button variant="ghost" size="sm" onClick={() => setStage('SEARCH')} className="text-xs">
                Cancel
              </Button>
            </div>

            <PatientHealthSummary 
              patientId={foundPatient.id} 
              onIssuePrescription={() => setStage('FORM')}
            />
          </div>
        )}

        {/* ── STAGE 4: FORM ──────────────────────────────────────────── */}
        {stage === 'FORM' && foundPatient && (
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            animate={{ opacity: 1, x: 0 }}
            className="max-w-2xl space-y-6 pb-20"
          >
            <div className="flex items-center gap-3 p-3 bg-muted/30 rounded-xl border border-border mb-6">
              <UserAvatar name={foundPatient.name} role="patient" size="sm" />
              <div>
                <p className="text-sm font-bold text-foreground">{foundPatient.name}</p>
                <p className="text-[10px] text-muted-foreground">Issuing prescription for {foundPatient.aadhaarNumber}</p>
              </div>
              <Button variant="outline" size="sm" className="ml-auto text-[10px] h-7" onClick={() => setStage('SUMMARY')}>
                View Summary
              </Button>
            </div>

            <form onSubmit={(e) => e.preventDefault()} className="space-y-6">
              {/* Date and Diagnosis */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="space-y-2">
                  <Label>Prescription Date</Label>
                  <Input
                    type="date"
                    value={prescriptionDate}
                    onChange={(e) => setPrescriptionDate(e.target.value)}
                    required
                  />
                </div>
                <div className="space-y-2">
                  <Label>Diagnosis</Label>
                  <Input
                    placeholder="e.g. Acute Upper Respiratory Tract Infection"
                    value={diagnosis}
                    onChange={(e) => setDiagnosis(e.target.value)}
                    required
                  />
                </div>
              </div>

              {/* Medicines */}
              <div>
                <div className="flex items-center justify-between mb-3">
                  <Label>Medicines</Label>
                  <Button type="button" variant="ghost" size="sm" onClick={addMedicine} className="gap-1 text-primary">
                    <Plus className="w-3.5 h-3.5" /> Add Medicine
                  </Button>
                </div>
                <div className="space-y-3">
                  {medicines.map((med, idx) => (
                    <motion.div
                      key={idx}
                      initial={{ opacity: 0, y: 5 }}
                      animate={{ opacity: 1, y: 0 }}
                      className="clinical-card-static"
                    >
                      <div className="flex items-center justify-between mb-3">
                        <span className="text-xs text-muted-foreground font-medium">Medicine {idx + 1}</span>
                        {medicines.length > 1 && (
                          <button type="button" onClick={() => removeMedicine(idx)} className="text-muted-foreground hover:text-destructive transition-colors">
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <Input placeholder="Medicine name" value={med.name} onChange={(e) => updateMedicine(idx, 'name', e.target.value)} required />
                        <Input placeholder="Dosage" value={med.dosage} onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)} required />
                        <Input placeholder="Frequency" value={med.frequency} onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)} required />
                        <Input placeholder="Duration (e.g. 7 days)" value={med.duration} onChange={(e) => updateMedicine(idx, 'duration', e.target.value)} required />
                      </div>
                    </motion.div>
                  ))}
                </div>
              </div>

              {/* Drug Interaction Checker */}
              <DrugInteractionChecker medicines={medicines} />

              {/* Instructions */}
              <div className="space-y-2">
                <Label>Instructions</Label>
                <Textarea
                  placeholder="Additional instructions for the patient..."
                  value={instructions}
                  onChange={(e) => setInstructions(e.target.value)}
                  rows={3}
                />
              </div>

              {/* Remarks */}
              <div className="space-y-2">
                <Label>Remarks (Optional)</Label>
                <Textarea
                  placeholder="e.g., Patient is allergic to anesthesia, special notes, etc."
                  value={remarks}
                  onChange={(e) => setRemarks(e.target.value)}
                  rows={2}
                />
              </div>

              {/* Submit with confirmation */}
              {submitted ? (
                <Button disabled className="w-full bg-accent hover:bg-accent">
                  <span className="flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4" /> Prescription Issued
                  </span>
                </Button>
              ) : (
                <ConfirmDialog
                  trigger={
                    <Button
                      type="button"
                      className="w-full gap-2 h-12"
                      disabled={!foundPatient || !diagnosis.trim()}
                    >
                      <Send className="w-4 h-4" /> Issue Prescription
                    </Button>
                  }
                  title="Issue this prescription?"
                  description={
                    foundPatient
                      ? `This will create a digital e-prescription for ${foundPatient.name} and make it immediately accessible in their patient portal.`
                      : 'Please select a patient first.'
                  }
                  confirmLabel="Issue Prescription"
                  onConfirm={handleSubmit}
                />
              )}
            </form>
          </motion.div>
        )}
      </div>
    </DashboardLayout>
  );
};

export default CreatePrescription;
