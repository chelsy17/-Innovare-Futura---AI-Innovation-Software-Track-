import type { AccentHex, BadgeArt as BadgeArtData, BadgeShape } from '../lib/types';
import { ACCENTS } from '../lib/design';
import { BadgeArt } from './BadgeArt';
import { TextField } from './TextField';
import styles from './BadgeDesigner.module.css';

const SHAPES: { value: BadgeShape; label: string }[] = [
  { value: 'stamp', label: 'Orbital Seal' },
  { value: 'pin', label: 'Enamel Pin' },
  { value: 'ticket', label: 'Boarding Pass' },
  { value: 'patch', label: 'Mission Patch' },
];

export function BadgeDesigner({ value, onChange }: { value: BadgeArtData; onChange: (next: BadgeArtData) => void }) {
  const set = <K extends keyof BadgeArtData>(k: K, v: BadgeArtData[K]) => onChange({ ...value, [k]: v });

  return (
    <div className={styles.wrap}>
      <div className={styles.preview}>
        <span className="caps">Event Badge Preview</span>
        <BadgeArt art={value} size={120} />
      </div>
      <div className={styles.controls}>
        <div>
          <span className="caps">Shape</span>
          <div className={styles.row}>
            {SHAPES.map((s) => (
              <button
                key={s.value}
                type="button"
                className={`${styles.chip} ${value.shape === s.value ? styles.chipActive : ''}`}
                onClick={() => set('shape', s.value)}
              >
                {s.label}
              </button>
            ))}
          </div>
        </div>
        <div>
          <span className="caps">Orbital Color</span>
          <div className={styles.row}>
            {ACCENTS.map((a) => (
              <button
                key={a.hex}
                type="button"
                aria-label={a.name}
                title={a.name}
                className={`${styles.swatch} ${value.color === a.hex ? styles.swatchActive : ''}`}
                style={{ background: a.hex }}
                onClick={() => set('color', a.hex as AccentHex)}
              />
            ))}
          </div>
        </div>
        <div className={styles.fields}>
          <TextField
            label="Glyph (1–3 chars)"
            value={value.glyph}
            maxLength={3}
            currentLength={value.glyph.length}
            onChange={(e) => set('glyph', e.target.value.replace(/[^a-zA-Z0-9&#+]/g, '').toUpperCase())}
            placeholder="HN"
          />
          <TextField
            label="Badge Label"
            value={value.label}
            maxLength={24}
            currentLength={value.label.length}
            onChange={(e) => set('label', e.target.value.toUpperCase())}
            placeholder="HACK NIGHT 26"
          />
        </div>
      </div>
    </div>
  );
}
