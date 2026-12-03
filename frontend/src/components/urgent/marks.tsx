// src/components/urgent/marks.tsx
// Two drawn marks from the design: the red warning triangle and the white shield with a plus.

export function WarningTriangle() {
  return (
    <svg viewBox="0 0 90 82" aria-hidden="true">
      <path d="M45 4 L86 76 Q88 80 83 80 L7 80 Q2 80 4 76 Z" fill="#E8001C" stroke="#E8001C" strokeWidth="6" strokeLinejoin="round" />
      <path d="M45 16 L76 72 L14 72 Z" fill="none" stroke="#FFFFFF" strokeOpacity="0.85" strokeWidth="3" strokeLinejoin="round" />
      <rect x="40.5" y="32" width="9" height="24" rx="4.5" fill="#FFFFFF" />
      <circle cx="45" cy="64" r="5" fill="#FFFFFF" />
    </svg>
  );
}

export function ShieldPlusSolid() {
  return (
    <svg viewBox="0 0 44 48" aria-hidden="true">
      <path d="M22 2 L40 8 V22 C40 34 32 42 22 46 C12 42 4 34 4 22 V8 Z" fill="#FCFCFC" />
      <path d="M22 15 V33 M13 24 H31" stroke="#001058" strokeWidth="5" strokeLinecap="round" />
    </svg>
  );
}
