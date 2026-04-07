import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Shield, FileText, Users, ArrowRight } from 'lucide-react';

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
];

const Landing = () => {
  return (
    <div className="min-h-screen bg-background">
      {/* Nav */}
      <nav className="border-b border-border bg-surface">
        <div className="max-w-6xl mx-auto px-6 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center">
              <span className="text-primary-foreground font-semibold text-sm">Rx</span>
            </div>
            <span className="font-semibold text-foreground tracking-tight">MedScript</span>
          </div>
          <div className="flex items-center gap-3">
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
      <section className="max-w-6xl mx-auto px-6 pt-24 pb-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={transition}
          className="max-w-2xl"
        >
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-primary/10 text-primary text-xs font-medium mb-6">
            <Shield className="w-3 h-3" />
            Secure Digital Healthcare Records
          </div>
          <h1 className="text-4xl md:text-5xl font-semibold text-foreground leading-tight tracking-tight mb-4">
            Digital prescriptions,{' '}
            <span className="text-primary">delivered instantly.</span>
          </h1>
          <p className="text-lg text-muted-foreground leading-relaxed mb-8 max-w-xl" style={{ textWrap: 'pretty' } as React.CSSProperties}>
            A clinical-grade platform for issuing, managing, and accessing e-prescriptions. Built for doctors who value precision and patients who deserve transparency.
          </p>
          <div className="flex items-center gap-3">
            <Link to="/register">
              <Button size="lg" className="gap-2">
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
      </section>

      {/* Features */}
      <section className="max-w-6xl mx-auto px-6 pb-24">
        <div className="grid md:grid-cols-3 gap-6">
          {features.map((feature, i) => (
            <motion.div
              key={feature.title}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ ...transition, delay: 0.1 + i * 0.05 }}
              className="clinical-card cursor-default"
            >
              <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center mb-4">
                <feature.icon className="w-5 h-5 text-primary" />
              </div>
              <h3 className="font-semibold text-foreground mb-2">{feature.title}</h3>
              <p className="text-sm text-muted-foreground leading-relaxed">{feature.description}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-border py-6">
        <div className="max-w-6xl mx-auto px-6 flex items-center justify-between text-xs text-muted-foreground">
          <span>© 2026 MedScript. All rights reserved.</span>
          <span>Clinical-grade digital healthcare</span>
        </div>
      </footer>
    </div>
  );
};

export default Landing;
