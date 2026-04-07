import { Prescription } from '@/types';
import { Link } from 'react-router-dom';
import { Badge } from '@/components/ui/badge';
import { format } from 'date-fns';
import { motion } from 'framer-motion';

interface PrescriptionCardProps {
  prescription: Prescription;
  basePath: string;
}

const PrescriptionCard = ({ prescription, basePath }: PrescriptionCardProps) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ type: 'tween', ease: [0.25, 0.1, 0.25, 1], duration: 0.2 }}
    >
      <Link
        to={`${basePath}/prescription/${prescription.id}`}
        className="block clinical-card group"
      >
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h3 className="font-semibold text-foreground text-base truncate group-hover:text-primary transition-colors duration-200">
              {prescription.diagnosis}
            </h3>
            <p className="text-sm text-muted-foreground mt-1">
              {prescription.doctorName} · {format(new Date(prescription.createdAt), 'dd MMM yyyy')}
            </p>
          </div>
          <Badge variant="secondary" className="shrink-0 text-xs">
            {prescription.medicines.length} {prescription.medicines.length === 1 ? 'medicine' : 'medicines'}
          </Badge>
        </div>
      </Link>
    </motion.div>
  );
};

export default PrescriptionCard;
