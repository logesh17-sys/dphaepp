import DashboardLayout from '@/components/DashboardLayout';
import PrescriptionCard from '@/components/PrescriptionCard';
import { useAuth } from '@/contexts/AuthContext';
import { Input } from '@/components/ui/input';
import { Search } from 'lucide-react';
import { useState, useMemo } from 'react';
import { usePatientPrescriptions } from '@/hooks/usePrescriptions';

const PatientPrescriptions = () => {
  const { currentUser } = useAuth();
  const [search, setSearch] = useState('');

  const { prescriptions } = usePatientPrescriptions(currentUser?.id);

  const filtered = useMemo(() =>
    prescriptions.filter(
      (rx) =>
        rx.diagnosis.toLowerCase().includes(search.toLowerCase()) ||
        rx.doctorName.toLowerCase().includes(search.toLowerCase())
    ),
    [prescriptions, search]
  );

  if (!currentUser) return null;

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <div>
          <h1 className="text-2xl font-semibold text-foreground tracking-tight">My Prescriptions</h1>
          <p className="text-sm text-muted-foreground mt-1">All prescriptions from your doctors</p>
        </div>

        <div className="relative max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search by diagnosis or doctor..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9"
          />
        </div>

        <div className="max-h-[600px] overflow-y-auto pr-2 clinical-scrollbar">
          <div className="space-y-3">
            {filtered.length === 0 ? (
              <p className="text-sm text-muted-foreground py-8 text-center">No prescriptions found.</p>
            ) : (
              filtered.map((rx) => (
                <PrescriptionCard key={rx.id} prescription={rx} basePath="/patient" />
              ))
            )}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientPrescriptions;
