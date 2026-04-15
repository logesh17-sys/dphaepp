import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { ThemeToggle } from '@/components/ThemeToggle';
import {
  Shield,
  FileText,
  Users,
  ArrowRight,
  UserPlus,
  ClipboardList,
  Smartphone,
  Star,
  Heart,
  Zap,
  Lock,
  Globe,
} from 'lucide-react';
import { useEffect, useState } from 'react';

const transition = { type: "tween" as const, ease: [0.25, 0.1, 0.25, 1] as [number, number, number, number], duration: 0.5 };

const features = [
  {
    icon: FileText,
    title: 'Digital E-Prescriptions',
    description: 'Issue and manage prescriptions digitally with full audit trails and instant patient access.',
  },
  {
    icon: Shield,
    title: 'Secure & Verified',
    description: 'Aadhaar-linked identity verification ensures every prescription reaches the right patient.',
  },
  {
    icon: Users,
    title: 'Connected Care',
    description: 'Patients instantly receive prescriptions. No paper, no delays, no lost records.',
  },
  {
    icon: Zap,
    title: 'Instant Access',
    description: 'Prescriptions are available to patients within seconds of being issued by the doctor.',
  },
  {
    icon: Lock,
    title: 'Privacy First',
    description: 'SHA-256 encrypted passwords and role-based access control protect all health data.',
  },
  {
    icon: Globe,
    title: 'Access Anywhere',
    description: 'Works on any device with a browser. Access your health records from anywhere, anytime.',
  },
];

const steps = [
  {
    icon: UserPlus,
    step: '01',
    title: 'Create Account',
    description: 'Register as a doctor or patient with verified credentials and Aadhaar identification.',
  },
  {
    icon: ClipboardList,
    step: '02',
    title: 'Doctor Issues Prescription',
    description: 'Doctor searches the patient, fills in diagnosis & medicines, and issues a digital e-prescription.',
  },
  {
    icon: Smartphone,
    step: '03',
    title: 'Patient Views Instantly',
    description: 'The prescription appears in the patient\'s dashboard immediately. No paper, no waiting.',
  },
];

const testimonials = [
  {
    name: 'Dr. Ananya Iyer',
    role: 'Cardiologist, AIIMS Delhi',
    quote: 'DPHeP Portal has streamlined my prescription workflow. I can issue prescriptions in under a minute and my patients love the instant access.',
    rating: 5,
  },
  {
    name: 'Vikram Patel',
    role: 'Patient',
    quote: 'No more losing paper prescriptions! I can access all my medical records in one place, and even show them to my pharmacist from my phone.',
    rating: 5,
  },
  {
    name: 'Dr. Meera Reddy',
    role: 'General Physician',
    quote: 'The patient management and prescription history features save me hours every week. The analytics dashboard helps me track my practice growth.',
    rating: 5,
  },
];

// Animated counter hook
function useCounter(target: number, duration: number = 2000) {
  const [count, setCount] = useState(0);
  const [started, setStarted] = useState(false);

  useEffect(() => {
    if (!started) return;
    let start = 0;
    const increment = target / (duration / 16);
    const timer = setInterval(() => {
      start += increment;
      if (start >= target) {
        setCount(target);
        clearInterval(timer);
      } else {
        setCount(Math.floor(start));
      }
    }, 16);
    return () => clearInterval(timer);
  }, [target, duration, started]);

  return { count, startCounting: () => setStarted(true) };
}

