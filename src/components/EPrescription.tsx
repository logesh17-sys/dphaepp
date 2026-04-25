import { Prescription } from '@/types';
import { format } from 'date-fns';
import { Separator } from '@/components/ui/separator';
import { PrescriptionStatusBadge } from '@/components/PrescriptionStatusBadge';

interface EPrescriptionProps {
  prescription: Prescription;
}

const EPrescription = ({ prescription }: EPrescriptionProps) => {
  return (
    <div className="prescription-sheet relative" id="e-prescription">
      {/* Watermark */}
      <div className="absolute inset-0 flex items-center justify-center pointer-events-none opacity-[0.03] select-none">
        <span className="text-6xl font-bold text-foreground rotate-[-30deg]">DIGITAL RECORD</span>
      </div>

      {/* Header */}
      <div className="flex items-start justify-between mb-6 relative">
        <div>
          <h2 className="text-lg font-semibold text-foreground">{prescription.hospitalName}</h2>
          <p className="text-sm text-muted-foreground">Digital E-Prescription</p>
        </div>
        <div className="text-right space-y-1">
          <p className="text-sm font-medium text-foreground">{prescription.doctorName}</p>
          <p className="text-xs text-muted-foreground tabular-nums">
            {format(new Date(prescription.createdAt), 'dd MMM yyyy, HH:mm')}
          </p>
          {prescription.status && <PrescriptionStatusBadge status={prescription.status} />}
        </div>
      </div>

      <Separator className="mb-6" />

      {/* Patient info */}
      <div className="grid grid-cols-2 gap-4 mb-6 text-sm">
        <div>
          <span className="text-muted-foreground">Patient</span>
          <p className="font-medium text-foreground">{prescription.patientName}</p>
        </div>
        <div>
          <span className="text-muted-foreground">Aadhaar</span>
          <p className="font-medium text-foreground tabular-nums">{prescription.patientAadhaar}</p>
        </div>
      </div>

      {/* Rx Symbol + Diagnosis */}
      <div className="mb-6">
        <div className="flex items-baseline gap-3 mb-2">
          <span className="text-3xl font-serif text-primary italic">Rx</span>
          <div>
            <span className="text-xs text-muted-foreground uppercase tracking-wider">Diagnosis</span>
            <h3 className="text-base font-semibold text-foreground">{prescription.diagnosis}</h3>
          </div>
        </div>
      </div>

      {/* Medicines table */}
      <div className="mb-6">
        <table className="w-full text-sm">
          <thead>
            <tr className="text-left text-xs text-muted-foreground uppercase tracking-wider">
              <th className="pb-3 font-medium">Medicine</th>
              <th className="pb-3 font-medium">Dosage</th>
              <th className="pb-3 font-medium">Frequency</th>
              <th className="pb-3 font-medium">Duration</th>
            </tr>
          </thead>
          <tbody>
            {prescription.medicines.map((med, idx) => (
              <tr key={idx} className="border-b border-border last:border-0">
                <td className="py-3 font-medium text-foreground">{med.name}</td>
                <td className="py-3 text-muted-foreground">{med.dosage}</td>
                <td className="py-3 text-muted-foreground">{med.frequency}</td>
                <td className="py-3 text-muted-foreground tabular-nums">{med.duration}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Instructions */}
      <div className="p-4 rounded-md bg-muted/30 mb-6">
        <span className="text-xs text-muted-foreground uppercase tracking-wider font-medium">Instructions</span>
        <p className="text-sm text-foreground mt-1 leading-relaxed" style={{ textWrap: 'pretty' } as React.CSSProperties}>
          {prescription.instructions}
        </p>
      </div>

      {/* Remarks */}
      {prescription.remarks && (
        <div className="p-4 rounded-md bg-red-600/5 border border-red-600/10 mb-6">
          <span className="text-xs text-red-600 uppercase tracking-wider font-medium">Remarks</span>
          <p className="text-sm text-foreground mt-1 leading-relaxed" style={{ textWrap: 'pretty' } as React.CSSProperties}>
            {prescription.remarks}
          </p>
        </div>
      )}

      {/* Footer */}
      <div className="flex items-end justify-between pt-4 border-t border-border">
        <div className="text-xs text-muted-foreground">
          <p>Prescription ID: <span className="tabular-nums">{prescription.id.toUpperCase()}</span></p>
          <p>This is a digitally generated e-prescription.</p>
        </div>
        <div className="text-right">
          <p className="text-sm font-medium text-foreground">{prescription.doctorName}</p>
          <p className="text-xs text-muted-foreground">Authorized Signatory</p>
        </div>
      </div>
    </div>
  );
};

export default EPrescription;
