import type { CSSProperties } from 'react';
import type { AccentHex, Theme, ThemePattern, ThemePreset } from '../lib/types';
import { ACCENTS, accentStyle } from '../lib/design';
import styles from './ThemePicker.module.css';

const PRESETS: { value: ThemePreset; label: string; desc: string }[] = [
  { value: 'subway', label: 'Orbital Slate', desc: 'Crisp deep space' },
  { value: 'night', label: 'Deep Nebula', desc: 'Midnight cosmic' },
  { value: 'riso', label: 'Solar Rose', desc: 'Plum & magenta' },
  { value: 'hudson', label: 'Aurora Mint', desc: 'Teal horizon' },
];

const PATTERNS: { value: ThemePattern; label: string }[] = [
  { value: 'none', label: 'Clean' },
  { value: 'stars', label: 'Starfield' },
  { value: 'grid', label: 'Orbital Grid' },
  { value: 'halftone', label: 'Nebula Dots' },
];

export function ThemePicker({ value, onChange, sampleName = 'Maya Torres' }: { value: Theme; onChange: (t: Theme) => void; sampleName?: string; }) {
  return (
    <div className={styles.wrap}>
      <div className={styles.controls}>
        <div>
          <span className="caps">Theme Preset</span>
          <div className={styles.grid}>
            {PRESETS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`${styles.opt} ${value.preset === p.value ? styles.active : ''}`}
                onClick={() => onChange({ ...value, preset: p.value })}
              >
                <span className="sign" style={{ fontSize: 13 }}>{p.label}</span>
                <span className={styles.desc}>{p.desc}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="caps">Background Pattern</span>
          <div className={styles.grid}>
            {PATTERNS.map((p) => (
              <button
                key={p.value}
                type="button"
                className={`${styles.opt} ${value.pattern === p.value ? styles.active : ''}`}
                onClick={() => onChange({ ...value, pattern: p.value })}
              >
                <span style={{ fontSize: 12, fontWeight: 600 }}>{p.label}</span>
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="caps">Accent Orbit</span>
          <div className={styles.swatches}>
            {ACCENTS.map((a) => (
              <button
                key={a.hex}
                type="button"
                title={a.name}
                aria-label={a.name}
                className={`${styles.swatch} ${value.accent === a.hex ? styles.swatchActive : ''}`}
                style={{ background: a.hex }}
                onClick={() => onChange({ ...value, accent: a.hex as AccentHex })}
              />
            ))}
          </div>
        </div>
      </div>

      <div
        className={styles.preview}
        data-theme={value.preset}
        data-pattern={value.pattern}
        style={accentStyle(value.accent) as CSSProperties}
      >
        <div className={styles.previewTop}>
          <span className="sign" style={{ fontSize: 20 }}>{sampleName}</span>
          <span className={styles.previewPill}>LIVE PREVIEW</span>
        </div>
        <div className={styles.previewCard}>
          <div className="caps">Radiate-Style Profile Surface</div>
          <p style={{ fontSize: 13, color: 'var(--text-2)', marginTop: 6 }}>
            Your banner, badge showcase, wall notes, and student pass adapt automatically to your chosen orbit.
          </p>
        </div>
      </div>
    </div>
  );
}
