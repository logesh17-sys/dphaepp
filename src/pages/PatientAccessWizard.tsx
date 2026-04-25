/**
 * src/pages/PatientAccessWizard.tsx
 * Doctor → Patient OTP-Gated Access Wizard
 * 4 steps: Email → Send OTP → Verify OTP → Patient Data
 */

import { useState, useEffect, useCallback, useRef, CSSProperties } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { StepRail, StepState } from '@/components/otp/StepRail';
import { OTPCells, OTPCellState } from '@/components/otp/OTPCells';
import { TimerBar } from '@/components/otp/TimerBar';
import { PatientHealthSummary } from '@/components/PatientHealthSummary';
import PrescriptionCard from '@/components/PrescriptionCard';
import { UserAvatar } from '@/components/UserAvatar';
import {
  checkPatientPhone,
  generateOTP,
  verifyOTP,
  fetchPatientProfile,
  revokeOTPAccess,
  extractJti,
  type OTPPatientProfile,
  type OTPPatientPrescription,
  type GenerateOTPResult,
} from '@/lib/otpApi';

// ── Design tokens ──────────────────────────────────────────────────
const C = {
  bg:      '#07101F',
  surface: '#0C1527',
  card:    '#111E33',
  card2:   '#162240',
  border:  '#1A2B45',
  red:     '#EF4444',
  crimson: '#E11D48',
  green:   '#22C55E',
  amber:   '#F59E0B',
  text:    '#E8F0FE',
  muted:   '#637796',
};

// ── Shared styles ───────────────────────────────────────────────────
const card: CSSProperties = {
  background: C.card,
  border: `1px solid ${C.border}`,
  borderRadius: 16,
  padding: '28px 28px',
};

const inputStyle: CSSProperties = {
  width: '100%',
  padding: '11px 14px',
  border: `1.5px solid ${C.border}`,
  background: C.surface,
  borderRadius: 10,
  color: C.text,
  fontSize: 14,
  fontFamily: 'Outfit, sans-serif',
  outline: 'none',
  transition: 'border-color 0.2s, box-shadow 0.2s',
  boxSizing: 'border-box',
};

const primaryBtn: CSSProperties = {
  background: `linear-gradient(135deg, ${C.red}, ${C.crimson})`,
  color: '#fff',
  border: 'none',
  borderRadius: 10,
  padding: '13px 28px',
  fontSize: 15,
  fontWeight: 600,
  fontFamily: 'Outfit, sans-serif',
  cursor: 'pointer',
  display: 'inline-flex',
  alignItems: 'center',
  gap: 8,
  transition: 'opacity 0.2s, transform 0.1s',
};

const ghostBtn: CSSProperties = {
  background: 'transparent',
  color: C.muted,
  border: `1.5px solid ${C.border}`,
  borderRadius: 10,
  padding: '12px 20px',
  fontSize: 14,
  fontWeight: 500,
  fontFamily: 'Outfit, sans-serif',
  cursor: 'pointer',
  transition: 'border-color 0.2s, color 0.2s',
};

const headingStyle: CSSProperties = {
  fontSize: 18,
  fontWeight: 800,
  fontFamily: 'Syne, sans-serif',
  color: C.text,
  margin: '0 0 6px 0',
};

const subStyle: CSSProperties = {
  fontSize: 13,
  color: C.muted,
  fontFamily: 'Outfit, sans-serif',
  margin: '0 0 20px 0',
};

// ── Spinner ─────────────────────────────────────────────────────────
function Spinner() {
  return (
    <>
      <style>{`@keyframes spin{from{transform:rotate(0)}to{transform:rotate(360deg)}}`}</style>
      <div style={{
        width: 16, height: 16,
        border: `2px solid rgba(255,255,255,0.3)`,
        borderTopColor: '#fff',
        borderRadius: '50%',
        animation: 'spin 0.7s linear infinite',
        flexShrink: 0,
      }} />
    </>
  );
}

// ── Checkmark circle ────────────────────────────────────────────────
function CheckCircle({ color = C.green, size = 48 }: { color?: string; size?: number }) {
  return (
    <div style={{
      width: size, height: size,
      borderRadius: '50%',
      background: `rgba(34,197,94,0.12)`,
      border: `2px solid ${color}`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      flexShrink: 0,
    }}>
      <svg width={size * 0.42} height={size * 0.42} viewBox="0 0 24 24"
        fill="none" stroke={color} strokeWidth="2.5"
        strokeLinecap="round" strokeLinejoin="round">
        <polyline points="20 6 9 17 4 12" />
      </svg>
    </div>
  );
}

