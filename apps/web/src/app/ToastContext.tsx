import { createContext, useCallback, useContext, useMemo, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import type { UserBadge } from '../lib/types';
import { accentStyle } from '../lib/design';
import { BadgeArt } from '../components/BadgeArt';
import { IconClose } from '../components/Icons';
import styles from './ToastContext.module.css';

export interface ToastItem {
  id: number;
  kind: 'info' | 'badge' | 'error';
  title?: string;
  message: string;
  link?: string;
  accent?: string;
  badge?: UserBadge;
}

interface ToastContextValue {
  pushToast: (toast: Omit<ToastItem, 'id'>) => void;
  pushBadgeToast: (userBadge: UserBadge) => void;
  dismissToast: (id: number) => void;
}

const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const nextId = useRef(1);

  const dismissToast = useCallback((id: number) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = nextId.current++;
    setToasts((prev) => [...prev.slice(-3), { ...toast, id }]);
    window.setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 5500);
  }, []);

  const pushBadgeToast = useCallback(
    (userBadge: UserBadge) => {
      pushToast({
        kind: 'badge',
        title: `Badge Unlocked: ${userBadge.badge.name}`,
        message: userBadge.badge.description,
        link: `/badges/${userBadge.badge.slug}`,
        accent: userBadge.badge.art.color,
        badge: userBadge,
      });
    },
    [pushToast],
  );

  const value = useMemo(
    () => ({ pushToast, pushBadgeToast, dismissToast }),
    [pushToast, pushBadgeToast, dismissToast],
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      <div className={styles.viewport} role="region" aria-label="Notifications" aria-live="polite">
        {toasts.map((t) => (
          <div
            key={t.id}
            className={`${styles.toast} ${t.kind === 'error' ? styles.error : ''} ${t.kind === 'badge' ? styles.badge : ''}`}
            style={t.accent ? (accentStyle(t.accent) as CSSProperties) : undefined}
          >
            {t.badge && <BadgeArt art={t.badge.badge.art} size={48} />}
            <div className={styles.content}>
              {t.title && <div className={`sign ${styles.title}`}>{t.title}</div>}
              {t.link ? (
                <Link to={t.link} className={styles.link} onClick={() => dismissToast(t.id)}>
                  {t.message}
                </Link>
              ) : (
                <p className={styles.message}>{t.message}</p>
              )}
            </div>
            <button type="button" className={styles.close} onClick={() => dismissToast(t.id)} aria-label="Dismiss">
              <IconClose size={14} />
            </button>
          </div>
        ))}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
