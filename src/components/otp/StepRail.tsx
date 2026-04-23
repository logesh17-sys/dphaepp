/**
 * src/components/otp/StepRail.tsx
 * Horizontal step rail — 4 nodes with PENDING / ACTIVE / DONE states.
 */

import React from 'react';

export type StepState = 'pending' | 'active' | 'done';

interface Step {
  label: string;
  state: StepState;
}

interface StepRailProps {
  steps: Step[];
}

const C = {
  cyan: '#06C8E0',
  teal: '#14C9B0',
  border: '#1A2B45',
  muted: '#637796',
  text: '#E8F0FE',
};

function CheckIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={C.teal} strokeWidth="2.5"
      strokeLinecap="round" strokeLinejoin="round">
      <polyline points="20 6 9 17 4 12" />
    </svg>
  );
}

function StepNode({ number, state }: { number: number; state: StepState }) {
  const styles: React.CSSProperties = {
    width: 32,
    height: 32,
    borderRadius: '50%',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center',
    fontSize: 13,
    fontWeight: 700,
    fontFamily: 'Outfit, sans-serif',
    flexShrink: 0,
    transition: 'all 0.3s ease',
    ...(state === 'pending' && {
      border: `2px solid ${C.border}`,
      color: C.muted,
      background: 'transparent',
    }),
    ...(state === 'active' && {
      border: `2px solid ${C.cyan}`,
      background: `rgba(6,200,224,0.12)`,
      color: C.cyan,
      boxShadow: `0 0 0 4px rgba(6,200,224,0.10)`,
    }),
    ...(state === 'done' && {
      border: `2px solid ${C.teal}`,
      background: `rgba(20,201,176,0.12)`,
      color: C.teal,
    }),
  };

  return (
    <div style={styles}>
      {state === 'done' ? <CheckIcon /> : number}
    </div>
  );
}

export function StepRail({ steps }: StepRailProps) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', width: '100%', marginBottom: 28 }}>
      {steps.map((step, i) => (
        <React.Fragment key={step.label}>
          {/* Node + Label */}
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6 }}>
            <StepNode number={i + 1} state={step.state} />
            <span style={{
              fontSize: 10,
              fontWeight: 600,
              fontFamily: 'Outfit, sans-serif',
              letterSpacing: '0.3px',
              whiteSpace: 'nowrap',
              transition: 'color 0.3s ease',
              color: step.state === 'pending' ? C.muted
                : step.state === 'active' ? C.cyan
                : C.teal,
            }}>
              {step.label}
            </span>
          </div>

          {/* Connector (between nodes, not after last) */}
          {i < steps.length - 1 && (
            <div style={{
              flex: 1,
              height: 2,
              marginBottom: 20,
              marginLeft: 6,
              marginRight: 6,
              borderRadius: 1,
              background: step.state === 'done' ? C.teal : C.border,
              transition: 'background 0.4s ease',
            }} />
          )}
        </React.Fragment>
      ))}
    </div>
  );
}
