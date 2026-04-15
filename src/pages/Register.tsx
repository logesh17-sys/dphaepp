import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { UserRole } from '@/types';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const Register = () => {
  const navigate = useNavigate();
  const { register } = useAuth();
  const [role, setRole] = useState<UserRole>('patient');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Form fields
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [aadhaarNumber, setAadhaarNumber] = useState('');
  const [licenseNumber, setLicenseNumber] = useState('');
  const [hospitalName, setHospitalName] = useState('');

  const formatAadhaar = (value: string) => {
    const digits = value.replace(/\D/g, '').slice(0, 12);
    return digits.replace(/(\d{4})(?=\d)/g, '$1 ');
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    // Validation
    if (password.length < 8) {
      setError('Password must be at least 8 characters long.');
      setLoading(false);
      return;
    }

    if (role === 'patient' && aadhaarNumber.replace(/\s/g, '').length !== 12) {
      setError('Please enter a valid 12-digit Aadhaar number.');
      setLoading(false);
      return;
    }

    try {
      const user = await register({
        role,
        name,
        email,
        phone,
        password,
        ...(role === 'patient' ? { aadhaarNumber } : {}),
        ...(role === 'doctor' ? { licenseNumber, hospitalName } : {}),
      });
      toast.success(`Welcome to DPHeP Portal, ${user.name}!`, {
        description: `Your ${role} account has been created successfully.`,
      });
      navigate(role === 'doctor' ? '/doctor' : '/patient');
    } catch (err: any) {
      setError(err.message || 'Registration failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-6">
      <motion.div
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
            <span className="text-red-600 font-bold text-lg leading-none">✚</span>
          </div>
          <span className="font-semibold text-foreground">DPHeP Portal</span>
        </div>

        <h1 className="text-2xl font-semibold text-foreground mb-1 tracking-tight">Create account</h1>
        <p className="text-sm text-muted-foreground mb-6">Register as a doctor or patient to get started</p>

        {error && (
          <motion.div
            initial={{ opacity: 0, y: -5 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive"
          >
            {error}
          </motion.div>
        )}

        {/* Role selector */}
        <div className="grid grid-cols-2 gap-2 mb-6">
          {(['patient', 'doctor'] as UserRole[]).map((r) => (
            <button
              key={r}
              type="button"
              onClick={() => {
                setRole(r);
                setError('');
              }}
              className={`p-3 rounded-lg border text-sm font-medium transition-all duration-200 ${
                role === r
                  ? 'border-primary bg-primary/5 text-primary'
                  : 'border-border bg-card text-muted-foreground hover:border-primary/30'
              }`}
            >
              {r === 'doctor' ? '🩺 Doctor' : '👤 Patient'}
            </button>
          ))}
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label>Full Name</Label>
            <Input
              placeholder="Enter your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
            />
          </div>

          {role === 'patient' && (
            <div className="space-y-2">
              <Label>Aadhaar Number</Label>
              <Input
                placeholder="0000 0000 0000"
                value={aadhaarNumber}
                onChange={(e) => setAadhaarNumber(formatAadhaar(e.target.value))}
                maxLength={14}
                className="tabular-nums"
                required
              />
              <p className="text-xs text-muted-foreground">Ensure Aadhaar matches the patient's physical ID card.</p>
            </div>
          )}

          {role === 'doctor' && (
            <>
              <div className="space-y-2">
                <Label>Medical License Number</Label>
                <Input
                  placeholder="MED-XXXX-XXXX"
                  value={licenseNumber}
                  onChange={(e) => setLicenseNumber(e.target.value)}
                  className="tabular-nums"
                  required
                />
              </div>
              <div className="space-y-2">
                <Label>Hospital / Clinic Name</Label>
                <Input
                  placeholder="Enter hospital or clinic name"
                  value={hospitalName}
                  onChange={(e) => setHospitalName(e.target.value)}
                  required
                />
              </div>
            </>
          )}

          <div className="space-y-2">
            <Label>Phone Number</Label>
            <Input
              type="tel"
              placeholder="+91 XXXXX XXXXX"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Email</Label>
            <Input
              type="email"
              placeholder="name@example.com"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              required
            />
          </div>

          <div className="space-y-2">
            <Label>Password</Label>
            <Input
              type="password"
              placeholder="Minimum 8 characters"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              minLength={8}
              required
            />
          </div>

          <Button type="submit" className="w-full" disabled={loading}>
            {loading ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-sm text-muted-foreground text-center mt-6">
          Already have an account?{' '}
          <Link to="/login" className="text-primary font-medium hover:underline">
            Sign in
          </Link>
        </p>
        <p className="text-xs text-muted-foreground text-center mt-2">
          <Link to="/" className="hover:underline">← Back to home</Link>
        </p>
      </motion.div>
    </div>
  );
};

export default Register;
