import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { Theme } from '../../lib/types';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextField } from '../../components/TextField';
import { Button } from '../../components/Button';
import { RouteBullet } from '../../components/RouteBullet';
import { ThemePicker } from '../../components/ThemePicker';
import styles from './Onboarding.module.css';

export function Onboarding() {
  const navigate = useNavigate();
  const qc = useQueryClient();
  const campusesQ = useQuery({ queryKey: qk.campuses, queryFn: api.campuses.list });

  const [campusCode, setCampusCode] = useState('HTR');
  const [major, setMajor] = useState('');
  const [classYear, setClassYear] = useState('2027');
  const [interestsRaw, setInterestsRaw] = useState('hackathons, cs, coffee');
  const [theme, setTheme] = useState<Theme>({ preset: 'subway', accent: '#1C3FAA', pattern: 'stars' });

  const mut = useMutation({
    mutationFn: () =>
      api.users.updateMe({
        campusCode,
        major: major.trim() || null,
        classYear: classYear ? Number(classYear) : null,
        interests: interestsRaw.split(',').map((s) => s.trim()).filter(Boolean).slice(0, 10),
        theme,
        onboarded: true,
      }),
    onSuccess: (me) => {
      qc.setQueryData(qk.me, me);
      navigate('/', { replace: true });
    },
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <form className={styles.wrap} onSubmit={onSubmit}>
      <div>
        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Set Up Your Orbital Pass</h1>
        <p style={{ color: 'var(--text-muted)', marginTop: 4 }}>Pick your home CUNY station, major, interests, and profile theme.</p>
      </div>

      <Panel>
        <span className="caps">Home Campus (25 Stations)</span>
        <div className={styles.campusGrid}>
          {(campusesQ.data ?? []).map((c) => (
            <button
              key={c.code}
              type="button"
              className={`${styles.campusBtn} ${campusCode === c.code ? styles.campusActive : ''}`}
              onClick={() => setCampusCode(c.code)}
            >
              <RouteBullet campus={c} size="sm" showName />
            </button>
          ))}
        </div>
      </Panel>

      <Panel>
        <div className={styles.fields}>
          <TextField label="Major" value={major} onChange={(e) => setMajor(e.target.value)} placeholder="Computer Science" />
          <TextField label="Class Year" type="number" value={classYear} onChange={(e) => setClassYear(e.target.value)} />
          <TextField label="Interests (comma-separated)" value={interestsRaw} onChange={(e) => setInterestsRaw(e.target.value)} />
        </div>
      </Panel>

      <Panel>
        <ThemePicker value={theme} onChange={setTheme} />
      </Panel>

      {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}
      <Button type="submit" variant="accent" size="lg" disabled={mut.isPending}>
        {mut.isPending ? 'Saving…' : 'Enter Planet CUNY'}
      </Button>
    </form>
  );
}