const StatCounter = ({ value, suffix, label }: { value: number; suffix: string; label: string }) => {
  const { count, startCounting } = useCounter(value);

  return (
    <motion.div
      className="text-center"
      initial={{ opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true }}
      onViewportEnter={startCounting}
    >
      <p className="text-3xl md:text-4xl font-bold text-foreground tabular-nums">
        {count.toLocaleString()}{suffix}
      </p>
      <p className="text-sm text-muted-foreground mt-1">{label}</p>
    </motion.div>
  );
};

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border bg-surface/80 backdrop-blur-sm sticky top-0 z-50">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
              <span className="text-red-600 font-bold text-lg leading-none">✚</span>
            </div>
            <span className="font-semibold text-foreground tracking-tight">DPHeP Portal</span>
          </div>
          <div className="flex items-center gap-3">
            <ThemeToggle />
            <Link to="/login">
              <Button variant="ghost" size="sm">Sign in</Button>
            </Link>
            <Link to="/register">
              <Button size="sm">Get Started</Button>
            </Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="hero-gradient relative overflow-hidden">
        <div className="bg-grid absolute inset-0 opacity-30" />
        <div className="max-w-6xl mx-auto px-6 pt-20 pb-24 relative">
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={transition}
            className="max-w-2xl"
          >
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-6 border border-primary/20">
              <Shield className="w-3 h-3" />
              Digital Patient Health & e-Prescription Portal
            </div>
            <h1 className="text-4xl md:text-5xl lg:text-6xl font-semibold text-foreground leading-tight tracking-tight mb-4">
              Digital prescriptions,{' '}
              <span className="text-gradient">delivered instantly.</span>
            </h1>
            <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl" style={{ textWrap: 'pretty' } as React.CSSProperties}>
              A clinical-grade platform for issuing, managing, and accessing e-prescriptions. Built for doctors who value precision and patients who deserve transparency.
            </p>
            <div className="flex items-center gap-3 flex-wrap">
              <Link to="/register">
                <Button size="lg" className="gap-2 shadow-lg shadow-primary/25">
                  Create Account <ArrowRight className="w-4 h-4" />
                </Button>
              </Link>
              <Link to="/login">
                <Button variant="outline" size="lg">
                  Sign In
                </Button>
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Trust stats */}
      <section className="border-y border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            <StatCounter value={10000} suffix="+" label="Prescriptions Issued" />
            <StatCounter value={500} suffix="+" label="Doctors Registered" />
            <StatCounter value={8000} suffix="+" label="Patients Served" />
            <StatCounter value={99} suffix="%" label="Uptime" />
          </div>
        </div>
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-semibold text-foreground tracking-tight mb-3">
            Everything you need for digital healthcare
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            A comprehensive platform designed for modern healthcare delivery.
          </p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ ...transition, delay: i * 0.05 }}
              className="clinical-card cursor-default group"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4 group-hover:bg-primary/20 transition-colors">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="bg-card border-y border-border">
        <div className="max-w-6xl mx-auto px-6 py-24">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            className="text-center mb-16"
          >
            <h2 className="text-3xl font-semibold text-foreground tracking-tight mb-3">
              How it works
            </h2>
            <p className="text-muted-foreground max-w-lg mx-auto">
              Three simple steps to digital healthcare.
            </p>
          </motion.div>
          <div className="grid md:grid-cols-3 gap-8">
            {steps.map((step, i) => (
              <motion.div
                key={step.step}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ ...transition, delay: i * 0.1 }}
                className="text-center relative"
              >
                <div className="w-16 h-16 rounded-2xl bg-primary/10 flex items-center justify-center mx-auto mb-5 relative">
                  <step.icon className="w-7 h-7 text-primary" />
                  <span className="absolute -top-2 -right-2 w-6 h-6 rounded-full bg-primary text-primary-foreground text-xs font-bold flex items-center justify-center">
                    {step.step}
                  </span>
                </div>
                <h3 className="font-semibold text-foreground text-lg mb-2">{step.title}</h3>
                <p className="text-sm text-muted-foreground leading-relaxed max-w-xs mx-auto">{step.description}</p>
                {i < steps.length - 1 && (
                  <div className="hidden md:block absolute top-8 left-[60%] w-[80%] border-t-2 border-dashed border-border" />
                )}
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section className="max-w-6xl mx-auto px-6 py-24">
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true }}
          className="text-center mb-16"
        >
          <h2 className="text-3xl font-semibold text-foreground tracking-tight mb-3">
            Trusted by healthcare professionals
          </h2>
          <p className="text-muted-foreground max-w-lg mx-auto">
            See what doctors and patients are saying about DPHeP Portal.
          </p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-6">
          {testimonials.map((t, i) => (
            <motion.div
              key={t.name}
              initial={{ opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ ...transition, delay: i * 0.05 }}
              className="clinical-card-static"
            >
              <div className="flex gap-0.5 mb-3">
                {Array.from({ length: t.rating }).map((_, j) => (
                  <Star key={j} className="w-4 h-4 fill-yellow-400 text-yellow-400" />
                ))}
              </div>
              <p className="text-sm text-foreground leading-relaxed mb-4 italic">"{t.quote}"</p>
              <div>
                <p className="text-sm font-semibold text-foreground">{t.name}</p>
                <p className="text-xs text-muted-foreground">{t.role}</p>
              </div>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="hero-gradient border-y border-border">
        <div className="max-w-6xl mx-auto px-6 py-20 text-center">
          <motion.div
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
          >
            <Heart className="w-10 h-10 text-red-500 mx-auto mb-4" />
            <h2 className="text-3xl font-semibold text-foreground tracking-tight mb-3">
              Ready to digitize your healthcare?
            </h2>
            <p className="text-muted-foreground max-w-md mx-auto mb-8">
              Join thousands of doctors and patients already using DPHeP Portal for seamless e-prescription management.
            </p>
            <Link to="/register">
              <Button size="lg" className="gap-2 shadow-lg shadow-primary/25">
                Get Started Free <ArrowRight className="w-4 h-4" />
              </Button>
            </Link>
          </motion.div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border bg-card">
        <div className="max-w-6xl mx-auto px-6 py-12">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8 mb-8">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <div className="w-7 h-7 rounded-md bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 flex items-center justify-center">
                  <span className="text-red-600 font-bold text-sm leading-none">✚</span>
                </div>
                <span className="font-semibold text-foreground text-sm">DPHeP Portal</span>
              </div>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Clinical-grade digital healthcare platform for modern prescription management.
              </p>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">Platform</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li><Link to="/register" className="hover:text-foreground transition-colors">Create Account</Link></li>
                <li><Link to="/login" className="hover:text-foreground transition-colors">Sign In</Link></li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">For Doctors</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>Issue Prescriptions</li>
                <li>Patient Management</li>
                <li>Analytics Dashboard</li>
              </ul>
            </div>
            <div>
              <h4 className="text-xs font-semibold text-foreground uppercase tracking-wider mb-3">For Patients</h4>
              <ul className="space-y-2 text-xs text-muted-foreground">
                <li>View Prescriptions</li>
                <li>Health Records</li>
                <li>Profile Management</li>
              </ul>
            </div>
          </div>
          <div className="border-t border-border pt-6 flex items-center justify-between text-xs text-muted-foreground">
            <span>© 2026 Digital Patient Health & e-Prescription Portal. All rights reserved.</span>
            <span>Clinical-grade digital healthcare</span>
          </div>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
