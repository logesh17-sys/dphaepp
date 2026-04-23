import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter, Route, Routes } from "react-router-dom";
import { Toaster as Sonner } from "@/components/ui/sonner";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import { AuthProvider } from "@/contexts/AuthContext";
import ProtectedRoute from "@/components/ProtectedRoute";
import Landing from "./pages/Landing";
import Login from "./pages/Login";
import Register from "./pages/Register";
import DoctorDashboard from "./pages/DoctorDashboard";
import DoctorPrescriptions from "./pages/DoctorPrescriptions";
import CreatePrescription from "./pages/CreatePrescription";
import DoctorProfile from "./pages/DoctorProfile";
import DoctorPatients from "./pages/DoctorPatients";
import PatientDashboard from "./pages/PatientDashboard";
import PatientPrescriptions from "./pages/PatientPrescriptions";
import PatientProfile from "./pages/PatientProfile";
import PrescriptionView from "./pages/PrescriptionView";
import PharmacyLocator from "./pages/PharmacyLocator";
import PatientAccessWizard from "./pages/PatientAccessWizard";
import NotFound from "./pages/NotFound";

const queryClient = new QueryClient();

const App = () => (
  <QueryClientProvider client={queryClient}>
    <TooltipProvider>
      <BrowserRouter>
        <AuthProvider>
          <Toaster />
          <Sonner />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<Login />} />
            <Route path="/register" element={<Register />} />
            <Route path="/doctor" element={<ProtectedRoute requiredRole="doctor"><DoctorDashboard /></ProtectedRoute>} />
            <Route path="/doctor/prescriptions" element={<ProtectedRoute requiredRole="doctor"><DoctorPrescriptions /></ProtectedRoute>} />
            <Route path="/doctor/prescribe" element={<ProtectedRoute requiredRole="doctor"><CreatePrescription /></ProtectedRoute>} />
            <Route path="/doctor/profile" element={<ProtectedRoute requiredRole="doctor"><DoctorProfile /></ProtectedRoute>} />
            <Route path="/doctor/patients" element={<ProtectedRoute requiredRole="doctor"><DoctorPatients /></ProtectedRoute>} />
            <Route path="/doctor/patient-access" element={<ProtectedRoute requiredRole="doctor"><PatientAccessWizard /></ProtectedRoute>} />
            <Route path="/doctor/prescription/:id" element={<ProtectedRoute requiredRole="doctor"><PrescriptionView /></ProtectedRoute>} />
            <Route path="/patient" element={<ProtectedRoute requiredRole="patient"><PatientDashboard /></ProtectedRoute>} />
            <Route path="/patient/prescriptions" element={<ProtectedRoute requiredRole="patient"><PatientPrescriptions /></ProtectedRoute>} />
            <Route path="/patient/profile" element={<ProtectedRoute requiredRole="patient"><PatientProfile /></ProtectedRoute>} />
            <Route path="/patient/prescription/:id" element={<ProtectedRoute requiredRole="patient"><PrescriptionView /></ProtectedRoute>} />
            <Route path="/patient/pharmacies" element={<ProtectedRoute requiredRole="patient"><PharmacyLocator /></ProtectedRoute>} />
            <Route path="*" element={<NotFound />} />
          </Routes>
        </AuthProvider>
      </BrowserRouter>
    </TooltipProvider>
  </QueryClientProvider>
);

export default App;
