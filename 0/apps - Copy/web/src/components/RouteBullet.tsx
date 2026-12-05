import type { CSSProperties } from 'react';
import type { CampusMini } from '../lib/types';
import { campusLine, onAccent } from '../lib/design';
import styles from './RouteBullet.module.css';

export function RouteBullet({ campus, code, size = 'md', showName = false }: { campus?: CampusMini | null; code?: string; size?: 'sm' | 'md' | 'lg'; showName?: boolean; }) {
  const label = code ?? campus?.code ?? 'ALL';
  const bg = campusLine(campus);
  const fg = onAccent(bg);
  return (
    <span className={styles.wrap} title={campus?.name ?? 'All CUNY'}>
      <span className={`${styles.pill} ${styles[size]}`} style={{ background: bg, color: fg } as CSSProperties}>
        {label}
      </span>
      {showName && <span className={styles.name}>{campus?.shortName ?? 'All CUNY'}</span>}
    </span>
  );
}
