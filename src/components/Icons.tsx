import type { CritterKind, BossKind, UpgradeId } from '../game/types';

export function EchComTitleLockup({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 470 156"
      role="img"
      aria-label="Ếch Cốm"
      className={className}
    >
      <defs>
        <linearGradient id="titleStraw" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#FEFCE8" />
          <stop offset="52%" stopColor="#FDE68A" />
          <stop offset="100%" stopColor="#F59E0B" />
        </linearGradient>
        <linearGradient id="nonLaGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#FEF3C7" />
          <stop offset="58%" stopColor="#FBBF24" />
          <stop offset="100%" stopColor="#B45309" />
        </linearGradient>
      </defs>

      <g transform="translate(56 26) rotate(-17)">
        <ellipse cx="0" cy="21" rx="44" ry="8.5" fill="#78350F" opacity="0.55" />
        <path
          d="M 0 -22 L 45 19 Q 0 28 -45 19 Z"
          fill="url(#nonLaGrad)"
          stroke="#062013"
          strokeWidth="5"
          strokeLinejoin="round"
        />
        <path
          d="M -29 6 Q 0 13 29 6"
          fill="none"
          stroke="#92400E"
          strokeWidth="2"
          opacity="0.65"
        />
        <path
          d="M -16 -6 Q 0 0 16 -6"
          fill="none"
          stroke="#92400E"
          strokeWidth="1.8"
          opacity="0.6"
        />
        <circle cx="0" cy="-21" r="4.5" fill="#DC2626" stroke="#062013" strokeWidth="2.5" />
      </g>

      <text
        x="10"
        y="128"
        fontFamily='"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif'
        fontWeight="800"
        fontSize="88"
        letterSpacing="-2"
        fill="#051B10"
        stroke="#051B10"
        strokeWidth="18"
        strokeLinejoin="round"
        transform="translate(0 8)"
      >
        ẾCH CỐM
      </text>

      <text
        x="10"
        y="128"
        fontFamily='"Bricolage Grotesque", ui-sans-serif, system-ui, sans-serif'
        fontWeight="800"
        fontSize="88"
        letterSpacing="-2"
        fill="url(#titleStraw)"
        stroke="#062013"
        strokeWidth="16"
        strokeLinejoin="round"
        paintOrder="stroke fill"
      >
        ẾCH CỐM
      </text>

      <path
        d="M 18 145 Q 112 138 206 146"
        fill="none"
        stroke="#4ADE80"
        strokeWidth="6"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function LotusHeartIcon({
  filled,
  className = 'w-6 h-6',
}: {
  filled: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 28 28" aria-hidden="true" className={className}>
      <path
        d="M14 24.4C13.4 24 4 17.8 4 10.6C4 6.9 6.9 4.2 10.3 4.2C12.2 4.2 13.4 5.2 14 6.4C14.6 5.2 15.8 4.2 17.7 4.2C21.1 4.2 24 6.9 24 10.6C24 17.8 14.6 24 14 24.4Z"
        fill={filled ? '#FB7185' : '#0E3A25'}
        stroke="#062013"
        strokeWidth="2.4"
        strokeLinejoin="round"
      />
      {filled && (
        <ellipse
          cx="9.8"
          cy="9.6"
          rx="2.3"
          ry="1.5"
          transform="rotate(-28 9.8 9.6)"
          fill="#FFE4E6"
        />
      )}
    </svg>
  );
}

export function DashHopIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <path
        d="M4 17C6.8 9.5 13 6.5 19.5 9.2"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M15.8 5.6L20 9.4L14.8 11.4"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function BookIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <path
        d="M4.5 5.5C4.5 4.67 5.17 4 6 4H11.5C11.78 4 12 4.22 12 4.5V19C10.5 17.9 8.4 17.6 6 18C5.17 18.14 4.5 17.5 4.5 16.65V5.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
      <path
        d="M19.5 5.5C19.5 4.67 18.83 4 18 4H12.5C12.22 4 12 4.22 12 4.5V19C13.5 17.9 15.6 17.6 18 18C18.83 18.14 19.5 17.5 19.5 16.65V5.5Z"
        stroke="currentColor"
        strokeWidth="2.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SoundIcon({
  muted,
  className = 'w-5 h-5',
}: {
  muted: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <path d="M11 5.5L6.5 9.2H3.5V14.8H6.5L11 18.5V5.5Z" fill="currentColor" />
      {muted ? (
        <path
          d="M15.5 9.2L20.5 14.8M20.5 9.2L15.5 14.8"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
        />
      ) : (
        <>
          <path
            d="M15 8.8C16.4 10.2 16.4 13.8 15 15.2"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path
            d="M18 6C20.9 8.9 20.9 15.1 18 18"
            stroke="currentColor"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </>
      )}
    </svg>
  );
}

