// Decorative shapes copied by eye from the mockup. aria-hidden on all.

export function HeaderRibbon() {
  return (
    <svg className="lp-header-ribbon" viewBox="0 0 1541 84" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lpRibbon" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5B21F5" />
          <stop offset="1" stopColor="#A855F7" />
        </linearGradient>
      </defs>
      <path d="M1100 0 L1175 0 C1225 40 1275 68 1345 84 L1265 84 C1205 64 1155 34 1100 0 Z" fill="url(#lpRibbon)" opacity="0.9" />
    </svg>
  );
}

export function HeroWave() {
  return (
    <svg className="lp-hero-wave" viewBox="0 0 560 60" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lpHeroWave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#7C3AED" stopOpacity="0.95" />
          <stop offset="1" stopColor="#22D3EE" stopOpacity="0.55" />
        </linearGradient>
      </defs>
      <path d="M0 22 C150 4 330 26 560 60 L0 60 Z" fill="url(#lpHeroWave)" />
    </svg>
  );
}

export function StepsWave() {
  return (
    <svg className="lp-steps-wave" viewBox="0 0 1541 95" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <linearGradient id="lpStepsWave" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#6D3CF6" />
          <stop offset="1" stopColor="#3B1FE0" />
        </linearGradient>
      </defs>
      <path d="M0 40 C350 0 700 30 1000 50 C1250 66 1400 30 1541 10 L1541 95 L0 95 Z" fill="url(#lpStepsWave)" />
      <path d="M0 70 C400 45 800 60 1100 75 C1300 85 1450 70 1541 60 L1541 95 L0 95 Z" fill="#000648" />
    </svg>
  );
}

export function Leaf() {
  return (
    <svg className="lp-leaf" viewBox="0 0 141 260" aria-hidden="true">
      <g fill="#D9C8FB" opacity="0.6">
        <path d="M70 250 C30 180 40 100 105 40 C125 120 115 190 70 250 Z" />
        <path d="M70 250 C40 210 10 170 5 110 C55 135 75 190 70 250 Z" />
        <path d="M74 250 C100 215 125 195 140 160 C105 160 85 200 74 250 Z" />
      </g>
    </svg>
  );
}
