import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const FEATURES = [
  { icon: '💊', text: 'Digital E-Prescriptions' },
  { icon: '🛡️', text: 'Aadhaar-Verified Patients' },
  { icon: '📋', text: 'Complete Health Records' },
  { icon: '⚡', text: 'Instant Delivery' },
];

const Login = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, currentUser, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isLoading && isAuthenticated && currentUser) {
      navigate(currentUser.role === 'doctor' ? '/doctor' : '/patient', { replace: true });
    }
  }, [isLoading, isAuthenticated, currentUser, navigate]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const user = await login(email, password);
      toast.success(`Welcome back, ${user.name}!`);
      navigate(user.role === 'doctor' ? '/doctor' : '/patient');
    } catch (err: any) {
      setError(err.message || 'Login failed. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-background flex overflow-hidden relative">
      {/* Decorative geo */}
      <div className="hidden lg:block absolute inset-0 pointer-events-none hero-gradient" />

      {/* ── LEFT PANEL ── */}
      <div className="hidden lg:flex lg:w-1/2 relative items-center justify-center p-12 overflow-hidden">
        <div className="absolute inset-0 bg-primary/5 dark:bg-primary/[.03]" style={{ clipPath: 'polygon(0 0,100% 0,88% 100%,0 100%)', borderRight: '1px solid hsl(var(--border))' }} />
        <div className="relative z-10 max-w-md animate-fade-up">
          {/* Logo */}
          <div className="flex items-center gap-3 mb-10">
            <div
              className="w-12 h-12 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#F97316)', boxShadow: '0 0 24px rgba(249,115,22,.45)' }}
            >
              <svg viewBox="0 0 32 32" width="22" height="22" fill="none">
                <rect x="12" y="3" width="8" height="26" rx="2" fill="white"/>
                <rect x="3" y="12" width="26" height="8" rx="2" fill="white"/>
              </svg>
            </div>
            <span className="font-bold text-[22px] text-foreground" style={{ fontFamily: 'Space Grotesk,sans-serif' }}>
              DPHe<span className="text-amber-500">PP</span>
            </span>
          </div>

          <h2 className="text-[32px] font-bold text-foreground leading-[1.15] mb-3.5" style={{ fontFamily: 'Space Grotesk,sans-serif' }}>
            Healthcare that<br />
            <span className="text-gradient animate-shimmer">moves at the speed<br />of care</span>
          </h2>
          <p className="text-[15px] text-muted-foreground leading-relaxed mb-9">
            India's most trusted e-Prescription Portal for doctors and patients. Secure, instant, Aadhaar-verified.
          </p>

          <div className="space-y-3">
            {FEATURES.map((f, i) => (
              <motion.div
                key={f.text}
                initial={{ opacity: 0, x: -16 }}
                animate={{ opacity: 1, x: 0 }}
                transition={{ delay: 0.1 + i * 0.08 }}
                className="flex items-center gap-3"
              >
                <span className="w-8 h-8 rounded-lg bg-primary/10 border border-primary/15 flex items-center justify-center text-sm shrink-0">
                  {f.icon}
                </span>
                <span className="text-sm text-muted-foreground font-medium">{f.text}</span>
              </motion.div>
            ))}
          </div>
        </div>
      </div>

      {/* ── RIGHT PANEL ── */}
      <div className="flex-1 flex items-center justify-center p-6 relative z-10">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="w-full max-w-sm"
        >
          {/* Mobile logo */}
          <div className="flex items-center gap-2.5 mb-8 lg:hidden">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center"
              style={{ background: 'linear-gradient(135deg,#F59E0B,#F97316)', boxShadow: '0 0 14px rgba(249,115,22,.4)' }}
            >
              <svg viewBox="0 0 32 32" width="16" height="16" fill="none">
                <rect x="12" y="3" width="8" height="26" rx="2" fill="white"/>
                <rect x="3" y="12" width="26" height="8" rx="2" fill="white"/>
              </svg>
            </div>
            <span className="font-bold text-lg text-foreground" style={{ fontFamily: 'Space Grotesk,sans-serif' }}>
              DPHe<span className="text-amber-500">PP</span>
            </span>
          </div>

          <h1 className="text-2xl font-bold text-foreground mb-1" style={{ fontFamily: 'Space Grotesk,sans-serif' }}>
            Sign in
          </h1>
          <p className="text-sm text-muted-foreground mb-7">
            Enter your credentials to access your portal
          </p>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-5 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <Label htmlFor="email">Email</Label>
              <Input id="email" type="email" placeholder="name@hospital.in" value={email} onChange={(e) => setEmail(e.target.value)} required />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="password">Password</Label>
              <Input id="password" type="password" placeholder="••••••••" value={password} onChange={(e) => setPassword(e.target.value)} required />
            </div>

            <Button
              type="submit"
              disabled={loading}
              className="w-full h-11 text-sm font-semibold btn-orange animate-pulse-orange"
            >
              {loading ? 'Signing in…' : '→ Sign in to DPHePP'}
            </Button>
          </form>

          <p className="text-sm text-muted-foreground text-center mt-5">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary font-semibold hover:underline">Create account</Link>
          </p>
          <p className="text-xs text-muted-foreground text-center mt-1.5">
            <Link to="/" className="hover:underline">← Back to home</Link>
          </p>

          {/* Demo hint */}
          <div className="mt-8 p-4 rounded-xl bg-muted/50 border border-border text-xs space-y-1">
            <p className="font-semibold text-amber-500 mb-1.5">🔑 Demo Accounts</p>
            <p className="text-muted-foreground"><span className="text-foreground font-semibold">Doctor:</span> priya.sharma@hospital.in / doctor123</p>
            <p className="text-muted-foreground"><span className="text-foreground font-semibold">Patient:</span> rahul.verma@email.com / patient123</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
