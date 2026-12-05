import styles from './SplitFlap.module.css';

/**
 * Split-flap text: each character sits on its own flap; changed characters flip in, staggered.
 * Motion is disabled automatically under prefers-reduced-motion (tokens set --flap-dur to 0).
 * Screen readers get the plain value.
 */
export function SplitFlap({ value }: { value: string }) {
  return (
    <span className={styles.flaps}>
      <span className="visually-hidden">{value}</span>
      {value.split('').map((ch, i) => (
        <span
          // A new key per character value remounts the cell, which replays the flip.
          key={`${i}-${ch}`}
          className={ch === ' ' ? styles.gap : styles.cell}
          style={{ ['--i' as string]: i }}
          aria-hidden="true"
        >
          {ch}
        </span>
      ))}
    </span>
  );
}
