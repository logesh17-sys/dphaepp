import { useParams, useNavigate, useLocation } from 'react-router-dom';
import DashboardLayout from '@/components/DashboardLayout';
import EPrescription from '@/components/EPrescription';
import { useAuth } from '@/contexts/AuthContext';
import { getPrescriptionById } from '@/lib/db';
import { Button } from '@/components/ui/button';
import { ArrowLeft, Download } from 'lucide-react';

const PrescriptionView = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const location = useLocation();
  const { currentUser } = useAuth();

  if (!currentUser) return null;

  const prescription = id ? getPrescriptionById(id) : null;

  if (!prescription) {
    return (
      <DashboardLayout user={currentUser}>
        <div className="text-center py-12">
          <p className="text-muted-foreground">Prescription not found.</p>
          <Button variant="ghost" onClick={() => navigate(-1)} className="mt-4">
            <ArrowLeft className="w-4 h-4 mr-2" /> Go back
          </Button>
        </div>
      </DashboardLayout>
    );
  }

  const handleDownload = () => {
    window.print();
  };

  return (
    <DashboardLayout user={currentUser}>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <Button variant="ghost" size="sm" onClick={() => navigate(-1)} className="gap-2 text-muted-foreground">
            <ArrowLeft className="w-4 h-4" /> Back
          </Button>
          <Button variant="outline" size="sm" onClick={handleDownload} className="gap-2">
            <Download className="w-4 h-4" /> Download PDF
          </Button>
        </div>

        <EPrescription prescription={prescription} />
      </div>
    </DashboardLayout>
  );
};

export default PrescriptionView;
