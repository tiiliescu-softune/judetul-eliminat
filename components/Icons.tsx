// Small inline icon set (stroke icons, currentColor).
type P = { size?: number; className?: string };
const base = (size = 24) => ({
  width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor",
  strokeWidth: 2, strokeLinecap: "round" as const, strokeLinejoin: "round" as const, "aria-hidden": true,
});

export const RO_OUTLINE =
  "M40.8,69.2L33.4,66.9L27.5,67.1L29.4,63.5L25.6,61.4L23.2,57.6L26.4,56.5L25.9,55.5L22.9,53.9L19.8,57.4L18.3,55L12,52.8L11.7,51.5L13.7,51.1L11.6,49.1L13.3,46.9L5.4,42.2L5.9,37.7L4.6,38L0,32.4L2.5,31.4L4,32.3L5.4,30.1L9.7,29.7L18.9,10.9L21.8,7.4L25.6,7.1L30.7,2L34.2,4.3L41.9,5.4L45.7,4.4L48.9,8L50.5,8L52.6,5.5L62.4,4L64.4,0.9L69.2,0L73,3.9L77.4,14.1L82.9,19.4L84.6,27.6L82.8,33.2L83.5,41.7L85.4,44.5L89.4,46L90.1,44.4L91.8,45.2L95,42.8L98.3,43.3L100,47L98.9,51.8L93.4,53.2L88.6,59.7L88,68.6L81.8,67L81,64.5L79,65.4L78.1,63.9L75.5,64.5L71.7,62.4L62.3,64.9L56,70.1L44.9,68.2Z";

export function Logo({ size = 96 }: P) {
  return (
    <svg width={size} height={size} viewBox="0 0 100 100" aria-hidden>
      <circle cx="50" cy="50" r="44" fill="#fff" stroke="var(--red)" strokeWidth="8" />
      <g transform="translate(17 26) scale(0.66)">
        <path d={RO_OUTLINE} fill="var(--ink)" />
      </g>
      <line x1="20" y1="20" x2="80" y2="80" stroke="var(--red)" strokeWidth="8" strokeLinecap="round" />
    </svg>
  );
}

export const Trophy = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0V4Z" fill="currentColor" />
    <path d="M17 6h3v1a4 4 0 0 1-3 3.9M7 6H4v1a4 4 0 0 0 3 3.9" />
  </svg>
);
export const BallotBox = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <rect x="3" y="10" width="18" height="11" rx="2" />
    <path d="M7 10V4h10v6M9.5 7l1.5 1.5L14.5 5M9 15.5l2 2 4-4" />
  </svg>
);
export const Chat = ({ size, className }: P) => (
  <svg {...base(size)} className={className}>
    <path d="M21 12a8.5 8.5 0 0 1-12.6 7.4L3 21l1.6-5A8.5 8.5 0 1 1 21 12Z" />
    <path d="M8 12h.01M12 12h.01M16 12h.01" strokeWidth="3" />
  </svg>
);
export const Bars = ({ size, className }: P) => (
  <svg width={size ?? 24} height={size ?? 24} viewBox="0 0 24 24" className={className} aria-hidden>
    <rect x="3" y="12" width="4.5" height="9" rx="1" fill="currentColor" />
    <rect x="9.75" y="7" width="4.5" height="14" rx="1" fill="currentColor" />
    <rect x="16.5" y="3" width="4.5" height="18" rx="1" fill="currentColor" />
  </svg>
);
export const Bulb = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={1.6} className={className}>
    <path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.5 1 1.2 1 2.1h5c0-.9.4-1.6 1-2.1A6 6 0 0 0 12 3Z" />
    <path d="M12 0v1M3 9H2M22 9h-1M5 3.5l.8.8M19 3.5l-.8.8" />
  </svg>
);
export const Close = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={2.5} className={className}><path d="M6 6l12 12M18 6L6 18" /></svg>
);
export const Info = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={1.6} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 11v5M12 8h.01" /></svg>
);
export const ArrowLeft = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M19 12H5M11 6l-6 6 6 6" /></svg>
);
export const ArrowRight = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><path d="M5 12h14M13 6l6 6-6 6" /></svg>
);
export const Clock = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></svg>
);
export const User = ({ size, className }: P) => (
  <svg width={size ?? 24} height={size ?? 24} viewBox="0 0 24 24" className={className} aria-hidden>
    <circle cx="12" cy="8" r="4" fill="currentColor" /><path d="M4 21a8 8 0 0 1 16 0Z" fill="currentColor" />
  </svg>
);
export const XCircle = ({ size, className }: P) => (
  <svg {...base(size)} className={className}><circle cx="12" cy="12" r="9" /><path d="M9 9l6 6M15 9l-6 6" /></svg>
);
export const Laugh = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={2.2} className={className}>
    <path d="M5 13h14a7 7 0 0 1-14 0Z" />
    <path d="M6 5l3 2-3 2M18 5l-3 2 3 2" />
  </svg>
);
export const LaughCircle = ({ size, className }: P) => (
  <svg {...base(size)} strokeWidth={1.8} className={className}>
    <circle cx="12" cy="12" r="9.5" />
    <path d="M7 12.5h10a5 5 0 0 1-10 0Z" />
    <path d="M7.5 7.5l2 1.5-2 1.5M16.5 7.5l-2 1.5 2 1.5" />
  </svg>
);
export const Incognito = ({ size = 44 }: P) => (
  <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden>
    <path d="M14 14c1-4 3-6 5-6 2 0 3 1 5 1s3-1 5-1c2 0 4 2 5 6l1 5H13Z" fill="#1d1d1d" />
    <ellipse cx="24" cy="20" rx="17" ry="3" fill="#1d1d1d" />
    <path d="M8 28c0-2 2-3 5-3h22c3 0 5 1 5 3v2c0 4-3 6-7 6-3 0-5-2-6-4h-6c-1 2-3 4-6 4-4 0-7-2-7-6Z" fill="#1d1d1d" />
    <circle cx="16" cy="30" r="3" fill="#e9e2d8" /><circle cx="32" cy="30" r="3" fill="#e9e2d8" />
  </svg>
);
