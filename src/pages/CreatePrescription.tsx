import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { findPatientByAadhaar, createPrescription } from '@/lib/db';
import { User } from '@/types';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { motion } from 'framer-motion';
import { Plus, Trash2, CheckCircle2, Search, AlertCircle } from 'lucide-react';
import { toast } from 'sonner';

interface MedicineInput {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}

const CreatePrescription = () => {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const [aadhaar, setAadhaar] = useState('');
  const [foundPatient, setFoundPatient] = useState<User | null>(null);
  const [patientNotFound, setPatientNotFound] = useState(false);
  const [diagnosis, setDiagnosis] = useState('');
  const [instructions, setInstructions] = useState('');
  const [medicines, setMedicines] = useState<MedicineInput[]>([
    { name: '', dosage: '', frequency: '', duration: '' },
  ]);
  const [submitted, setSubmitted] = useState(false);

  const formatAadhaar = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const handleAadhaarSearch = () => {
    setPatientNotFound(false);
    setFoundPatient(null);

    if (aadhaar.replace(/\s/g, '').length !== 12) {
      return;
    }

    const patient = findPatientByAadhaar(aadhaar);
    if (patient) {
      setFoundPatient(patient);
    } else {
      setPatientNotFound(true);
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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();

    if (!currentUser || !foundPatient) return;

    // Validate all medicines have at least a name
    if (medicines.some((m) => !m.name.trim())) {
      toast.error('Please fill in the medicine name for all entries.');
      return;
    }

    createPrescription({
      doctorId: currentUser.id,
      doctorName: currentUser.name,
      hospitalName: currentUser.hospitalName || '',
      patientId: foundPatient.id,
      patientName: foundPatient.name,
      patientAadhaar: foundPatient.aadhaarNumber || '',
      diagnosis,
      medicines,
      instructions,
    });

    setSubmitted(true);
    toast.success('Prescription issued successfully!', {
      description: `E-prescription for ${foundPatient.name} has been created and is now accessible in their portal.`,
    });

    setTimeout(() => {
      navigate('/doctor/prescriptions');
    }, 2000);
  };

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="max-w-2xl">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Issue New Prescription</h1>
        <p className="text-sm text-muted-foreground mb-8">Create and issue a digital e-prescription for a patient</p>

        <form onSubmit={handleSubmit} className="space-y-6">
          {/* Patient search */}
          <div className="clinical-card" style={{ cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'none'}>
            <Label className="text-xs uppercase tracking-wider text-muted-foreground font-medium">Patient Identification</Label>
            <div className="flex gap-2 mt-2">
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
              <Button type="button" variant="outline" onClick={handleAadhaarSearch}>
                <Search className="w-4 h-4" />
              </Button>
            </div>
            {foundPatient && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 mt-3 text-sm text-accent"
              >
                <CheckCircle2 className="w-4 h-4" />
                <span className="font-medium">Patient found: {foundPatient.name}</span>
              </motion.div>
            )}
            {patientNotFound && (
              <motion.div
                initial={{ opacity: 0, y: -5 }}
                animate={{ opacity: 1, y: 0 }}
                className="flex items-center gap-2 mt-3 text-sm text-destructive"
              >
                <AlertCircle className="w-4 h-4" />
                <span className="font-medium">No patient registered with this Aadhaar number.</span>
              </motion.div>
            )}
            <p className="text-xs text-muted-foreground mt-2">Search for a registered patient using their 12-digit Aadhaar number.</p>
          </div>

          {/* Diagnosis */}
          <div className="space-y-2">
            <Label>Diagnosis</Label>
            <Input
              placeholder="e.g. Acute Upper Respiratory Tract Infection"
              value={diagnosis}
              onChange={(e) => setDiagnosis(e.target.value)}
              required
            />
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
                  className="clinical-card"
                  style={{ cursor: 'default' }}
                  onMouseEnter={(e) => e.currentTarget.style.transform = 'none'}
                >
                  <div className="flex items-center justify-between mb-3">
                    <span className="text-xs text-muted-foreground font-medium">Medicine {idx + 1}</span>
                    {medicines.length > 1 && (
                      <button
                        type="button"
                        onClick={() => removeMedicine(idx)}
                        className="text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <Input placeholder="Medicine name" value={med.name} onChange={(e) => updateMedicine(idx, 'name', e.target.value)} required />
                    <Input placeholder="Dosage" value={med.dosage} onChange={(e) => updateMedicine(idx, 'dosage', e.target.value)} required />
                    <Input placeholder="Frequency" value={med.frequency} onChange={(e) => updateMedicine(idx, 'frequency', e.target.value)} required />
                    <Input placeholder="Duration" value={med.duration} onChange={(e) => updateMedicine(idx, 'duration', e.target.value)} required />
                  </div>
                </motion.div>
              ))}
            </div>
          </div>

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

          {/* Submit */}
          <Button
            type="submit"
            className={`w-full transition-all duration-300 ${submitted ? 'bg-accent hover:bg-accent' : ''}`}
            disabled={submitted || !foundPatient}
          >
            {submitted ? (
              <span className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4" /> Prescription Issued
              </span>
            ) : (
              'Issue Prescription'
            )}
          </Button>
        </form>
      </div>
    </DashboardLayout>
  );
};

export default CreatePrescription;
