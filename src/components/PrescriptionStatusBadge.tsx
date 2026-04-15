import { PrescriptionStatus } from '@/types';
import { Badge } from '@/components/ui/badge';
import { CheckCircle2, Clock } from 'lucide-react';

interface PrescriptionStatusBadgeProps {
  status: PrescriptionStatus;
}

export function PrescriptionStatusBadge({ status }: PrescriptionStatusBadgeProps) {
  if (status === 'active') {
    return (
      <Badge className="bg-accent/15 text-accent border-accent/20 hover:bg-accent/20 gap-1 text-[11px] font-medium">
        <Clock className="w-3 h-3" />
        Active
      </Badge>
    );
  }

  return (
    <Badge variant="secondary" className="gap-1 text-[11px] font-medium">
      <CheckCircle2 className="w-3 h-3" />
      Completed
    </Badge>
  );
}
