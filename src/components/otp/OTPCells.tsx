/**
 * src/components/otp/OTPCells.tsx
 * 6-cell OTP input — auto-advance, backspace, paste, numeric-only.
 */

import { useRef, useEffect, KeyboardEvent, ClipboardEvent } from 'react';

export type OTPCellState = 'idle' | 'wrong' | 'correct';

interface OTPCellsProps {
  value: string[]; // array of 6 single chars ('' = empty)
  onChange: (next: string[]) => void;
  cellState: OTPCellState;
  disabled?: boolean;
}

const C = {
  red: '#EF4444',
  crimson: '#991B1B',
  green: '#22C55E',
  surface: '#0C1527',
  border: '#1A2B45',
  text: '#E8F0FE',
};

export function OTPCells({ value, onChange, cellState, disabled }: OTPCellsProps) {
  const refs = useRef<(HTMLInputElement | null)[]>([]);

  // Focus first empty cell when cellState resets to idle
  useEffect(() => {
    if (cellState === 'idle') {
      const firstEmpty = value.findIndex(v => v === '');
      if (firstEmpty !== -1) {
        refs.current[firstEmpty]?.focus();
      } else {
        // When all cells are filled, remove focus to prevent 
        // highlighting the first digit and dismiss mobile keyboard.
        if (document.activeElement instanceof HTMLInputElement) {
          document.activeElement.blur();
        }
      }
    }
  }, [cellState, value]);

  // When wrong, briefly shake then let parent clear the value
  const borderColor = cellState === 'wrong' ? C.red
    : cellState === 'correct' ? C.green
    : C.border;

  const bgColor = cellState === 'wrong' ? 'rgba(239,68,68,0.08)'
    : cellState === 'correct' ? 'rgba(34,197,94,0.07)'
    : C.surface;

  function handleChange(idx: number, rawVal: string) {
    const digit = rawVal.replace(/\D/g, '').slice(-1);
    const next = [...value];
    next[idx] = digit;
    onChange(next);
    if (digit && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  }

  function handleKeyDown(idx: number, e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Backspace') {
      e.preventDefault();
      if (value[idx]) {
        const next = [...value]; next[idx] = ''; onChange(next);
      } else if (idx > 0) {
        const next = [...value]; next[idx - 1] = ''; onChange(next);
        refs.current[idx - 1]?.focus();
      }
    } else if (e.key === 'ArrowLeft' && idx > 0) {
      refs.current[idx - 1]?.focus();
    } else if (e.key === 'ArrowRight' && idx < 5) {
      refs.current[idx + 1]?.focus();
    }
  }

  function handlePaste(e: ClipboardEvent<HTMLInputElement>) {
    e.preventDefault();
    const digits = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6);
    const next = Array(6).fill('');
    digits.split('').forEach((d, i) => { next[i] = d; });
    onChange(next);
    const focusIdx = Math.min(digits.length, 5);
    refs.current[focusIdx]?.focus();
  }

  return (
    <div style={{
      display: 'flex',
      gap: 10,
      justifyContent: 'center',
      animation: cellState === 'wrong' ? 'otpShake 0.4s ease' : undefined,
    }}>
      <style>{`
        @keyframes otpShake {
          0%,100% { transform: translateX(0); }
          20%     { transform: translateX(-6px); }
          40%     { transform: translateX(6px); }
          60%     { transform: translateX(-4px); }
          80%     { transform: translateX(4px); }
        }
        @keyframes otpCorrect {
          0%   { transform: scale(1); }
          50%  { transform: scale(1.08); }
          100% { transform: scale(1); }
        }
      `}</style>
      {value.map((digit, idx) => (
        <input
          key={idx}
          ref={el => { refs.current[idx] = el; }}
          type="text"
          inputMode="numeric"
          maxLength={1}
          value={digit}
          disabled={disabled}
          onChange={e => handleChange(idx, e.target.value)}
          onKeyDown={e => handleKeyDown(idx, e)}
          onPaste={handlePaste}
          onFocus={e => e.target.select()}
          style={{
            width: 52,
            height: 60,
            borderRadius: 11,
            background: bgColor,
            border: `2px solid ${digit || cellState !== 'idle' ? (cellState !== 'idle' ? borderColor : C.red) : C.border}`,
            color: C.text,
            fontSize: 26,
            fontWeight: 800,
            fontFamily: 'Syne, sans-serif',
            textAlign: 'center',
            outline: 'none',
            cursor: disabled ? 'not-allowed' : 'text',
            opacity: disabled ? 0.5 : 1,
            transition: 'border-color 0.2s, background 0.2s, box-shadow 0.2s',
            animation: cellState === 'correct' ? 'otpCorrect 0.4s ease' : undefined,
            caretColor: 'transparent',
          }}
          onFocusCapture={e => {
            if (cellState === 'idle') {
              (e.target as HTMLInputElement).style.borderColor = C.red;
              (e.target as HTMLInputElement).style.boxShadow = `0 0 0 3px rgba(239,68,68,0.12)`;
            }
          }}
          onBlur={e => {
            (e.target as HTMLInputElement).style.boxShadow = 'none';
            if (!digit && cellState === 'idle') {
              (e.target as HTMLInputElement).style.borderColor = C.border;
            }
          }}
        />
      ))}
    </div>
  );
}
