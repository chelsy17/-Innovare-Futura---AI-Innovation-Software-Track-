import { useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { BadgeArt as BadgeArtData, CheckinMethod } from '../../lib/types';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextField, TextArea } from '../../components/TextField';
import { Button } from '../../components/Button';
import { BadgeDesigner } from '../../components/BadgeDesigner';
import styles from './Events.module.css';

export function CreateEvent() {
  const { slug = '' } = useParams();
  const navigate = useNavigate();
  const campusesQ = useQuery({ queryKey: qk.campuses, queryFn: api.campuses.list });

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startsAt, setStartsAt] = useState('');
  const [endsAt, setEndsAt] = useState('');
  const [campusCode, setCampusCode] = useState('HTR');
  const [location, setLocation] = useState('');
  const [tagsRaw, setTagsRaw] = useState('free-food, workshop');
  const [checkinMethod, setCheckinMethod] = useState<CheckinMethod>('QR');
  const [badgeArt, setBadgeArt] = useState<BadgeArtData>({
    shape: 'stamp',
    color: '#1C3FAA',
    glyph: 'EV',
    label: 'CAMPUS EVENT',
  });

  const mut = useMutation({
    mutationFn: () =>
      api.spaces.createEvent(slug, {
        title: title.trim(),
        description: description.trim(),
        startsAt: new Date(startsAt).toISOString(),
        endsAt: new Date(endsAt).toISOString(),
        campusCode: campusCode || null,
        location: location.trim() || null,
        tags: tagsRaw.split(',').map((s) => s.trim()).filter(Boolean),
        checkinMethod,
        badgeArt,
      }),
    onSuccess: (ev) => navigate(`/events/${ev.id}`),
  });

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    mut.mutate();
  }

  return (
    <form style={{ maxWidth: '52rem', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 16 }} onSubmit={onSubmit}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Schedule Station Event</h1>
      <Panel heavy className={styles.wrap}>
        <TextField label="Event Title" value={title} onChange={(e) => setTitle(e.target.value)} required />
        <TextArea label="Description" value={description} onChange={(e) => setDescription(e.target.value)} />
        <div className={styles.twoCol}>
          <TextField label="Starts At" type="datetime-local" value={startsAt} onChange={(e) => setStartsAt(e.target.value)} required />
          <TextField label="Ends At" type="datetime-local" value={endsAt} onChange={(e) => setEndsAt(e.target.value)} required />
        </div>
        <div className={styles.twoCol}>
          <label className={styles.selWrap}>
            <span className="caps">Campus</span>
            <select value={campusCode} onChange={(e) => setCampusCode(e.target.value)} className={styles.sel}>
              {(campusesQ.data ?? []).map((c) => <option key={c.code} value={c.code}>{c.shortName}</option>)}
            </select>
          </label>
          <TextField label="Room / Location" value={location} onChange={(e) => setLocation(e.target.value)} placeholder="Hunter North 1001" />
        </div>
        <div className={styles.twoCol}>
          <TextField label="Tags (add free-food for Radar)" value={tagsRaw} onChange={(e) => setTagsRaw(e.target.value)} />
          <label className={styles.selWrap}>
            <span className="caps">Check-in Method</span>
            <select value={checkinMethod} onChange={(e) => setCheckinMethod(e.target.value as CheckinMethod)} className={styles.sel}>
              <option value="QR">Rotating QR (30s)</option>
              <option value="CODE">6-Digit Code</option>
              <option value="BUTTON">Honor Button</option>
            </select>
          </label>
        </div>

        <BadgeDesigner value={badgeArt} onChange={setBadgeArt} />

        {mut.isError && <ErrorPanel message={errorMessage(mut.error)} />}
        <Button type="submit" variant="accent" size="lg" disabled={mut.isPending}>
          {mut.isPending ? 'Creating…' : 'Launch Event & Badge'}
        </Button>
      </Panel>
    </form>
  );
}
