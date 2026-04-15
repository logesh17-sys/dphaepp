import { Link } from 'react-router-dom';
import { useEffect, useRef, useState } from 'react';

/* ── tiny helpers ── */
function useCounter(target: number, duration = 1400) {
  const [count, setCount] = useState(0);
  const started = useRef(false);
  const start = () => {
    if (started.current) return;
    started.current = true;
    const t0 = performance.now();
    const tick = (now: number) => {
      const p = Math.min((now - t0) / duration, 1);
      const eased = 1 - Math.pow(1 - p, 3);
      setCount(Math.round(target * eased));
      if (p < 1) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  return { count, start };
}

const StatPill = ({ value, suffix, label }: { value: number; suffix: string; label: string }) => {
  const { count, start } = useCounter(value);
  return (
    <div
      className="dphep-stat-pill"
      ref={el => { if (el) { const ob = new IntersectionObserver(e => { if (e[0].isIntersecting) { start(); ob.disconnect(); } }, { threshold: 0.3 }); ob.observe(el); } }}
    >
      <div>
        <div className="dphep-stat-num">{count.toLocaleString()}<span>{suffix}</span></div>
        <div className="dphep-stat-lbl">{label}</div>
      </div>
    </div>
  );
};

const STEPS = [
  { n: '1', title: 'Create Account', body: 'Register as a doctor or patient with your medical registration number and Aadhaar identification. Verified in seconds.' },
  { n: '2', title: 'Set Up Clinic', body: 'Add clinic details, logo, letterhead, and staff members. Your branded prescriptions are ready instantly.' },
  { n: '3', title: 'Search Patient', body: 'Search patient by Aadhaar number. Patient info is found and linked automatically.' },
  { n: '4', title: 'Write Prescription', body: 'Fill diagnosis and medicines. Prescription is saved and linked to the patient ID automatically.' },
  { n: '5', title: 'Share & Track', body: 'Patient receives prescription instantly in their dashboard. Track delivery and read status in real time.' },
];

const PANELS = [
  <>
    <div className="dphep-panel-title">🔐 Quick Registration</div>
    <div className="dphep-field-row"><span className="dphep-pill">Name</span><div className="dphep-input-mock" /></div>
    <div className="dphep-field-row"><span className="dphep-pill">License No.</span><div className="dphep-input-mock" /></div>
    <div className="dphep-field-row"><span className="dphep-pill">Password</span><div className="dphep-input-mock" /></div>
    <Link to="/register" className="dphep-btn-sm" style={{ marginTop: 14, display: 'block', textAlign: 'center' }}>Create Account →</Link>
  </>,
  <>
    <div className="dphep-panel-title">🏥 Clinic Profile</div>
    <div className="dphep-field-row" style={{ marginBottom: 14 }}>
      <div style={{ width: 48, height: 48, borderRadius: 10, background: 'rgba(220,38,38,.12)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 22 }}>🏥</div>
      <div><div style={{ fontSize: 13, fontWeight: 600, color: '#F1F5FF' }}>City Care Clinic</div><div style={{ fontSize: 11, color: '#6B7A99' }}>Multi-specialty</div></div>
    </div>
    <div className="dphep-bar" style={{ width: '80%', marginBottom: 6 }} />
    <div style={{ fontSize: 11, color: '#6B7A99' }}>Profile 80% complete</div>
  </>,
  <>
    <div className="dphep-panel-title">🔍 Patient Search</div>
    <div className="dphep-field-row"><span className="dphep-pill">Aadhaar</span><div className="dphep-input-mock" /></div>
    <div style={{ marginTop: 12, padding: '10px 12px', borderRadius: 8, border: '1px solid rgba(220,38,38,.2)', background: 'rgba(220,38,38,.06)' }}>
      <div style={{ fontSize: 12, fontWeight: 600, color: '#F1F5FF' }}>Riya Sharma</div>
      <div style={{ fontSize: 11, color: '#6B7A99' }}>✓ Aadhaar verified · ID #4821</div>
    </div>
  </>,
  <>
    <div className="dphep-panel-title">💊 Prescription Builder</div>
    <div className="dphep-field-row"><span className="dphep-pill">Rx</span><span style={{ fontSize: 13, color: '#F1F5FF' }}>Amoxicillin 500mg</span></div>
    <div className="dphep-field-row"><span className="dphep-pill amber">Dose</span><span style={{ fontSize: 11, color: '#6B7A99' }}>1×3×5 days</span></div>
    <div style={{ height: 1, background: '#1F2B42', margin: '10px 0' }} />
    <div className="dphep-field-row"><span className="dphep-pill">Rx</span><span style={{ fontSize: 13, color: '#F1F5FF' }}>Pantoprazole 40mg</span></div>
    <div className="dphep-field-row"><span className="dphep-pill amber">Dose</span><span style={{ fontSize: 11, color: '#6B7A99' }}>1×1×7 days</span></div>
  </>,
  <>
    <div className="dphep-panel-title">📤 Patient Receives Instantly</div>
    <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' as const, marginBottom: 14 }}>
      <span className="dphep-pill">📱 Dashboard</span>
      <span className="dphep-pill">✉️ Email</span>
      <span className="dphep-pill">💬 SMS</span>
      <span className="dphep-pill emerald">🖨️ Print</span>
    </div>
    <div className="dphep-bar" style={{ width: '65%', marginBottom: 8 }} />
    <div style={{ fontSize: 11, color: '#10B981', fontWeight: 600 }}>✓ Delivered &amp; Read by Patient</div>
  </>,
];

const FEATURES = [
  { icon: '💊', accent: 'rgba(220,38,38,.12)', color: '#F87171', badge: 'Core', title: 'Digital E-Prescriptions', desc: 'Issue and manage prescriptions digitally with full audit trails and instant patient access.', tag: 'AI-Assisted' },
  { icon: '🛡️', accent: 'rgba(245,158,11,.12)', color: '#FBBF24', badge: 'Security', title: 'Secure & Aadhaar-Verified', desc: 'Aadhaar-linked identity verification ensures every prescription reaches the right patient.', tag: 'ABDM Certified' },
  { icon: '📋', accent: 'rgba(16,185,129,.12)', color: '#10B981', badge: 'Records', title: 'Patient Health Records', desc: 'Comprehensive health records with timeline views, visit history, and instant retrieval.', tag: 'HIPAA Compliant' },
  { icon: '⚡', accent: 'rgba(139,92,246,.12)', color: '#A78BFA', badge: 'Speed', title: 'Instant Access', desc: 'Prescriptions appear in the patient\'s dashboard within seconds of being issued.', tag: 'Real-Time' },
  { icon: '🔐', accent: 'rgba(220,38,38,.12)', color: '#F87171', badge: 'Privacy', title: 'Privacy First', desc: 'SHA-256 encrypted passwords and role-based access control protect all health data.', tag: 'End-to-End Encrypted' },
  { icon: '📱', accent: 'rgba(245,158,11,.12)', color: '#FBBF24', badge: 'Access', title: 'Access Anywhere', desc: 'Works on any device with a browser. Access health records from anywhere, anytime.', tag: 'Cross-Platform' },
];

const MARQUEE_ITEMS = ['Digital Prescriptions', 'Aadhaar Verification', 'E-Health Records', 'Patient Dashboard', 'Drug Interaction Alerts', 'Doctor Portal', 'Instant Delivery', 'Secure & Encrypted'];

export default function Landing() {
  const [activeStep, setActiveStep] = useState(0);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(() => {
    timerRef.current = setInterval(() => setActiveStep(s => (s + 1) % STEPS.length), 3200);
    return () => { if (timerRef.current) clearInterval(timerRef.current); };
  }, []);

  const goStep = (i: number) => {
    setActiveStep(i);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = setInterval(() => setActiveStep(s => (s + 1) % STEPS.length), 3200);
  };

  /* scroll reveal */
  useEffect(() => {
    const ob = new IntersectionObserver(entries => {
      entries.forEach(e => { if (e.isIntersecting) { e.target.classList.add('dphep-visible'); ob.unobserve(e.target); } });
    }, { threshold: 0.1 });
    document.querySelectorAll('.dphep-anim').forEach(el => ob.observe(el));
    return () => ob.disconnect();
  }, []);

  return (
    <div className="dphep-root">
      <style>{CSS}</style>

      {/* ── NAVBAR ── */}
      <nav className="dphep-nav">
        <div className="dphep-nav-logo">
          <div className="dphep-logo-icon">
            <svg viewBox="0 0 32 32" width="18" height="18" fill="none"><rect x="12" y="3" width="8" height="26" rx="2" fill="white"/><rect x="3" y="12" width="26" height="8" rx="2" fill="white"/></svg>
          </div>
          <span className="dphep-logo-text">DPHe<span>PP</span></span>
        </div>
        <ul className="dphep-nav-links">
          <li><a href="#features">Features</a></li>
          <li><a href="#how-it-works">How It Works</a></li>
        </ul>
        <Link to="/login" className="dphep-nav-login">Log In</Link>
      </nav>

      {/* ── HERO ── */}
      <section className="dphep-hero" id="hero">
        <div className="dphep-hero-geo" />
        <div className="dphep-hero-left">
          <div className="dphep-badge">
            <span className="dphep-badge-dot" />
            India's Most Trusted e-Prescription Portal
          </div>
          <h1 className="dphep-h1">Healthcare that <em>moves</em> at the speed of care</h1>
          <p className="dphep-hero-desc">
            Streamline prescriptions, automate clinic workflows, and deliver exceptional
            patient experiences — all from one intelligent platform.
          </p>
          <Link to="/login" className="dphep-login-hero">→ Log In to DPHePP</Link>

          <div className="dphep-stats-row">
            <StatPill value={15000} suffix="+" label="Active Doctors" />
            <StatPill value={4200000} suffix="+" label="Prescriptions" />
            <StatPill value={820} suffix="" label="Cities" />
            <StatPill value={99} suffix=".9%" label="Uptime" />
          </div>
        </div>

        <div className="dphep-hero-right">
          <div className="dphep-card-wrap">
            <div className="dphep-chip">✅ Prescription Sent</div>
            <div className="dphep-main-card">
              <div className="dphep-card-hd">
                <span style={{ fontSize: 13, fontWeight: 600, color: '#F1F5FF' }}>💊 Today's Prescriptions</span>
                <span className="dphep-live-badge">● Live</span>
              </div>
              {[['#DC2626','Amoxicillin 500mg','1 tab × 3 times × 5 days'],['#F59E0B','Pantoprazole 40mg','1 tab × 1 time × 7 days'],['#10B981','Metformin 500mg','1 tab × 2 times · ongoing']].map(([c,n,d]) => (
                <div className="dphep-rx-row" key={n}>
                  <div className="dphep-rx-dot" style={{ background: c }} />
                  <div><div className="dphep-rx-name">{n}</div><div className="dphep-rx-dose">{d}</div></div>
                </div>
              ))}
              <div style={{ height: 1, background: '#1F2B42', margin: '14px 0' }} />
              <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
                <div className="dphep-avatar">👤</div>
                <div>
                  <p style={{ fontSize: 12, fontWeight: 600, color: '#F1F5FF', marginBottom: 2 }}>Riya Sharma · Aadhaar verified</p>
                  <span style={{ fontSize: 11, color: '#6B7A99' }}>Shared via Dashboard · 2 min ago</span>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* ── MARQUEE ── */}
      <div className="dphep-marquee-wrap">
        <div className="dphep-marquee-track">
          {[...MARQUEE_ITEMS, ...MARQUEE_ITEMS].map((item, i) => (
            <span className="dphep-marquee-item" key={i}>
              <span className="dphep-marquee-icon">✚</span>{item}
            </span>
          ))}
        </div>
      </div>

      {/* ── FEATURES ── */}
      <section className="dphep-section dphep-features" id="features">
        <div className="dphep-section-hd dphep-anim">
          <div className="dphep-eyebrow">Features</div>
          <h2 className="dphep-h2">Everything your clinic <span>needs</span></h2>
          <p className="dphep-section-sub">Powerful tools designed for modern healthcare providers to save time, reduce errors, and delight patients.</p>
        </div>
        <div className="dphep-bento">
          {FEATURES.map((f, i) => (
            <div className="dphep-bento-card dphep-anim" key={f.title} style={{ animationDelay: `${i * 0.07}s`, transitionDelay: `${i * 0.07}s` }}>
              <div className="dphep-bento-icon" style={{ background: f.accent, color: f.color }}>{f.icon}</div>
              <div className="dphep-bento-badge">{f.badge}</div>
              <h3 className="dphep-bento-title">{f.title}</h3>
              <p className="dphep-bento-desc">{f.desc}</p>
              <div className="dphep-bento-tag">{f.tag}</div>
            </div>
          ))}
        </div>
      </section>

      {/* ── HOW IT WORKS ── */}
      <section className="dphep-section dphep-how" id="how-it-works">
        <div className="dphep-section-hd dphep-anim">
          <div className="dphep-eyebrow">How It Works</div>
          <h2 className="dphep-h2">Go live in <span>5 minutes</span></h2>
          <p className="dphep-section-sub">From sign-up to your first digital prescription — it's that fast.</p>
        </div>

        {/* horizontal timeline */}
        <div className="dphep-timeline dphep-anim">
          {STEPS.map((s, i) => (
            <div key={i} className={`dphep-tl-item${activeStep === i ? ' active' : ''}`} onClick={() => goStep(i)}>
              <div className="dphep-tl-node">{s.n}</div>
              <div className="dphep-tl-body">
                <h4>{s.title}</h4>
                <p>{s.body}</p>
              </div>
            </div>
          ))}
        </div>

        {/* panel */}
        <div className="dphep-panel-wrap dphep-anim">
          <div className="dphep-panel-info">
            <h5 style={{ fontFamily: 'Space Grotesk, sans-serif', fontWeight: 700, fontSize: 18, color: '#F1F5FF', marginBottom: 8 }}>
              Step {activeStep + 1}: {STEPS[activeStep].title}
            </h5>
            <p style={{ fontSize: 14, color: '#6B7A99', lineHeight: 1.7, marginBottom: 18 }}>{STEPS[activeStep].body}</p>
          </div>
          <div className="dphep-panel-mockup">{PANELS[activeStep]}</div>
        </div>
      </section>

      {/* ── FOOTER ── */}
      <footer className="dphep-footer" id="contact">
        <div className="dphep-footer-brand">
          <div className="dphep-nav-logo" style={{ marginBottom: 10 }}>
            <div className="dphep-logo-icon">
              <svg viewBox="0 0 32 32" width="18" height="18" fill="none"><rect x="12" y="3" width="8" height="26" rx="2" fill="white"/><rect x="3" y="12" width="26" height="8" rx="2" fill="white"/></svg>
            </div>
            <span className="dphep-logo-text">DPHe<span>PP</span></span>
          </div>
          <p style={{ fontSize: 13.5, color: '#6B7A99', lineHeight: 1.75, maxWidth: 340 }}>
            India's leading Digital Patient Health &amp; e-Prescription Portal. Trusted by 15,000+ healthcare providers across 820 cities.
          </p>
        </div>
        <div className="dphep-footer-bottom">
          <span>© 2026 DPHePP — Digital Patient Health &amp; e-Prescription Portal. All rights reserved.</span>
          <span>Made with ♥ in India</span>
        </div>
      </footer>
    </div>
  );
}

/* ────────────────────────────────────────────── SCOPED CSS ── */
const CSS = `
@import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@400;500;600;700&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800&display=swap');

.dphep-root{
  font-family:'Plus Jakarta Sans',sans-serif;
  background:#080B14;color:#F1F5FF;
  overflow-x:hidden;line-height:1.6;
}
.dphep-root *{box-sizing:border-box;margin:0;padding:0}

/* scroll reveal */
.dphep-anim{opacity:0;transform:translateY(24px);transition:opacity .65s cubic-bezier(.22,1,.36,1),transform .65s cubic-bezier(.22,1,.36,1)}
.dphep-visible{opacity:1;transform:none}

/* NAVBAR */
.dphep-nav{
  position:sticky;top:0;z-index:100;height:68px;padding:0 48px;
  background:rgba(8,11,20,.92);backdrop-filter:blur(16px);
  border-bottom:1px solid #1F2B42;
  display:flex;align-items:center;justify-content:space-between;
}
.dphep-nav::before{
  content:'';position:absolute;top:0;left:0;right:0;height:2px;
  background:linear-gradient(90deg,transparent,#DC2626,#F59E0B,transparent);
}
.dphep-nav-logo{display:flex;align-items:center;gap:10px;text-decoration:none}
.dphep-logo-icon{
  width:36px;height:36px;border-radius:10px;
  background:linear-gradient(135deg,#DC2626,#EF4444);
  display:flex;align-items:center;justify-content:center;
  box-shadow:0 0 16px rgba(220,38,38,.45);flex-shrink:0;
}
.dphep-logo-text{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:19px;color:#F1F5FF}
.dphep-logo-text span{color:#F59E0B}
.dphep-nav-links{display:flex;gap:32px;list-style:none}
.dphep-nav-links a{font-size:14px;font-weight:500;color:#6B7A99;text-decoration:none;transition:color .15s}
.dphep-nav-links a:hover{color:#F1F5FF}
.dphep-nav-login{
  padding:8px 22px;border-radius:8px;font-size:14px;font-weight:600;
  background:transparent;border:1px solid #243050;color:#6B7A99;
  text-decoration:none;transition:all .2s;
}
.dphep-nav-login:hover{border-color:#DC2626;color:#F1F5FF}

/* HERO */
.dphep-hero{
  min-height:88vh;display:grid;grid-template-columns:1.1fr 0.9fr;
  gap:64px;align-items:center;padding:72px 48px;position:relative;overflow:hidden;
}
.dphep-hero-geo{
  position:absolute;top:0;right:0;width:55%;height:100%;
  background:linear-gradient(135deg,rgba(220,38,38,.04),rgba(245,158,11,.03));
  clip-path:polygon(15% 0,100% 0,100% 100%,0 100%);
  border-left:1px solid rgba(220,38,38,.1);z-index:0;
}
.dphep-hero-left{position:relative;z-index:1}
.dphep-badge{
  display:inline-flex;align-items:center;gap:8px;
  background:rgba(220,38,38,.08);border:1px solid rgba(220,38,38,.2);
  border-radius:6px;padding:5px 14px;font-size:12px;font-weight:600;
  color:#F87171;text-transform:uppercase;letter-spacing:.8px;
  animation:dphepFadeUp .5s ease both;
}
.dphep-badge-dot{
  width:6px;height:6px;border-radius:50%;background:#EF4444;
  animation:dphepBlink 1.5s ease infinite;flex-shrink:0;
}
.dphep-h1{
  font-family:'Space Grotesk',sans-serif;font-weight:700;
  font-size:clamp(36px,5vw,66px);line-height:1.08;letter-spacing:-.5px;
  color:#F1F5FF;margin:20px 0 18px;
  animation:dphepFadeUp .55s ease .1s both;
}
.dphep-h1 em{
  font-style:normal;
  background:linear-gradient(90deg,#DC2626,#F59E0B,#F87171);
  background-size:200% auto;
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
  animation:dphepShimmer 3s linear infinite;
}
.dphep-hero-desc{
  font-size:17px;color:#6B7A99;line-height:1.75;max-width:480px;
  margin-bottom:32px;animation:dphepFadeUp .55s ease .2s both;
}
.dphep-login-hero{
  display:inline-flex;align-items:center;justify-content:center;gap:10px;
  padding:16px 52px;font-size:17px;border-radius:12px;font-weight:700;
  background:linear-gradient(135deg,#DC2626,#EF4444);
  color:#fff;text-decoration:none;cursor:pointer;letter-spacing:.3px;
  box-shadow:0 8px 32px rgba(220,38,38,.35);
  transition:transform .2s,box-shadow .2s;
  animation:dphepFadeUp .55s ease .3s both,dphepPulseRed 3s ease infinite;
  margin-bottom:36px;
}
.dphep-login-hero:hover{transform:translateY(-3px);box-shadow:0 16px 48px rgba(220,38,38,.5)}

/* hero stats */
.dphep-stats-row{display:flex;gap:10px;flex-wrap:wrap;animation:dphepFadeUp .55s ease .4s both}
.dphep-stat-pill{
  display:flex;align-items:center;gap:10px;padding:10px 14px;
  border-radius:10px;background:#111827;border:1px solid #1F2B42;
}
.dphep-stat-num{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:18px;color:#F1F5FF}
.dphep-stat-num span{color:#F59E0B}
.dphep-stat-lbl{font-size:10px;color:#6B7A99;line-height:1.3;max-width:72px;margin-top:1px}

/* hero card */
.dphep-hero-right{position:relative;z-index:1;display:flex;justify-content:center;align-items:center}
.dphep-card-wrap{position:relative;width:100%;max-width:400px;animation:dphepFloat 6s ease-in-out infinite}
.dphep-chip{
  position:absolute;top:-22px;right:-16px;
  background:#111827;border:1px solid #1F2B42;border-radius:12px;
  padding:9px 14px;font-size:13px;font-weight:600;color:#F1F5FF;
  box-shadow:0 8px 24px rgba(0,0,0,.4);
}
.dphep-main-card{
  background:#141C2E;border:1px solid #243050;border-radius:20px;padding:28px;
  box-shadow:0 24px 80px rgba(0,0,0,.5),0 0 0 1px rgba(220,38,38,.06);
}
.dphep-card-hd{display:flex;justify-content:space-between;align-items:center;margin-bottom:18px}
.dphep-live-badge{
  padding:2px 8px;border-radius:20px;font-size:11px;font-weight:600;
  background:rgba(16,185,129,.12);color:#10B981;border:1px solid rgba(16,185,129,.2);
}
.dphep-rx-row{display:flex;align-items:center;gap:10px;padding:9px 10px;border-radius:10px;background:rgba(220,38,38,.05);border:1px solid rgba(220,38,38,.08);margin-bottom:7px}
.dphep-rx-dot{width:8px;height:8px;border-radius:50%;flex-shrink:0}
.dphep-rx-name{font-size:13px;font-weight:600;color:#F1F5FF}
.dphep-rx-dose{font-size:11px;color:#6B7A99}
.dphep-avatar{width:32px;height:32px;border-radius:8px;background:linear-gradient(135deg,#DC2626,#F59E0B);display:flex;align-items:center;justify-content:center;font-size:14px;flex-shrink:0}

/* MARQUEE */
.dphep-marquee-wrap{
  height:52px;border-top:1px solid #1F2B42;border-bottom:1px solid #1F2B42;
  background:#0D1120;overflow:hidden;display:flex;align-items:center;
}
.dphep-marquee-track{display:flex;white-space:nowrap;animation:dphepMarquee 22s linear infinite}
.dphep-marquee-item{
  display:inline-flex;align-items:center;gap:8px;padding:0 28px;
  font-size:13px;font-weight:600;color:#6B7A99;
  border-right:1px solid #1F2B42;text-transform:uppercase;letter-spacing:.5px;
}
.dphep-marquee-icon{
  width:20px;height:20px;border-radius:4px;
  background:rgba(220,38,38,.12);color:#F87171;
  display:flex;align-items:center;justify-content:center;font-size:11px;flex-shrink:0;font-style:normal;
}

/* SECTIONS */
.dphep-section{padding:96px 48px}
.dphep-features{background:#0D1120}
.dphep-how{background:#080B14}
.dphep-section-hd{text-align:center;max-width:640px;margin:0 auto 56px}
.dphep-eyebrow{
  display:inline-flex;align-items:center;gap:10px;
  font-size:12px;font-weight:700;color:#DC2626;
  text-transform:uppercase;letter-spacing:1.2px;margin-bottom:16px;
}
.dphep-eyebrow::before,.dphep-eyebrow::after{content:'';display:block;width:24px;height:1.5px;background:#DC2626;opacity:.5}
.dphep-h2{
  font-family:'Space Grotesk',sans-serif;font-weight:700;
  font-size:clamp(30px,4.5vw,50px);line-height:1.12;
  color:#F1F5FF;margin-bottom:16px;
}
.dphep-h2 span{
  background:linear-gradient(90deg,#DC2626,#F59E0B);
  -webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text;
}
.dphep-section-sub{font-size:16px;color:#6B7A99;line-height:1.75}

/* BENTO */
.dphep-bento{display:grid;grid-template-columns:repeat(3,1fr);gap:12px}
.dphep-bento-card{
  background:#111827;border:1px solid #1F2B42;border-radius:18px;
  padding:28px;position:relative;overflow:hidden;transition:all .25s;cursor:default;
}
.dphep-bento-card::before{
  content:'';position:absolute;top:0;left:24px;right:24px;height:2px;
  border-radius:0 0 2px 2px;background:#DC2626;opacity:0;transition:opacity .3s;
}
.dphep-bento-card:hover{border-color:rgba(220,38,38,.35);transform:translateY(-3px)}
.dphep-bento-card:hover::before{opacity:1}
.dphep-bento-icon{width:44px;height:44px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:20px;margin-bottom:16px}
.dphep-bento-badge{
  display:inline-block;font-size:10px;font-weight:700;text-transform:uppercase;letter-spacing:.6px;
  padding:2px 10px;border-radius:4px;margin-bottom:10px;
  background:rgba(220,38,38,.1);color:#F87171;border:1px solid rgba(220,38,38,.15);
}
.dphep-bento-title{font-family:'Space Grotesk',sans-serif;font-weight:600;font-size:16px;color:#F1F5FF;margin-bottom:8px}
.dphep-bento-desc{font-size:13.5px;color:#6B7A99;line-height:1.65}
.dphep-bento-tag{font-size:10px;color:#F87171;text-transform:uppercase;letter-spacing:.7px;margin-top:14px;font-weight:700}

/* TIMELINE */
.dphep-timeline{
  display:grid;grid-template-columns:repeat(5,1fr);gap:0;
  margin-bottom:32px;position:relative;
}
.dphep-timeline::before{
  content:'';position:absolute;top:27px;left:10%;right:10%;height:1px;
  background:#1F2B42;z-index:0;
}
.dphep-tl-item{
  display:flex;flex-direction:column;align-items:center;text-align:center;
  position:relative;z-index:1;padding:0 10px;cursor:pointer;
}
.dphep-tl-node{
  width:56px;height:56px;border-radius:50%;
  background:#111827;border:1.5px solid #243050;
  display:flex;align-items:center;justify-content:center;
  font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:15px;
  color:#6B7A99;margin-bottom:14px;transition:all .3s;
}
.dphep-tl-item.active .dphep-tl-node{background:#DC2626;color:#fff;border-color:#DC2626;box-shadow:0 0 24px rgba(220,38,38,.4)}
.dphep-tl-body h4{font-family:'Space Grotesk',sans-serif;font-weight:600;font-size:13px;color:#F1F5FF;margin-bottom:4px;transition:color .2s}
.dphep-tl-item.active .dphep-tl-body h4{color:#F87171}
.dphep-tl-body p{font-size:11.5px;color:#6B7A99;line-height:1.5;display:none}

/* PANEL */
.dphep-panel-wrap{
  background:#111827;border:1px solid #1F2B42;border-radius:20px;
  padding:32px;display:flex;gap:32px;align-items:center;min-height:200px;
}
.dphep-panel-info{flex:1}
.dphep-panel-mockup{
  flex:0 0 260px;background:#0D1120;border:1px solid #243050;
  border-radius:14px;padding:18px;
}
.dphep-panel-title{font-family:'Space Grotesk',sans-serif;font-weight:700;font-size:14px;color:#F1F5FF;margin-bottom:12px}
.dphep-field-row{display:flex;gap:8px;align-items:center;margin-bottom:9px}
.dphep-pill{
  padding:3px 9px;border-radius:6px;font-size:11px;font-weight:600;white-space:nowrap;
  background:rgba(220,38,38,.1);color:#F87171;border:1px solid rgba(220,38,38,.2);
}
.dphep-pill.amber{background:rgba(245,158,11,.1);color:#FBBF24;border-color:rgba(245,158,11,.2)}
.dphep-pill.emerald{background:rgba(16,185,129,.1);color:#10B981;border-color:rgba(16,185,129,.2)}
.dphep-input-mock{height:28px;border-radius:6px;border:1px solid #1F2B42;background:#141C2E;flex:1}
.dphep-bar{height:6px;border-radius:3px;background:linear-gradient(90deg,#DC2626,#F59E0B)}
.dphep-btn-sm{
  padding:9px 18px;border-radius:8px;font-size:13px;font-weight:600;
  background:linear-gradient(135deg,#DC2626,#EF4444);color:#fff;
  text-decoration:none;cursor:pointer;display:inline-block;
}

/* FOOTER */
.dphep-footer{padding:52px 48px 28px;background:#080B14;border-top:1px solid #1F2B42}
.dphep-footer-brand{margin-bottom:32px}
.dphep-footer-bottom{
  border-top:1px solid #1F2B42;padding-top:20px;
  display:flex;justify-content:space-between;
  font-size:12px;color:#4B5675;
}

/* ANIMATIONS */
@keyframes dphepFadeUp{from{opacity:0;transform:translateY(28px)}to{opacity:1;transform:none}}
@keyframes dphepFloat{0%,100%{transform:translateY(0)}50%{transform:translateY(-12px)}}
@keyframes dphepMarquee{from{transform:translateX(0)}to{transform:translateX(-50%)}}
@keyframes dphepShimmer{0%{background-position:200% center}100%{background-position:-200% center}}
@keyframes dphepBlink{0%,100%{opacity:1}50%{opacity:0}}
@keyframes dphepPulseRed{0%,100%{box-shadow:0 8px 32px rgba(220,38,38,.35)}50%{box-shadow:0 8px 48px rgba(220,38,38,.55),0 0 0 8px rgba(220,38,38,.06)}}

/* RESPONSIVE */
@media(max-width:1024px){
  .dphep-hero{grid-template-columns:1fr}.dphep-hero-right{display:none}
  .dphep-bento{grid-template-columns:repeat(2,1fr)}
  .dphep-timeline{grid-template-columns:1fr;gap:10px}.dphep-timeline::before{display:none}
  .dphep-tl-body p{display:block}
  .dphep-panel-wrap{flex-direction:column}.dphep-panel-mockup{flex:none;width:100%}
}
@media(max-width:768px){
  .dphep-nav{padding:0 20px}.dphep-nav-links{display:none}
  .dphep-section{padding:64px 20px}
  .dphep-hero{padding:64px 20px}
  .dphep-bento{grid-template-columns:1fr}
  .dphep-footer{padding:40px 20px 20px}
}
@media(max-width:480px){
  .dphep-h1{font-size:clamp(32px,8vw,44px)}
  .dphep-login-hero{padding:14px 32px;font-size:15px}
  .dphep-footer-bottom{flex-direction:column;gap:8px}
}
`;
