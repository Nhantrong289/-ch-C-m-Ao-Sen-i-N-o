import type { UpgradeId } from '../game/types';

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

      {/* Playful miniature Nón Lá resting above the E */}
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

      {/* Extruded deep pond-ink shadow */}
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

      {/* Bold ink outline + warm sunlit cream-amber letter fill */}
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

      {/* Subtle lily-leaf green accent dash beneath */}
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

export function SoundIcon({
  muted,
  className = 'w-5 h-5',
}: {
  muted: boolean;
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={className} fill="none">
      <path
        d="M11 5.5L6.5 9.2H3.5V14.8H6.5L11 18.5V5.5Z"
        fill="currentColor"
      />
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
  }
}
