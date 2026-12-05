import styles from './Skeleton.module.css';
export function Skeleton({ width = '100%', height = '1.25rem' }: { width?: string; height?: string }) {
  return <div className={styles.block} style={{ width, height }} aria-hidden="true" />;
}