export function PauseIcon({ className = 'w-5 h-5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className}>
      <rect x="6" y="5" width="4.5" height="14" rx="1.4" fill="currentColor" />
      <rect x="13.5" y="5" width="4.5" height="14" rx="1.4" fill="currentColor" />
    </svg>
  );
}

export function UpgradeIcon({
  id,
  className = 'w-9 h-9',
}: {
  id: UpgradeId;
  className?: string;
}) {
  switch (id) {
    case 'LONG_TONGUE':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <path
            d="M6 25C13 24 19 19 26 11"
            fill="none"
            stroke="#881337"
            strokeWidth="9"
            strokeLinecap="round"
          />
          <path
            d="M6 25C13 24 19 19 26 11"
            fill="none"
            stroke="#FB7185"
            strokeWidth="5"
            strokeLinecap="round"
          />
          <circle cx="27" cy="10" r="5" fill="#FB7185" stroke="#881337" strokeWidth="2.4" />
        </svg>
      );
    case 'WIDE_TIP':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <circle cx="18" cy="18" r="11.5" fill="#FDE68A" stroke="#92400E" strokeWidth="2.4" />
          <circle cx="18" cy="18" r="6" fill="#F59E0B" />
          <circle cx="15" cy="14.5" r="2" fill="#FEFCE8" />
        </svg>
      );
    case 'SPRING_DASH':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className} fill="none">
          <path
            d="M6 26C10 14 19 9 29 13"
            stroke="#0F766E"
            strokeWidth="3.6"
            strokeLinecap="round"
          />
          <path
            d="M23 8L30 13.4L22 17"
            stroke="#0F766E"
            strokeWidth="3.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <circle cx="8" cy="27" r="3" fill="#10B981" />
        </svg>
      );
    case 'SWIFT_SWIM':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className} fill="none">
          <path
            d="M5 14C9.5 10.5 14 10.5 18.5 14C23 17.5 27.5 17.5 31 14"
            stroke="#0284C7"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
          <path
            d="M5 23C9.5 19.5 14 19.5 18.5 23C23 26.5 27.5 26.5 31 23"
            stroke="#0EA5E9"
            strokeWidth="3.2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'FEVER_BOOST':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <path
            d="M18 4.5L21.8 13.4L31.4 14.4L24.1 20.8L26.2 30.2L18 25.3L9.8 30.2L11.9 20.8L4.6 14.4L14.2 13.4Z"
            fill="#FACC15"
            stroke="#854D0E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'LOTUS_DEW':
      return <LotusHeartIcon filled className={className} />;
    case 'TWIN_TONGUE':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className} fill="none">
          <path d="M8 29C12 22 12 15 9 9" stroke="#881337" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M8 29C12 22 12 15 9 9" stroke="#FB7185" strokeWidth="3.2" strokeLinecap="round" />
          <path d="M8 29C17 24 23 18 27 11" stroke="#881337" strokeWidth="6.5" strokeLinecap="round" />
          <path d="M8 29C17 24 23 18 27 11" stroke="#FB7185" strokeWidth="3.2" strokeLinecap="round" />
          <circle cx="9" cy="8.5" r="3.6" fill="#FB7185" stroke="#881337" strokeWidth="2" />
          <circle cx="27.5" cy="10.5" r="3.6" fill="#FB7185" stroke="#881337" strokeWidth="2" />
        </svg>
      );
    case 'LIGHTNING_TIP':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <path
            d="M20 4L9 19H17L14.5 32L27 16H19L20 4Z"
            fill="#38BDF8"
            stroke="#0C4A6E"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
        </svg>
      );
    case 'LOTUS_SHIELD':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <path
            d="M18 4L29 8.5V17.5C29 24.4 24.2 29.8 18 32C11.8 29.8 7 24.4 7 17.5V8.5L18 4Z"
            fill="#34D399"
            stroke="#064E3B"
            strokeWidth="2.5"
            strokeLinejoin="round"
          />
          <path
            d="M18 9.5C15 13.5 14 18 18 24C22 18 21 13.5 18 9.5Z"
            fill="#ECFDF5"
          />
        </svg>
      );
    case 'SHOCKWAVE_HOP':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className} fill="none">
          <circle cx="18" cy="18" r="13" stroke="#10B981" strokeWidth="2.6" strokeDasharray="5 3" />
          <circle cx="18" cy="18" r="8" stroke="#047857" strokeWidth="2.8" />
          <circle cx="18" cy="18" r="3.5" fill="#34D399" />
        </svg>
      );
    case 'MAGNET_DEW':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className} fill="none">
          <path
            d="M10 10V20C10 24.4 13.6 28 18 28C22.4 28 26 24.4 26 20V10"
            stroke="#EC4899"
            strokeWidth="5.5"
            strokeLinecap="round"
          />
          <path d="M8.5 10H12M24 10H27.5" stroke="#831843" strokeWidth="3.2" strokeLinecap="round" />
        </svg>
      );
    case 'CRIT_CROWN':
      return (
        <svg viewBox="0 0 36 36" aria-hidden="true" className={className}>
          <path
            d="M6 26L8 12L14.5 18L18 9L21.5 18L28 12L30 26H6Z"
            fill="#FACC15"
            stroke="#713F12"
            strokeWidth="2.4"
            strokeLinejoin="round"
          />
          <circle cx="18" cy="21" r="2.3" fill="#DC2626" />
        </svg>
      );
  }
}

