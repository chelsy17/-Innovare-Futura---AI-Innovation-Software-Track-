import type { AccentHex } from '../lib/types';
import { onAccent } from '../lib/design';
import styles from './Avatar.module.css';

function initials(name: string) {
  const p = name.trim().split(/\s+/).filter(Boolean);
  return p.length === 0 ? '?' : p.length === 1 ? p[0].slice(0, 2).toUpperCase() : (p[0][0] + p[p.length - 1][0]).toUpperCase();
}

export function Avatar({ src, name, accent = '#1C3FAA', size = 'md' }: { src?: string | null; name: string; accent?: AccentHex; size?: 'sm' | 'md' | 'lg' | 'xl'; }) {
  if (src) return <img src={src} alt={name} className={`${styles.avatar} ${styles[size]}`} />;
  return (
    <span className={`sign ${styles.avatar} ${styles.fallback} ${styles[size]}`} style={{ background: accent, color: onAccent(accent) }} aria-label={name}>
      {initials(name)}
    </span>
  );
}
