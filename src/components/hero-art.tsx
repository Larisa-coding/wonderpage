export function HeroArt() {
  return (
    <svg viewBox="0 0 640 520" className="h-auto w-full max-w-xl" aria-hidden="true">
      <defs>
        <linearGradient id="sky" x1="0" x2="0" y1="0" y2="1">
          <stop offset="0" stopColor="#24395f" />
          <stop offset="1" stopColor="#10172b" />
        </linearGradient>
      </defs>
      <rect width="640" height="520" rx="36" fill="url(#sky)" />
      <circle cx="500" cy="86" r="42" fill="#e5c27a" />
      <circle cx="90" cy="70" r="2" fill="#f7f8fc" />
      <circle cx="150" cy="120" r="1.5" fill="#f7f8fc" />
      <circle cx="420" cy="50" r="1.5" fill="#f7f8fc" />
      <path d="M0 390 C120 340 180 360 280 340 C400 314 470 370 640 340 L640 520 L0 520 Z" fill="#172541" />
      <g stroke="#e5c27a" strokeWidth="3" fill="#24395f">
        <path d="M70 390 V250 h90 l-45-70-45 70 Z" />
        <path d="M190 390 V220 h150 l-75-90-75 90 Z" />
        <path d="M370 390 V270 h80 l-40-58-40 58 Z" />
      </g>
      <g className="window-glow" fill="#e5c27a">
        <rect x="96" y="300" width="18" height="24" />
        <rect x="124" y="300" width="18" height="24" />
        <rect x="230" y="270" width="22" height="28" />
        <rect x="270" y="270" width="22" height="28" />
        <rect x="310" y="270" width="16" height="22" />
        <rect x="398" y="314" width="16" height="22" />
      </g>
      <path d="M520 390 V250 l28-70 28 70 v140 Z" fill="#172541" stroke="#c9ddf7" />
      <rect x="210" y="360" width="36" height="30" rx="4" fill="#10172b" stroke="#e5c27a" />
      <g transform="translate(468 250)">
        <path d="M62 0l26 34h-12l20 28h-12l20 30H20l20-30H28l20-28H36z" fill="#2f6b4f" />
        <rect x="54" y="92" width="16" height="16" fill="#6b3a22" />
        <circle cx="62" cy="4" r="5" fill="#e5c27a" />
        <circle cx="42" cy="48" r="4" fill="#c4493a" />
        <circle cx="84" cy="64" r="4" fill="#e5c27a" />
        <circle cx="62" cy="80" r="4" fill="#f7f8fc" />
      </g>
    </svg>
  );
}
