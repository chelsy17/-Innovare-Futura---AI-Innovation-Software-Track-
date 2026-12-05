import { useId } from 'react';
import type { BadgeArt as BadgeArtData, UserBadge } from '../lib/types';
import { onAccent } from '../lib/design';
import styles from './BadgeArt.module.css';

/** Built-in milestone badges + the First Orbit badge earned by every user on sign-in. */
export const BUILTIN_BADGES: Record<
  'welcome-orbit' | 'first-post' | 'campus-hopper' | 'regular-rider' | 'club-officer',
  BadgeArtData
> = {
  'welcome-orbit': { shape: 'pin', color: '#3B6BFF' as BadgeArtData['color'], glyph: 'PC', label: 'FIRST ORBIT' },
  'first-post': { shape: 'stamp', color: '#F5C518', glyph: '01', label: 'FIRST SIGNAL' },
  'campus-hopper': { shape: 'ticket', color: '#138A4A', glyph: '3X', label: 'CAMPUS HOPPER' },
  'regular-rider': { shape: 'patch', color: '#1C3FAA', glyph: '5+', label: 'REGULAR RIDER' },
  'club-officer': { shape: 'pin', color: '#9B3FB5', glyph: 'CO', label: 'CLUB OFFICER' },
};

/** Guaranteed sign-in badge displayed on every verified student profile. */
export function makeWelcomeOrbitBadge(memberSince: string): UserBadge {
  return {
    badge: {
      id: 'welcome-orbit',
      slug: 'welcome-orbit',
      name: 'First Orbit',
      description: 'Verified CUNY student who launched into Planet CUNY.',
      type: 'ACHIEVEMENT',
      art: { shape: 'pin', color: '#1C3FAA', glyph: 'PC', label: 'FIRST ORBIT' },
      eventId: null,
    },
    earnedAt: memberSince,
    pinned: true,
    pinOrder: 0,
    sourceEvent: null,
  };
}

export interface BadgeArtProps {
  art: BadgeArtData;
  size?: 40 | 48 | 64 | 72 | 96 | 120;
  title?: string;
}

export function BadgeArt({ art, size = 72, title }: BadgeArtProps) {
  const uid = useId();
  const fg = onAccent(art.color);
  const glyph = (art.glyph || 'PC').slice(0, 3).toUpperCase();
  const label = (art.label || '').slice(0, 24).toUpperCase();

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      className={styles.svg}
      role="img"
      aria-label={title ?? `${label || glyph} badge`}
    >
      {title && <title>{title}</title>}
      <defs>
        <radialGradient id={`${uid}-glow`} cx="30%" cy="25%" r="75%">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.28" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.18" />
        </radialGradient>
      </defs>

      {/* STAMP: Orbital Planet Seal */}
      {art.shape === 'stamp' && (
        <g>
          <defs>
            <path id={`${uid}-arc`} d="M 60,14 A 46,46 0 1,1 59.9,14" />
          </defs>
          <circle cx="60" cy="60" r="54" fill="rgba(17,21,34,0.85)" stroke={art.color} strokeWidth="2.5" strokeDasharray="5 3" />
          <circle cx="60" cy="60" r="37" fill={art.color} />
          <circle cx="60" cy="60" r="37" fill={`url(#${uid}-glow)`} />
          <ellipse cx="60" cy="60" rx="50" ry="14" fill="none" stroke={art.color} strokeWidth="1.5" opacity="0.55" transform="rotate(-18 60 60)" />
          <text x="60" y="60" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.glyph} fontSize={glyph.length > 2 ? 25 : 31}>
            {glyph}
          </text>
          {label && (
            <text fill={art.color} className={styles.label} fontSize="8">
              <textPath href={`#${uid}-arc`} startOffset="50%" textAnchor="middle">
                {label}
              </textPath>
            </text>
          )}
        </g>
      )}

      {/* PIN: Galactic Enamel Shield Pin */}
      {art.shape === 'pin' && (
        <g>
          <path
            d="M 60 10 L 102 24 L 102 62 C 102 87 80 103 60 112 C 40 103 18 87 18 62 L 18 24 Z"
            fill={art.color}
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <path
            d="M 60 10 L 102 24 L 102 62 C 102 87 80 103 60 112 C 40 103 18 87 18 62 L 18 24 Z"
            fill={`url(#${uid}-glow)`}
          />
          <circle cx="60" cy="23" r="3" fill={fg} opacity="0.85" />
          <text x="60" y="56" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.glyph} fontSize={glyph.length > 2 ? 25 : 31}>
            {glyph}
          </text>
          {label && (
            <g>
              <rect x="14" y="83" width="92" height="19" rx="4" fill="#090b12" stroke={art.color} strokeWidth="1.5" />
              <text x="60" y="92.5" textAnchor="middle" dominantBaseline="central" fill="#f8fafc" className={styles.label} fontSize="7.5">
                {label.slice(0, 14)}
              </text>
            </g>
          )}
        </g>
      )}

      {/* TICKET: Orbital Boarding Pass */}
      {art.shape === 'ticket' && (
        <g>
          <path
            d="M 10 24 H 110 V 48 A 12 12 0 0 0 110 72 V 96 H 10 V 72 A 12 12 0 0 0 10 48 Z"
            fill={art.color}
            stroke="rgba(255,255,255,0.8)"
            strokeWidth="2.5"
          />
          <path
            d="M 10 24 H 110 V 48 A 12 12 0 0 0 110 72 V 96 H 10 V 72 A 12 12 0 0 0 10 48 Z"
            fill={`url(#${uid}-glow)`}
          />
          <line x1="78" y1="26" x2="78" y2="94" stroke={fg} strokeWidth="2" strokeDasharray="3 4" opacity="0.75" />
          <text x="44" y="60" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.glyph} fontSize={glyph.length > 2 ? 24 : 30}>
            {glyph}
          </text>
          {label && (
            <text x="95" y="60" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.label} fontSize="7.5" transform="rotate(-90 95 60)">
              {label.slice(0, 11)}
            </text>
          )}
        </g>
      )}

      {/* PATCH: Hexagonal Mission Patch */}
      {art.shape === 'patch' && (
        <g>
          <polygon
            points="60,8 106,34 106,86 60,112 14,86 14,34"
            fill={art.color}
            stroke="rgba(255,255,255,0.85)"
            strokeWidth="3"
            strokeLinejoin="round"
          />
          <polygon
            points="60,8 106,34 106,86 60,112 14,86 14,34"
            fill={`url(#${uid}-glow)`}
          />
          <polygon
            points="60,16 99,38 99,82 60,104 21,82 21,38"
            fill="none"
            stroke={fg}
            strokeWidth="1.8"
            strokeDasharray="4 3"
            opacity="0.85"
          />
          <text x="60" y="54" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.glyph} fontSize={glyph.length > 2 ? 24 : 30}>
            {glyph}
          </text>
          {label && (
            <text x="60" y="82" textAnchor="middle" dominantBaseline="central" fill={fg} className={styles.label} fontSize="7.5">
              {label.slice(0, 13)}
            </text>
          )}
        </g>
      )}
    </svg>
  );
}
