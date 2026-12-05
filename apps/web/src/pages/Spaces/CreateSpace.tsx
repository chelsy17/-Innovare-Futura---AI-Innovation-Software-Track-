import { useState, type FormEvent } from 'react';
import { useNavigate } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { ACCENTS } from '../../lib/design';
import type { AccentHex, JoinPolicy, SpaceType, SpaceVisibility } from '../../lib/types';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextField, TextArea } from '../../components/TextField';
import { Button } from '../../components/Button';
import styles from './Spaces.module.css';

export function CreateSpace() {
  const navigate = useNavigate();
  const campusesQ = useQuery({ queryKey: qk.campuses, queryFn: api.campuses.list });

  const [type, setType] = useState<SpaceType>('GROUP');
  const [forumMode, setForumMode] = useState(false);
  const [allowAnonymous, setAllowAnonymous] = useState(false);
  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [campusCode, setCampusCode] = useState('');
  const [courseCode, setCourseCode] = useState('');
  const [visibility, setVisibility] = useState<SpaceVisibility>('PUBLIC');
  const [joinPolicy, setJoinPolicy] = useState<JoinPolicy>('OPEN');
  const [accent, setAccent] = useState<AccentHex>('#1C3FAA');

  const mut = useMutation({
    mutationFn: () =>
      api.spaces.create({
        type,
        forumMode: type === 'GROUP' ? forumMode : false,
        allowAnonymous: type === 'GROUP' && forumMode ? allowAnonymous : false,
        name: name.trim(),
        description: description.trim(),
        campusCode: campusCode || null,
        courseCode: courseCode.trim() || null,
        visibility: forumMode ? 'PUBLIC' : visibility,
        joinPolicy: forumMode ? 'OPEN' : joinPolicy,
        accent,
      }),
    onSuccess: (s) => navigate(`/s/${s.slug}`),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <form className={styles.formWrap} onSubmit={onSubmit}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Launch a New Station</h1>
      <Panel heavy className={styles.stack}>
        <div className={styles.kindGrid}>
          <button type="button" className={`${styles.kindCard} ${type === 'PAGE' ? styles.kindActive : ''}`} onClick={() => { setType('PAGE'); setForumMode(false); }}>
            <div className="sign">Official Page</div>
            <p className={styles.sub}>Club or org voice. Students follow; admins post &amp; host events.</p>
          </button>
          <button type="button" className={`${styles.kindCard} ${type === 'GROUP' && !forumMode ? styles.kindActive : ''}`} onClick={() => { setType('GROUP'); setForumMode(false); }}>
            <div className="sign">Community Group</div>
            <p className={styles.sub}>Lost &amp; Found, Study Squads, Commute Crews. Open or Request-to-join.</p>
          </button>
          <button type="button" className={`${styles.kindCard} ${type === 'GROUP' && forumMode ? styles.kindActive : ''}`} onClick={() => { setType('GROUP'); setForumMode(true); }}>
            <div className="sign">Cross-CUNY Forum</div>
            <p className={styles.sub}>Reddit-style threaded discussions with upvotes &amp; optional anonymous mode.</p>
          </button>
        </div>

        <TextField label="Station Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. CSC 220 Study Squad" required />
        <TextArea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What is this station about?" />

        <div className={styles.twoCol}>
          <label className={styles.selWrap}>
            <span className="caps">Campus (optional)</span>
            <select value={campusCode} onChange={(e) => setCampusCode(e.target.value)} className={styles.sel}>
              <option value="">All CUNY (Cross-Campus)</option>
              {(campusesQ.data ?? []).map((c) => <option key={c.code} value={c.code}>{c.shortName} ({c.code})</option>)}
            </select>
          </label>
          <TextField label="Course Code (optional)" value={courseCode} onChange={(e) => setCourseCode(e.target.value)} placeholder="CSC 220" />
        </div>

        {type === 'GROUP' && !forumMode && (
          <div className={styles.twoCol}>
            <label className={styles.selWrap}>
              <span className="caps">Visibility</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as SpaceVisibility)} className={styles.sel}>
                <option value="PUBLIC">Public</option>
                <option value="PRIVATE">Private (members only)</option>
              </select>
            </label>
            <label className={styles.selWrap}>
              <span className="caps">Join Policy</span>
              <select value={joinPolicy} onChange={(e) => setJoinPolicy(e.target.value as JoinPolicy)} className={styles.sel}>
                <option value="OPEN">Open</option>
                <option value="REQUEST">Request to join</option>
                <option value="INVITE">Invite only</option>
              </select>
            </label>
          </div>
        )}

        {forumMode && (
          <label style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: 13 }}>
            <input type="checkbox" checked={allowAnonymous} onChange={(e) => setAllowAnonymous(e.target.checked)} />
            Allow anonymous posting (moderators can still see author for safety)
          </label>
        )}

        <div>
          <span className="caps">Station Color</span>
          <div style={{ display: 'flex', gap: 8, marginTop: 6 }}>
            {ACCENTS.map((a) => (
              <button key={a.hex} type="button" style={{ width: 28, height: 28, borderRadius: 999, background: a.hex, border: accent === a.hex ? '2px solid #fff' : 'none' }} onClick={() => setAccent(a.hex)} aria-label={a.name} />
            ))}
          </div>
        </div>

        {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}
        <Button type="submit" variant="accent" size="lg" disabled={mut.isPending}>
          {mut.isPending ? 'Launching…' : 'Create Station'}
        </Button>
      </Panel>
    </form>
  );
}