export function BestiaryIcon({
  kind,
  className = 'w-10 h-10',
}: {
  kind: CritterKind | BossKind;
  className?: string;
}) {
  switch (kind) {
    case 'fly':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <ellipse cx="14" cy="13" rx="6.5" ry="4" transform="rotate(-35 14 13)" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="14" cy="27" rx="6.5" ry="4" transform="rotate(35 14 27)" fill="#E2E8F0" stroke="#334155" strokeWidth="1.5" />
          <ellipse cx="20" cy="20" rx="8.5" ry="6.5" fill="#1E293B" stroke="#020617" strokeWidth="2" />
          <circle cx="26.5" cy="17.5" r="2.4" fill="#F87171" />
          <circle cx="26.5" cy="22.5" r="2.4" fill="#F87171" />
        </svg>
      );
    case 'firefly':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <circle cx="16" cy="20" r="12" fill="#FEF08A" opacity="0.55" />
          <ellipse cx="16" cy="20" rx="7.5" ry="6" fill="#FDE047" stroke="#78350F" strokeWidth="2" />
          <circle cx="25.5" cy="20" r="4.5" fill="#451A03" />
        </svg>
      );
    case 'ladybug':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <circle cx="19" cy="20" r="9.5" fill="#EF4444" stroke="#450A0A" strokeWidth="2" />
          <line x1="10" y1="20" x2="25" y2="20" stroke="#0F172A" strokeWidth="1.6" />
          <circle cx="15" cy="16" r="2" fill="#0F172A" />
          <circle cx="15" cy="24" r="2" fill="#0F172A" />
          <circle cx="21" cy="15.5" r="1.6" fill="#0F172A" />
          <circle cx="27.5" cy="20" r="4.5" fill="#0F172A" />
        </svg>
      );
    case 'dragonfly':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <ellipse cx="21" cy="11" rx="3.5" ry="8.5" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.4" />
          <ellipse cx="21" cy="29" rx="3.5" ry="8.5" fill="#E0F2FE" stroke="#0369A1" strokeWidth="1.4" />
          <ellipse cx="14" cy="20" rx="9" ry="2.8" fill="#F43F5E" stroke="#4C0519" strokeWidth="1.6" />
          <ellipse cx="24" cy="20" rx="5.5" ry="4" fill="#FB7185" stroke="#4C0519" strokeWidth="1.6" />
          <circle cx="29" cy="17.5" r="2.4" fill="#FEF08A" stroke="#4C0519" strokeWidth="1.2" />
          <circle cx="29" cy="22.5" r="2.4" fill="#FEF08A" stroke="#4C0519" strokeWidth="1.2" />
        </svg>
      );
    case 'butterfly':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <ellipse cx="21" cy="12" rx="7" ry="7.5" fill="#E879F9" stroke="#701A75" strokeWidth="1.8" />
          <ellipse cx="21" cy="28" rx="7" ry="7.5" fill="#E879F9" stroke="#701A75" strokeWidth="1.8" />
          <ellipse cx="14" cy="15" rx="4.5" ry="5" fill="#F9A8D4" stroke="#701A75" strokeWidth="1.5" />
          <ellipse cx="14" cy="25" rx="4.5" ry="5" fill="#F9A8D4" stroke="#701A75" strokeWidth="1.5" />
          <ellipse cx="20" cy="20" rx="8" ry="2.4" fill="#4A044E" />
        </svg>
      );
    case 'wasp':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <polygon points="8,17 2,20 8,23" fill="#111827" />
          <ellipse cx="19" cy="20" rx="11" ry="8" fill="#FACC15" stroke="#111827" strokeWidth="2.2" />
          <rect x="13" y="13" width="3.5" height="14" fill="#111827" />
          <rect x="19.5" y="13" width="3.5" height="14" fill="#111827" />
          <circle cx="26.5" cy="17" r="2.4" fill="#FFFFFF" />
          <circle cx="26.5" cy="23" r="2.4" fill="#FFFFFF" />
        </svg>
      );
    case 'mosquito':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <line x1="25" y1="20" x2="36" y2="20" stroke="#3B0764" strokeWidth="2.5" strokeLinecap="round" />
          <ellipse cx="15" cy="20" rx="9" ry="4.5" fill="#9333EA" stroke="#3B0764" strokeWidth="2" />
          <circle cx="24" cy="20" r="4.5" fill="#581C87" stroke="#3B0764" strokeWidth="1.8" />
          <circle cx="26" cy="18.5" r="1.6" fill="#F0ABFC" />
        </svg>
      );
    case 'crab':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <circle cx="20" cy="21" r="10.5" fill="#EF4444" stroke="#450A0A" strokeWidth="2.2" />
          <circle cx="11" cy="11" r="4.5" fill="#EF4444" stroke="#450A0A" strokeWidth="1.8" />
          <circle cx="29" cy="11" r="4.5" fill="#EF4444" stroke="#450A0A" strokeWidth="1.8" />
          <circle cx="16.5" cy="16" r="2.3" fill="#FFFFFF" />
          <circle cx="23.5" cy="16" r="2.3" fill="#FFFFFF" />
        </svg>
      );
    case 'beetle':
      return (
        <svg viewBox="0 0 40 40" aria-hidden="true" className={className}>
          <polygon points="27,16 36,14 32,20 36,26 27,24" fill="#F59E0B" stroke="#451A03" strokeWidth="1.8" />
          <ellipse cx="17" cy="20" rx="11.5" ry="9" fill="#065F46" stroke="#022C22" strokeWidth="2.4" />
          <line x1="7" y1="20" x2="24" y2="20" stroke="#34D399" strokeWidth="1.8" />
        </svg>
      );
    case 'dew':
      return <LotusHeartIcon filled className={className} />;
    case 'king_crab':
      return (
        <svg viewBox="0 0 44 44" aria-hidden="true" className={className}>
          <circle cx="22" cy="23" r="13.5" fill="#DC2626" stroke="#450A0A" strokeWidth="2.5" />
          <circle cx="10" cy="11" r="6" fill="#DC2626" stroke="#450A0A" strokeWidth="2" />
          <circle cx="34" cy="11" r="6" fill="#DC2626" stroke="#450A0A" strokeWidth="2" />
          <path d="M15 24L17 17L22 20L27 17L29 24H15Z" fill="#FACC15" stroke="#713F12" strokeWidth="1.5" />
        </svg>
      );
    case 'queen_wasp':
      return (
        <svg viewBox="0 0 44 44" aria-hidden="true" className={className}>
          <ellipse cx="22" cy="23" rx="14" ry="10.5" fill="#FACC15" stroke="#111827" strokeWidth="2.5" />
          <rect x="14" y="14" width="4" height="18" fill="#111827" />
          <rect x="22" y="14" width="4" height="18" fill="#111827" />
          <path d="M15 12L17 6L22 9L27 6L29 12H15Z" fill="#F59E0B" stroke="#78350F" strokeWidth="1.6" />
        </svg>
      );
  }
}
