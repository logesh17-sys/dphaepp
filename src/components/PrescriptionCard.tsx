import { Prescription } from '@/types';
import { Link } from 'react-router-dom';
import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { PrescriptionStatusBadge } from '@/components/PrescriptionStatusBadge';
import { UserAvatar } from '@/components/UserAvatar';

interface PrescriptionCardProps {
  prescription: Prescription;
  basePath: string;
}

export const PrescriptionCard = ({ prescription, basePath }: PrescriptionCardProps) => {
  const isDoctor = basePath.includes('doctor');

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
        <div className="flex items-center gap-3">
          <UserAvatar
            name={isDoctor ? prescription.patientName : prescription.doctorName}
            role={isDoctor ? 'patient' : 'doctor'}
            size="sm"
          />
          <div className="flex-1 min-w-0">
            <h3 className="font-semibold text-foreground text-sm truncate group-hover:text-primary transition-colors duration-200">
              {prescription.diagnosis}
            </h3>
            <p className="text-xs text-muted-foreground mt-0.5">
              {isDoctor ? prescription.patientName : prescription.doctorName} · {format(new Date(prescription.createdAt), 'dd MMM yyyy')}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {prescription.status && <PrescriptionStatusBadge status={prescription.status} />}
          </div>
        </div>
      </Link>
    </motion.div>
  );
};

export default PrescriptionCard;
