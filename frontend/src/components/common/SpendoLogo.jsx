import { useId } from 'react';

/** Spendo brand mark: an "S" with currency ticks on a gradient tile. Pure SVG, no icon library. */
export default function SpendoLogo({ size = 40, className = '' }) {
  const id = useId().replace(/:/g, '');
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 64 64"
      className={className}
      role="img"
      aria-label="Spendo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <defs>
        <linearGradient id={`sp-g-${id}`} x1="6" y1="0" x2="58" y2="64" gradientUnits="userSpaceOnUse">
          <stop offset="0" stopColor="#0A84FF" />
          <stop offset="1" stopColor="#5E5CE6" />
        </linearGradient>
      </defs>
      <rect width="64" height="64" rx="16" fill={`url(#sp-g-${id})`} />
      <ellipse cx="32" cy="8" rx="30" ry="14" fill="#fff" opacity="0.12" />
      <path
        d="M42 22 C42 15 22 15 22 24 C22 33 42 31 42 41 C42 50 22 50 22 43"
        fill="none"
        stroke="#fff"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <path d="M32 9 V16 M32 48 V55" stroke="#fff" strokeWidth="4" strokeLinecap="round" opacity="0.9" />
    </svg>
  );
}