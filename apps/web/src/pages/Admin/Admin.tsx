import { useState } from 'react';
import { useQuery } from '@tanstack/react-query';
import { api, qk } from '../../lib/api';
import { Panel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { BadgeArt, BUILTIN_BADGES } from '../../components/BadgeArt';
import { IconCheck, IconShield } from '../../components/Icons';

export function Admin() {
  const spacesQ = useQuery({ queryKey: qk.spaces({}), queryFn: () => api.spaces.list({}) });
  const [words, setWords] = useState(['spam-link', 'scam-ticket', 'homework-for-hire']);
  const [newWord, setNewWord] = useState('');
  const [reports, setReports] = useState([
    { id: 'r1', target: 'Post in Computer Science', reason: 'Off-topic promo link', status: 'OPEN' },
    { id: 'r2', target: 'Wall note on @maya', reason: 'Duplicate spam', status: 'OPEN' },
  ]);

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)', display: 'flex', alignItems: 'center', gap: 10 }}>
        <IconShield size={24} /> Platform Admin &amp; Moderation Console
      </h1>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(22rem, 1fr))', gap: 16 }}>
        <Panel>
          <h2 className="sign" style={{ marginBottom: 12 }}>Moderation Report Queue</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {reports.map((r) => (
              <div key={r.id} style={{ padding: 12, borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)', display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 10 }}>
                <div>
                  <div style={{ fontWeight: 600, fontSize: 13 }}>{r.target}</div>
                  <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{r.reason} · <span className="mono">{r.status}</span></div>
                </div>
                {r.status === 'OPEN' && (
                  <Button variant="secondary" size="sm" onClick={() => setReports((prev) => prev.map((x) => (x.id === r.id ? { ...x, status: 'RESOLVED' } : x)))}>
                    <IconCheck size={13} /> Resolve
                  </Button>
                )}
              </div>
            ))}
          </div>
        </Panel>

        <Panel>
          <h2 className="sign" style={{ marginBottom: 12 }}>Word Filter</h2>
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            <input value={newWord} onChange={(e) => setNewWord(e.target.value)} placeholder="Add blocked term…" style={{ flex: 1, padding: '8px 10px', borderRadius: 10, background: 'var(--bg)', border: 'var(--border)', color: 'var(--text)' }} />
            <Button variant="accent" size="sm" onClick={() => { if (newWord.trim()) { setWords((w) => [...w, newWord.trim()]); setNewWord(''); } }}>Add</Button>
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
            {words.map((w) => (
              <span key={w} style={{ padding: '4px 10px', borderRadius: 999, background: 'var(--surface-2)', border: 'var(--border)', fontSize: 12 }}>
                {w}
              </span>
            ))}
          </div>
        </Panel>
      </div>

      <Panel>
        <h2 className="sign" style={{ marginBottom: 12 }}>System &amp; Milestone Badges Catalog</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(10rem, 1fr))', gap: 12 }}>
          {Object.entries(BUILTIN_BADGES).map(([slug, art]) => (
            <div key={slug} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6, padding: 12, borderRadius: 12, background: 'var(--surface-2)', border: 'var(--border)' }}>
              <BadgeArt art={art} size={64} />
              <span className="mono" style={{ fontSize: 11 }}>{art.label}</span>
            </div>
          ))}
        </div>
      </Panel>

      <Panel>
        <h2 className="sign" style={{ marginBottom: 10 }}>Verified &amp; Active Stations ({spacesQ.data?.length ?? 0})</h2>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
          {(spacesQ.data ?? []).map((s) => (
            <span key={s.id} style={{ padding: '6px 12px', borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)', fontSize: 12 }}>
              {s.name} {s.verified ? '✓' : ''}
            </span>
          ))}
        </div>
      </Panel>
    </div>
  );
}
