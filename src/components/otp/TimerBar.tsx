/**
 * src/components/otp/TimerBar.tsx
 * Full-width animated countdown progress bar.
 * Color shifts: cyan → amber → red based on remaining time.
 */

import { useEffect, useRef, useState } from 'react';

interface TimerBarProps {
  totalSeconds: number;       // Total duration (e.g. 600 for 10 min)
  startedAt: number;          // Unix ms when timer started
  onExpire?: () => void;
}

function formatTime(s: number): string {
  const m = Math.floor(s / 60);
  const sec = s % 60;
  return `${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`;
}

function barColor(remaining: number, total: number): string {
  const ratio = remaining / total;
  if (ratio > 0.5) return '#EF4444';  // red — plenty of time
  if (ratio > 0.16) return '#DC2626'; // deeper red — half time
  return '#991B1B';                   // crimson — under 1 min
}

function textColor(remaining: number): string {
  if (remaining > 180) return '#EF4444';
  if (remaining > 60) return '#DC2626';
  return '#991B1B';
}

export function TimerBar({ totalSeconds, startedAt, onExpire }: TimerBarProps) {
  const [remaining, setRemaining] = useState(totalSeconds);
  const frameRef = useRef<number>(0);
  const expiredRef = useRef(false);

  useEffect(() => {
    expiredRef.current = false;

    const tick = () => {
      const elapsed = Math.floor((Date.now() - startedAt) / 1000);
      const left = Math.max(0, totalSeconds - elapsed);
      setRemaining(left);

      if (left === 0 && !expiredRef.current) {
        expiredRef.current = true;
        onExpire?.();
        return;
      }
      frameRef.current = window.setTimeout(tick, 500);
    };

    frameRef.current = window.setTimeout(tick, 500);
    return () => clearTimeout(frameRef.current);
  }, [totalSeconds, startedAt, onExpire]);

  const pct = Math.max(0, (remaining / totalSeconds) * 100);
  const color = barColor(remaining, totalSeconds);

  return (
    <div style={{ marginBottom: 20 }}>
      {/* Bar track */}
      <div style={{
        width: '100%',
        height: 4,
        borderRadius: 2,
        background: '#1A2B45',
        overflow: 'hidden',
        marginBottom: 8,
      }}>
        <div style={{
          height: '100%',
          width: `${pct}%`,
          background: color,
          borderRadius: 2,
          transition: 'width 0.5s linear, background 0.5s ease',
        }} />
      </div>

      {/* Countdown text */}
      <div style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        fontSize: 12,
      }}>
        <span style={{ color: '#64748B', fontFamily: 'Outfit, sans-serif' }}>
          OTP expires in{' '}
          <span style={{ color: textColor(remaining), fontWeight: 600, fontVariantNumeric: 'tabular-nums' }}>
            {formatTime(remaining)}
          </span>
        </span>
        {remaining === 0 && (
          <span style={{ color: '#EF4444', fontFamily: 'Outfit, sans-serif', fontSize: 11, fontWeight: 600 }}>
            EXPIRED
          </span>
        )}
      </div>
    </div>
  );
}
