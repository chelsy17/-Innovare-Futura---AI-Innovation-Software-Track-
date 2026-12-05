import type { ReactNode } from 'react';
import styles from './Panel.module.css';

export function Panel({ children, heavy, inset, className = '' }: { children: ReactNode; heavy?: boolean; inset?: boolean; className?: string; }) {
  return <div className={`${styles.panel} ${heavy ? styles.heavy : ''} ${inset ? styles.inset : ''} ${className}`}>{children}</div>;
}

export function ErrorPanel({ message, action }: { message: string; action?: ReactNode }) {
  return <div className={styles.error} role="alert"><p>{message}</p>{action}</div>;
}
