export type UserRole = 'doctor' | 'patient';

export type PrescriptionStatus = 'active' | 'completed';

export interface User {
  id: string;
  role: UserRole;
  name: string;
  email: string;
  phone: string;
  aadhaarNumber?: string;
  licenseNumber?: string;
  hospitalName?: string;
}

export interface Prescription {
  id: string;
  doctorId: string;
  doctorName: string;
  hospitalName: string;
  patientId: string;
  patientName: string;
  patientAadhaar: string;
  diagnosis: string;
  medicines: Medicine[];
  instructions: string;
  createdAt: string;
  status?: PrescriptionStatus;
  remarks?: string;
}

export interface Medicine {
  name: string;
  dosage: string;
  frequency: string;
  duration: string;
}