// ── Avatar initials ─────────────────────────────────────────────────
function Avatar({ name, size = 56 }: { name: string; size?: number }) {
  const initials = name.split(' ').slice(0, 2).map(w => w[0]).join('').toUpperCase();
  return (
    <div style={{
      width: size, height: size,
      borderRadius: '50%',
      background: `linear-gradient(135deg, ${C.red}, ${C.crimson})`,
      display: 'flex', alignItems: 'center', justifyContent: 'center',
      fontFamily: 'Syne, sans-serif', fontWeight: 800,
      fontSize: size * 0.33,
      color: '#07101F',
      flexShrink: 0,
      boxShadow: `0 0 0 0 rgba(239,68,68,0.35)`,
      animation: 'pulseRing 1.5s ease-out infinite',
    }}>
      {initials}
    </div>
  );
}

// ── Step components ─────────────────────────────────────────────────

// STEP 1
function Step1Phone({
  doctorId,
  onSuccess,
}: {
  doctorId: string;
  onSuccess: (phone: string, name: string) => void;
}) {
  const [countryCode, setCountryCode] = useState('+91');
  const [phoneDigits, setPhoneDigits] = useState('');
  const [feedback, setFeedback] = useState<{ msg: string; color: string } | null>(null);
  const [loading, setLoading] = useState(false);
  const [shake, setShake] = useState(false);

  const e164Regex = /^\+[1-9]\d{7,14}$/;
  const fullPhone = `${countryCode}${phoneDigits}`;
  const isValidFormat = phoneDigits.length >= 8 && phoneDigits.length <= 12 && e164Regex.test(fullPhone);

  function handleChange(val: string) {
    const digits = val.replace(/\D/g, ''); // strip non-digits automatically
    setPhoneDigits(digits);
    setFeedback(null);
    if (!digits) return;
    
    if (digits.length < 8) {
      setFeedback({ msg: 'Number too short', color: C.amber });
    } else if (digits.length > 12) {
      setFeedback({ msg: 'Number too long', color: C.red });
    } else {
      setFeedback({ msg: 'Valid format', color: C.green });
    }
  }

  async function handleSubmit() {
    if (!isValidFormat || loading) return;
    setLoading(true);
    setFeedback(null);
    try {
      const res = await checkPatientPhone(fullPhone, doctorId);
      setFeedback({ msg: `Patient found — ${res.name}`, color: C.green });
      setTimeout(() => onSuccess(fullPhone, res.name), 700);
    } catch (err: any) {
      setFeedback({ msg: err.message ?? 'No patient account found with this number. Check and re-enter.', color: C.red });
      setShake(true);
      setTimeout(() => setShake(false), 500);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div style={card}>
      <style>{`
        @keyframes shake {
          0%,100% { transform: translateX(0); }
          20% { transform: translateX(-6px); }
          40% { transform: translateX(6px); }
          60% { transform: translateX(-4px); }
          80% { transform: translateX(4px); }
        }
      `}</style>
      <h2 style={headingStyle}>Enter patient phone number</h2>
      <p style={subStyle}>Type the patient's registered mobile number.</p>

      <div style={{
        animation: shake ? 'shake 0.4s ease' : undefined,
        marginBottom: 8,
        display: 'flex',
        gap: 8,
      }}>
        <select
          value={countryCode}
          onChange={e => setCountryCode(e.target.value)}
          style={{ ...inputStyle, width: '100px', flexShrink: 0, padding: '11px 8px' }}
          disabled={loading}
        >
          <option value="+91">+91 (IN)</option>
          <option value="+1">+1 (US)</option>
          <option value="+44">+44 (UK)</option>
          <option value="+61">+61 (AU)</option>
          <option value="+65">+65 (SG)</option>
          <option value="+971">+971 (AE)</option>
        </select>
        <input
          style={{
            ...inputStyle,
            borderColor: feedback?.color === C.red ? C.red : feedback?.color === C.green ? C.green : C.border,
            flex: 1,
          }}
          type="tel"
          placeholder="9876543210"
          value={phoneDigits}
          onChange={e => handleChange(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSubmit()}
          onFocus={e => { (e.target as HTMLInputElement).style.boxShadow = `0 0 0 3px rgba(239,68,68,0.12)`; }}
          onBlur={e => { (e.target as HTMLInputElement).style.boxShadow = ''; }}
          disabled={loading}
        />
      </div>

      <div style={{
        minHeight: 18, fontSize: 12,
        fontFamily: 'Outfit, sans-serif',
        color: feedback?.color ?? 'transparent',
        marginBottom: 8,
        transition: 'color 0.2s',
      }}>
        {feedback?.msg ?? '‎'}
      </div>

      <div style={{
        background: `rgba(59,130,246,0.07)`,
        border: `1px solid rgba(59,130,246,0.22)`,
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        marginBottom: 20,
      }}>
        <p style={{ margin: 0, fontSize: 13, color: '#3b82f6', fontFamily: 'Outfit, sans-serif', lineHeight: 1.5 }}>
          Numbers must be in E.164 format. Only registered patient numbers are accepted.
        </p>
      </div>

      <button
        style={{
          ...primaryBtn,
          opacity: (!isValidFormat || loading) ? 0.5 : 1,
          cursor: (!isValidFormat || loading) ? 'not-allowed' : 'pointer',
        }}
        onClick={handleSubmit}
        disabled={!isValidFormat || loading}
      >
        {loading ? <Spinner /> : null}
        {loading ? 'Checking…' : 'Validate phone number →'}
      </button>
    </div>
  );
}

// STEP 2
function Step2SendOTP({
  phone,
  patientName,
  doctorId,
  onSuccess,
  onBack,
}: {
  phone: string;
  patientName: string;
  doctorId: string;
  onSuccess: (result: GenerateOTPResult) => void;
  onBack: () => void;
}) {
  const [loading, setLoading] = useState(false);
  const [smtpLog, setSmtpLog] = useState<string[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSend() {
    setLoading(true);
    setError(null);
    setSmtpLog(null);
    try {
      const result = await generateOTP(phone, doctorId);

      // Show Twilio log panel progressively
      if (result.sent) {
        setSmtpLog([
          `service_sid: "VA***********"`,
          `to:          "${phone}"`,
          `channel:     "sms"`,
        ]);
        setTimeout(() => {
          setSmtpLog(prev =>
            prev ? [...prev, `status:      "pending" ✓ SMS queued`] : prev
          );
        }, 800);
      }

      setTimeout(() => onSuccess(result), result.sent ? 1800 : 3000);
    } catch (err: any) {
      setError(err.message ?? 'Failed to send OTP.');
      setLoading(false);
    }
  }

  return (
    <div style={card}>
      {/* Verified header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 20 }}>
        <CheckCircle color={C.green} size={40} />
        <div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 16, color: C.text }}>
            Phone number verified
          </div>
          <div style={{ fontSize: 13, color: C.red, fontFamily: 'Outfit, sans-serif', marginTop: 2 }}>
            {phone}
          </div>
        </div>
      </div>

      {/* Consent warning */}
      <div style={{
        background: `rgba(245,158,11,0.07)`,
        border: `1px solid rgba(245,158,11,0.22)`,
        borderRadius: 10,
        padding: '12px 14px',
        display: 'flex',
        gap: 10,
        alignItems: 'flex-start',
        marginBottom: 24,
      }}>
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none"
          stroke={C.amber} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"
          style={{ flexShrink: 0, marginTop: 1 }}>
          <path d="M10.29 3.86L1.82 18a2 2 0 001.71 3h16.94a2 2 0 001.71-3L13.71 3.86a2 2 0 00-3.42 0z" />
          <line x1="12" y1="9" x2="12" y2="13" />
          <line x1="12" y1="17" x2="12.01" y2="17" />
        </svg>
        <p style={{ margin: 0, fontSize: 13, color: C.amber, fontFamily: 'Outfit, sans-serif', lineHeight: 1.5 }}>
          <strong>Patient consent required</strong> — The OTP is sent to <strong>{patientName}</strong>'s phone.
          They must choose to share it with you.
        </p>
      </div>

      {/* Simulated Twilio log */}
      {smtpLog && (
        <div style={{
          background: C.surface,
          border: `1px solid ${C.border}`,
          borderRadius: 8,
          padding: '12px 14px',
          fontFamily: 'monospace',
          fontSize: 12,
          color: C.red,
          marginBottom: 20,
          whiteSpace: 'pre',
        }}>
          {smtpLog.join('\n')}
        </div>
      )}

      {error && (
        <div style={{
          color: C.red, fontSize: 13, fontFamily: 'Outfit, sans-serif',
          marginBottom: 16,
          padding: '10px 14px',
          background: 'rgba(244,63,94,0.08)',
          border: `1px solid rgba(244,63,94,0.2)`,
          borderRadius: 8,
        }}>
          {error}
        </div>
      )}

      <div style={{ display: 'flex', gap: 12 }}>
        <button
          style={{ ...primaryBtn, flex: 1, justifyContent: 'center', opacity: loading ? 0.6 : 1 }}
          onClick={handleSend}
          disabled={loading}
        >
          {loading ? <Spinner /> : (
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="22" y1="2" x2="11" y2="13" />
              <polygon points="22 2 15 22 11 13 2 9 22 2" />
            </svg>
          )}
          {loading ? 'Sending OTP…' : `Send OTP to ${patientName}`}
        </button>
        <button style={ghostBtn} onClick={onBack} disabled={loading}>← Back</button>
      </div>
    </div>
  );
}

// STEP 3
function Step3VerifyOTP({
  phone,
  doctorId,
  expiresAt,
  devOtp,
  onSuccess,
  onBack,
  onResend,
}: {
  phone: string;
  doctorId: string;
  expiresAt: number;
  devOtp?: string;
  onSuccess: (accessToken: string, expiresIn: number) => void;
  onBack: () => void;
  onResend: () => void;
}) {
  const [cells, setCells] = useState<string[]>(Array(6).fill(''));
  const [cellState, setCellState] = useState<OTPCellState>('idle');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [resendCountdown, setResendCountdown] = useState(30);
  const [expired, setExpired] = useState(false);

  const totalSeconds = Math.round((expiresAt - Date.now()) / 1000);

  // Resend countdown
  useEffect(() => {
    if (resendCountdown <= 0) return;
    const t = setTimeout(() => setResendCountdown(v => v - 1), 1000);
    return () => clearTimeout(t);
  }, [resendCountdown]);

  const otp = cells.join('');
  const isComplete = otp.length === 6;

  async function handleVerify() {
    if (!isComplete || loading || expired) return;
    setLoading(true);
    setError(null);
    try {
      const result = await verifyOTP(phone, otp, doctorId);
      setCellState('correct');
      setTimeout(() => onSuccess(result.accessToken, result.expiresIn), 500);
    } catch (err: any) {
      setCellState('wrong');
      setError(err.message ?? 'Incorrect OTP.');
      setTimeout(() => {
        setCellState('idle');
        setCells(Array(6).fill(''));
      }, 600);
    } finally {
      setLoading(false);
    }
  }

  function handleResend() {
    setResendCountdown(30);
    setCells(Array(6).fill(''));
    setCellState('idle');
    setError(null);
    setExpired(false);
    onResend();
  }

  return (
    <div style={card}>
      <h2 style={headingStyle}>Enter the OTP</h2>
      <p style={subStyle}>
        A 6-digit code was sent to <span style={{ color: C.red }}>{phone}</span>.
        Ask the patient to share it with you.
      </p>

      {devOtp && (
        <div style={{
          background: `rgba(245,158,11,0.08)`,
          border: `1px solid rgba(245,158,11,0.2)`,
          borderRadius: 8, padding: '8px 12px',
          fontSize: 12, fontFamily: 'monospace', color: C.amber,
          marginBottom: 16,
        }}>
          ⚠ Dev mode — OTP: <strong>{devOtp}</strong>
        </div>
      )}

      {/* Countdown timer */}
      <TimerBar
        totalSeconds={Math.max(totalSeconds, 600)}
        startedAt={Date.now() - (600 - Math.max(totalSeconds, 0)) * 1000}
        onExpire={() => setExpired(true)}
      />

      {expired && (
        <div style={{
          color: C.red, fontSize: 13, fontFamily: 'Outfit, sans-serif',
          marginBottom: 16, textAlign: 'center',
        }}>
          OTP has expired. Please request a new one.
        </div>
      )}

      {/* 6 cells */}
      <div style={{ marginBottom: 20 }}>
        <OTPCells
          value={cells}
          onChange={setCells}
          cellState={cellState}
          disabled={loading || expired}
        />
      </div>

      {/* Error */}
      {error && !expired && (
        <p style={{
          color: C.red, fontSize: 12, fontFamily: 'Outfit, sans-serif',
          textAlign: 'center', marginBottom: 16,
          animation: 'otpShake 0.4s ease',
        }}>
          {error}
        </p>
      )}

      {/* Resend row */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        marginBottom: 20,
      }}>
        <span style={{ fontSize: 12, color: C.muted, fontFamily: 'Outfit, sans-serif' }}>
          {resendCountdown > 0
            ? `Resend available in ${resendCountdown}s`
            : 'Didn\'t receive it?'}
        </span>
        <button
          style={{
            background: 'none', border: 'none',
            color: resendCountdown > 0 ? C.muted : C.red,
            fontFamily: 'Outfit, sans-serif',
            fontSize: 13, fontWeight: 600,
            cursor: resendCountdown > 0 ? 'not-allowed' : 'pointer',
            opacity: resendCountdown > 0 ? 0.5 : 1,
          }}
          onClick={handleResend}
          disabled={resendCountdown > 0}
        >
          Resend OTP
        </button>
      </div>

      <div style={{ display: 'flex', gap: 12 }}>
        <button
          style={{
            ...primaryBtn, flex: 1, justifyContent: 'center',
            opacity: (!isComplete || loading || expired) ? 0.4 : 1,
            cursor: (!isComplete || loading || expired) ? 'not-allowed' : 'pointer',
          }}
          onClick={handleVerify}
          disabled={!isComplete || loading || expired}
        >
          {loading ? <Spinner /> : null}
          {loading ? 'Verifying…' : 'Verify OTP →'}
        </button>
        <button style={ghostBtn} onClick={onBack}>← Back</button>
      </div>
    </div>
  );
}

// STEP 4
function Step4PatientData({
  accessToken,
  expiresIn,
  onRevoke,
}: {
  accessToken: string;
  expiresIn: number;
  onRevoke: () => void;
}) {
  const [patient, setPatient] = useState<OTPPatientProfile | null>(null);
  const [prescriptions, setPrescriptions] = useState<OTPPatientPrescription[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [sessionExpired, setSessionExpired] = useState(false);

  useEffect(() => {
    fetchPatientProfile(accessToken)
      .then(res => {
        setPatient(res.patient);
        setPrescriptions(res.prescriptions);
      })
      .catch(err => setError(err.message ?? 'Failed to load patient data.'))
      .finally(() => setLoading(false));
  }, [accessToken]);

  async function handleEndSession() {
    const jti = extractJti(accessToken);
    if (jti) await revokeOTPAccess(jti).catch(() => {});
    onRevoke();
  }

  if (loading) {
    return (
      <div style={{ ...card, textAlign: 'center', padding: '48px 28px' }}>
        <Spinner />
        <p style={{ color: C.muted, fontFamily: 'Outfit, sans-serif', fontSize: 14, marginTop: 16 }}>
          Loading patient records…
        </p>
      </div>
    );
  }

  if (error || !patient) {
    return (
      <div style={{ ...card, textAlign: 'center' }}>
        <p style={{ color: C.red, fontFamily: 'Outfit, sans-serif' }}>{error ?? 'Failed to load patient data.'}</p>
        <button style={{ ...ghostBtn, marginTop: 16 }} onClick={onRevoke}>Start Over</button>
      </div>
    );
  }

  const sessionStartedAt = Date.now();

  return (
    <div style={{
      animation: 'fadeSlideUp 0.5s ease',
    }}>
      <style>{`
        @keyframes fadeSlideUp {
          from { opacity: 0; transform: translateY(16px); }
          to   { opacity: 1; transform: translateY(0); }
        }
        @keyframes pulseRing {
          0%   { box-shadow: 0 0 0 0 rgba(239,68,68,0.35); }
          70%  { box-shadow: 0 0 0 10px rgba(239,68,68,0); }
          100% { box-shadow: 0 0 0 0 rgba(239,68,68,0); }
        }
        @keyframes pulseDot {
          0%,100% { opacity: 1; }
          50%      { opacity: 0.4; }
        }
      `}</style>

      {/* Success header */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginBottom: 20 }}>
        <div style={{
          width: 52, height: 52,
          borderRadius: '50%',
          background: `rgba(34,197,94,0.12)`,
          border: `2px solid ${C.green}`,
          display: 'flex', alignItems: 'center', justifyContent: 'center',
        }}>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none"
            stroke={C.green} strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            <polyline points="20 6 9 17 4 12" />
          </svg>
        </div>
        <div>
          <div style={{ fontFamily: 'Syne, sans-serif', fontWeight: 800, fontSize: 20, color: C.green }}>
            Access granted
          </div>
          <div style={{ fontSize: 13, color: C.muted, fontFamily: 'Outfit, sans-serif' }}>
            Patient verified — full medical history accessible
          </div>
        </div>
      </div>

      {/* Session Controls Header */}
      <div style={{
        display: 'flex', justifyContent: 'space-between', alignItems: 'center',
        background: `rgba(239,68,68,0.1)`, border: `1px solid rgba(239,68,68,0.2)`,
        borderRadius: 12, padding: '12px 16px', marginBottom: 24
      }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <div style={{
            background: `rgba(239,68,68,0.15)`,
            borderRadius: 20, padding: '4px 10px',
            fontSize: 11, fontWeight: 600, color: C.red,
          }}>
            Session Active
          </div>
          <TimerSessionCounter expiresIn={expiresIn} startedAt={sessionStartedAt}
            onExpire={() => setSessionExpired(true)} />
        </div>
        <button
          style={{
            background: `rgba(244,63,94,0.15)`, border: `1px solid rgba(244,63,94,0.3)`,
            color: C.red, borderRadius: 8, padding: '6px 14px',
            fontSize: 12, fontWeight: 600, cursor: 'pointer',
          }}
          onClick={handleEndSession}
        >
          End Session
        </button>
      </div>

      {sessionExpired && (
        <div style={{
          background: 'rgba(244,63,94,0.1)', border: `1px solid rgba(244,63,94,0.2)`,
          padding: '10px 22px', borderRadius: 8,
          color: C.red, fontSize: 13, textAlign: 'center', marginBottom: 24
        }}>
          Session expired. Patient data is no longer accessible.
        </div>
      )}

      {/* Patient Health Detail View */}
      <div className="space-y-6">
        <div className="clinical-card-static flex items-center gap-4">
          <UserAvatar name={patient.name} role="patient" size="lg" />
          <div>
            <h2 className="text-lg font-semibold text-foreground">{patient.name}</h2>
          </div>
        </div>

        <PatientHealthSummary
          patientId={patient.id}
          patientName={patient.name}
        />

        <div>
          <h3 className="text-sm font-semibold text-foreground mb-3">Prescription History</h3>
          <div className="space-y-3">
            {prescriptions.map((rx) => (
              <PrescriptionCard 
                key={rx.id} 
                prescription={{
                  ...rx,
                  patientName: patient.name,
                  doctorId: '',
                  patientId: patient.id,
                  patientAadhaar: patient.aadhaarNumber || '',
                } as any} 
                basePath="/doctor" 
              />
            ))}
            {prescriptions.length === 0 && (
              <p className="text-sm text-muted-foreground text-center py-8">No prescription history found.</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

// Session timer display (small, inside card header)
function TimerSessionCounter({
  expiresIn,
  startedAt,
  onExpire,
}: { expiresIn: number; startedAt: number; onExpire: () => void }) {
  const [remaining, setRemaining] = useState(expiresIn);

  useEffect(() => {
    const t = setInterval(() => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const left = Math.max(0, expiresIn - elapsed);
      setRemaining(left);
      if (left === 0) { clearInterval(t); onExpire(); }
    }, 1000);
    return () => clearInterval(t);
  }, [expiresIn, startedAt, onExpire]);

  const m = Math.floor(remaining / 60);
  const s = remaining % 60;
  const color = remaining > 180 ? C.teal : remaining > 60 ? C.amber : C.red;

  return (
    <span style={{
      fontSize: 11, fontFamily: 'Outfit, sans-serif',
      color, fontVariantNumeric: 'tabular-nums',
    }}>
      Expires in {String(m).padStart(2, '0')}:{String(s).padStart(2, '0')}
    </span>
  );
}

function formatAadhaar(raw: string): string {
  const digits = raw.replace(/\D/g, '');
  return digits.replace(/(\d{4})(?=\d)/g, '$1 ').trim();
}

// ── Main Wizard ─────────────────────────────────────────────────────

type WizardStep = 0 | 1 | 2 | 3;

export default function PatientAccessWizard() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();

  const [step, setStep] = useState<WizardStep>(0);
  const [phone, setPhone] = useState('');
  const [patientName, setPatientName] = useState('');
  const [otpResult, setOtpResult] = useState<GenerateOTPResult | null>(null);
  const [accessToken, setAccessToken] = useState('');
  const [sessionExpiresIn, setSessionExpiresIn] = useState(600);

  if (!currentUser || currentUser.role !== 'doctor') {
    navigate('/login');
    return null;
  }

  const steps: { label: string; state: StepState }[] = [
    { label: 'Phone', state: step === 0 ? 'active' : step > 0 ? 'done' : 'pending' },
    { label: 'Send OTP', state: step === 1 ? 'active' : step > 1 ? 'done' : 'pending' },
    { label: 'Verify OTP', state: step === 2 ? 'active' : step > 2 ? 'done' : 'pending' },
    { label: 'Patient Data', state: step === 3 ? 'active' : 'pending' },
  ];

  function reset() {
    setStep(0);
    setPhone('');
    setPatientName('');
    setOtpResult(null);
    setAccessToken('');
  }

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Syne:wght@800&family=Outfit:wght@400;500;600&display=swap');
      `}</style>
      <div style={{
        minHeight: '100vh',
        background: C.bg,
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        padding: '32px 16px 64px',
        fontFamily: 'Outfit, sans-serif',
      }}>
        {/* Back link */}
        <div style={{ width: '100%', maxWidth: 560, marginBottom: 20 }}>
          <button
            style={{
              background: 'none', border: 'none',
              color: C.muted, fontSize: 13,
              fontFamily: 'Outfit, sans-serif',
              cursor: 'pointer', display: 'flex', alignItems: 'center', gap: 6,
            }}
            onClick={() => navigate('/doctor')}
          >
            ← Back to Dashboard
          </button>
        </div>

        {/* Header */}
        <div style={{ width: '100%', maxWidth: 560, marginBottom: 28 }}>
          <h1 style={{
            fontFamily: 'Syne, sans-serif', fontWeight: 800,
            fontSize: 26, color: C.text, margin: '0 0 6px 0',
          }}>
            Patient Access
          </h1>
          <p style={{ color: C.muted, fontSize: 14, margin: 0 }}>
            OTP-verified access to a patient's medical history
          </p>
        </div>

        {/* Step rail */}
        <div style={{ width: '100%', maxWidth: 560 }}>
          <StepRail steps={steps} />
        </div>

        {/* Step panel */}
        <div style={{ width: '100%', maxWidth: 560 }}>
          {step === 0 && (
            <Step1Phone
              doctorId={currentUser.id}
              onSuccess={(ph, name) => {
                setPhone(ph);
                setPatientName(name);
                setStep(1);
              }}
            />
          )}

          {step === 1 && (
            <Step2SendOTP
              phone={phone}
              patientName={patientName}
              doctorId={currentUser.id}
              onSuccess={(result) => {
                setOtpResult(result);
                setStep(2);
              }}
              onBack={() => setStep(0)}
            />
          )}

          {step === 2 && otpResult && (
            <Step3VerifyOTP
              phone={phone}
              doctorId={currentUser.id}
              expiresAt={otpResult.expiresAt}
              devOtp={otpResult.devOtp}
              onSuccess={(token, expiresIn) => {
                setAccessToken(token);
                setSessionExpiresIn(expiresIn);
                setStep(3);
              }}
              onBack={() => setStep(1)}
              onResend={() => setStep(1)} // Jump back to send to trigger fresh OTP
            />
          )}

          {step === 3 && (
            <Step4PatientData
              accessToken={accessToken}
              expiresIn={sessionExpiresIn}
              onRevoke={reset}
            />
          )}
        </div>
      </div>
    </>
  );
}
