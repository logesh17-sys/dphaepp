import { User, Prescription } from '@/types';

export const mockDoctor: User = {
  id: 'doc-1',
  role: 'doctor',
  name: 'Dr. Priya Sharma',
  email: 'priya.sharma@hospital.in',
  phone: '+91 98765 43210',
  licenseNumber: 'MED-2024-8832',
  hospitalName: 'Apollo Multispeciality Hospital',
};

export const mockPatient: User = {
  id: 'pat-1',
  role: 'patient',
  name: 'Rahul Verma',
  email: 'rahul.verma@email.com',
  phone: '+91 91234 56789',
  aadhaarNumber: '4832 7621 9045',
};

export const mockPrescriptions: Prescription[] = [
  {
    id: 'rx-001',
    doctorId: 'doc-1',
    doctorName: 'Dr. Priya Sharma',
    hospitalName: 'Apollo Multispeciality Hospital',
    patientId: 'pat-1',
    patientName: 'Rahul Verma',
    patientAadhaar: '4832 7621 9045',
    diagnosis: 'Acute Upper Respiratory Tract Infection',
    medicines: [
      { name: 'Amoxicillin 500mg', dosage: '1 tablet', frequency: 'Three times daily', duration: '7 days' },
      { name: 'Cetirizine 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '5 days' },
      { name: 'Paracetamol 650mg', dosage: '1 tablet', frequency: 'As needed (max 3/day)', duration: '5 days' },
    ],
    instructions: 'Complete the full course of antibiotics. Stay hydrated. Rest for 2-3 days. Follow up if symptoms persist after 5 days.',
    createdAt: '2026-03-15T10:30:00Z',
  },
  {
    id: 'rx-002',
    doctorId: 'doc-1',
    doctorName: 'Dr. Priya Sharma',
    hospitalName: 'Apollo Multispeciality Hospital',
    patientId: 'pat-1',
    patientName: 'Rahul Verma',
    patientAadhaar: '4832 7621 9045',
    diagnosis: 'Vitamin D Deficiency',
    medicines: [
      { name: 'Cholecalciferol 60000 IU', dosage: '1 sachet', frequency: 'Once weekly', duration: '8 weeks' },
      { name: 'Calcium Carbonate 500mg', dosage: '1 tablet', frequency: 'Twice daily after meals', duration: '90 days' },
    ],
    instructions: 'Take Vitamin D sachet with milk on a fixed day each week. Ensure adequate sun exposure (15-20 mins daily). Recheck levels after 3 months.',
    createdAt: '2026-03-10T14:15:00Z',
  },
  {
    id: 'rx-003',
    doctorId: 'doc-1',
    doctorName: 'Dr. Priya Sharma',
    hospitalName: 'Apollo Multispeciality Hospital',
    patientId: 'pat-1',
    patientName: 'Rahul Verma',
    patientAadhaar: '4832 7621 9045',
    diagnosis: 'Seasonal Allergic Rhinitis',
    medicines: [
      { name: 'Montelukast 10mg', dosage: '1 tablet', frequency: 'Once daily at night', duration: '14 days' },
      { name: 'Fluticasone Nasal Spray', dosage: '2 sprays each nostril', frequency: 'Once daily in morning', duration: '14 days' },
    ],
    instructions: 'Avoid known allergens and dust. Use nasal spray before exposure to allergens. Return if symptoms worsen.',
    createdAt: '2026-02-28T09:00:00Z',
  },
];
