import DashboardLayout from '@/components/DashboardLayout';
import { useAuth } from '@/contexts/AuthContext';
import { Separator } from '@/components/ui/separator';

const PatientProfile = () => {
  const { currentUser } = useAuth();

  if (!currentUser) return null;

  const fields = [
    { label: 'Full Name', value: currentUser.name },
    { label: 'Aadhaar Number', value: currentUser.aadhaarNumber || '—', mono: true },
    { label: 'Phone', value: currentUser.phone },
    { label: 'Email', value: currentUser.email },
  ];

  return (
    <DashboardLayout user={currentUser}>
      <div className="max-w-lg">
        <h1 className="text-2xl font-semibold text-foreground tracking-tight mb-1">Profile</h1>
        <p className="text-sm text-muted-foreground mb-6">Your personal information</p>

        <div className="clinical-card" style={{ cursor: 'default' }} onMouseEnter={(e) => e.currentTarget.style.transform = 'none'}>
          <div className="space-y-4">
            {fields.map((field, i) => (
              <div key={field.label}>
                <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">
                  {field.label}
                </span>
                <p className={`text-foreground font-medium mt-0.5 ${field.mono ? 'tabular-nums' : ''}`}>
                  {field.value}
                </p>
                {i < fields.length - 1 && <Separator className="mt-4" />}
              </div>
            ))}
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};

export default PatientProfile;
