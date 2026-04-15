import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { motion } from 'framer-motion';
import { useAuth } from '@/contexts/AuthContext';
import { toast } from 'sonner';

const Login = () => {
  const navigate = useNavigate();
  const { login, isAuthenticated, currentUser, isLoading } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // If already logged in, redirect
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
    <div className="min-h-screen bg-background flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 bg-primary/5 items-center justify-center p-12">
        <div className="max-w-md">
          <div className="w-12 h-12 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center mb-6">
            <span className="text-red-600 font-bold text-2xl leading-none">✚</span>
          </div>
          <h2 className="text-2xl font-semibold text-foreground mb-3 tracking-tight">
            Welcome back to DPHeP Portal
          </h2>
          <p className="text-muted-foreground leading-relaxed" style={{ textWrap: 'pretty' } as React.CSSProperties}>
            Access your clinical dashboard to manage prescriptions, patient records, and digital health documents securely.
          </p>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex items-center justify-center p-6">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.3 }}
          className="w-full max-w-sm"
        >
          <div className="lg:hidden flex items-center gap-2 mb-8">
            <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <span className="text-red-600 font-bold text-lg leading-none">✚</span>
            </div>
            <span className="font-semibold text-foreground">DPHeP Portal</span>
          </div>

          <h1 className="text-2xl font-semibold text-foreground mb-1 tracking-tight">Sign in</h1>
          <p className="text-sm text-muted-foreground mb-6">Enter your credentials to access your account</p>

          {error && (
            <motion.div
              initial={{ opacity: 0, y: -5 }}
              animate={{ opacity: 1, y: 0 }}
              className="mb-4 p-3 rounded-lg bg-destructive/10 border border-destructive/20 text-sm text-destructive"
            >
              {error}
            </motion.div>
          )}

          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input
                id="email"
                type="email"
                placeholder="name@hospital.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                required
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                placeholder="••••••••"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
              />
            </div>
            <Button type="submit" className="w-full" disabled={loading}>
              {loading ? 'Signing in...' : 'Sign in'}
            </Button>
          </form>

          <p className="text-sm text-muted-foreground text-center mt-6">
            Don't have an account?{' '}
            <Link to="/register" className="text-primary font-medium hover:underline">
              Create account
            </Link>
          </p>
          <p className="text-xs text-muted-foreground text-center mt-2">
            <Link to="/" className="hover:underline">← Back to home</Link>
          </p>

          {/* Demo hint */}
          <div className="mt-8 p-3 rounded-lg bg-muted/50 text-xs text-muted-foreground">
            <p className="font-medium mb-1">Demo Accounts</p>
            <p><strong>Doctor:</strong> priya.sharma@hospital.in / doctor123</p>
            <p><strong>Patient:</strong> rahul.verma@email.com / patient123</p>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Login;
