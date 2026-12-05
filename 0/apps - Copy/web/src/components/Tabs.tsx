import styles from './Tabs.module.css';

export interface TabOption<T extends string> { value: T; label: string; count?: number; }

export function Tabs<T extends string>({ items, value, onChange, ariaLabel }: { items: TabOption<T>[]; value: T; onChange: (v: T) => void; ariaLabel: string; }) {
  return (
    <div className={styles.list} role="tablist" aria-label={ariaLabel}>
      {items.map((item) => {
        const active = item.value === value;
        return (
          <button
            key={item.value}
            type="button"
            role="tab"
            aria-selected={active}
            className={`${styles.tab} ${active ? styles.active : ''}`}
            onClick={() => onChange(item.value)}
          >
            <span>{item.label}</span>
            {item.count !== undefined && <span className={`mono ${styles.count}`}>{item.count}</span>}
          </button>
        );
      })}
    </div>
  );
}
