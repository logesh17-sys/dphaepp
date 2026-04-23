/**
 * src/hooks/usePrescriptions.ts
 * Generic async hook for fetching prescriptions from the backend.
 * Replaces useMemo(synchronous db call) patterns across pages.
 */

import { useState, useEffect } from 'react';
import type { Prescription } from '@/types';
import { getPrescriptionsByDoctor, getPrescriptionsByPatient } from '@/lib/db';

export function useDoctorPrescriptions(doctorId: string | undefined) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!doctorId) { setIsLoading(false); return; }
    setIsLoading(true);
    getPrescriptionsByDoctor(doctorId)
      .then(setPrescriptions)
      .catch(() => setPrescriptions([]))
      .finally(() => setIsLoading(false));
  }, [doctorId]);

  return { prescriptions, isLoading };
}

export function usePatientPrescriptions(patientId: string | undefined) {
  const [prescriptions, setPrescriptions] = useState<Prescription[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    if (!patientId) { setIsLoading(false); return; }
    setIsLoading(true);
    getPrescriptionsByPatient(patientId)
      .then(setPrescriptions)
      .catch(() => setPrescriptions([]))
      .finally(() => setIsLoading(false));
  }, [patientId]);

  return { prescriptions, isLoading };
}
