import { useRef, useState, type ChangeEvent } from 'react';
import { api, errorMessage } from '../lib/api';
import type { UploadedImage } from '../lib/types';
import { Button } from './Button';
import { IconUpload } from './Icons';

export function ImageUpload({ label = 'Add photo', onUploaded, disabled }: { label?: string; onUploaded: (img: UploadedImage) => void; disabled?: boolean }) {
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState<string | null>(null);

  async function onChange(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setErr(null);
    setBusy(true);
    try {
      onUploaded(await api.uploads.image(file));
    } catch (e2) {
      setErr(errorMessage(e2));
    } finally {
      setBusy(false);
      if (ref.current) ref.current.value = '';
    }
  }

  return (
    <div style={{ display: 'inline-flex', flexDirection: 'column', gap: 4 }}>
      <input ref={ref} type="file" accept="image/*" onChange={onChange} className="visually-hidden" disabled={disabled || busy} />
      <Button variant="secondary" size="sm" disabled={disabled || busy} onClick={() => ref.current?.click()}>
        <IconUpload size={14} /> {busy ? 'Uploading…' : label}
      </Button>
      {err && <span style={{ fontSize: 12, color: '#fca5a5' }}>{err}</span>}
    </div>
  );
}
