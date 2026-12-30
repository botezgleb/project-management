// N из двух этапов и стрелки между ними — той же кривой, что на доске
export const LogoMark = ({ size = 26 }: { size?: number }) => (
  <svg className="logo-mark" width={size} height={size} viewBox="0 0 32 32" aria-hidden>
    <path d="M7.5 8C19 8 13 24 24.5 24" fill="none" stroke="var(--brand)" strokeWidth="5" />
    <rect x="3" y="4" width="8" height="24" rx="3" fill="currentColor" />
    <rect x="21" y="4" width="8" height="24" rx="3" fill="currentColor" />
  </svg>
);

export const Logo = () => (
  <span className="logo">
    <LogoMark />
    <span className="logo-word">Nonsense</span>
  </span>
);
