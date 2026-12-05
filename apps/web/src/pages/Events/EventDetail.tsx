import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { watchEvent } from '../../lib/socket';
import type { RsvpStatus } from '../../lib/types';
import { useToast } from '../../app/ToastContext';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { BadgeArt } from '../../components/BadgeArt';
import { RouteBullet } from '../../components/RouteBullet';
import { Avatar } from '../../components/Avatar';
import { Skeleton } from '../../components/Skeleton';
import { IconCalendar, IconCheck, IconQr } from '../../components/Icons';
import styles from './Events.module.css';

export function EventDetail() {
  const { id = '' } = useParams();
  const qc = useQueryClient();
  const { pushToast, pushBadgeToast } = useToast();
  const [liveCount, setLiveCount] = useState<number | null>(null);
  const [code, setCode] = useState('');

  const evQ = useQuery({ queryKey: qk.event(id), queryFn: () => api.events.get(id) });

  useEffect(() => {
    if (!id) return;
    return watchEvent(id, setLiveCount);
  }, [id]);

  const rsvpMut = useMutation({
    mutationFn: (status: RsvpStatus | null) => api.events.rsvp(id, status),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.event(id) });
      qc.invalidateQueries({ queryKey: ['events'] });
    },
  });

  const checkinMut = useMutation({
    mutationFn: () =>
      api.events.checkin(id, {
        method: evQ.data!.checkinMethod,
        code: evQ.data!.checkinMethod === 'CODE' ? code.trim() : undefined,
      }),
    onSuccess: (res) => {
      pushBadgeToast(res.badge);
      res.newBadges.forEach(pushBadgeToast);
      qc.invalidateQueries({ queryKey: qk.event(id) });
      qc.invalidateQueries({ queryKey: ['events'] });
      pushToast({ kind: 'info', message: 'Checked in! Event badge added to your profile.' });
    },
  });

  if (evQ.isLoading) return <Skeleton height="16rem" />;
  if (evQ.isError || !evQ.data) return <ErrorPanel message={errorMessage(evQ.error)} />;

  const ev = evQ.data;
  const checkins = liveCount ?? ev.counts.checkins;

  return (
    <div className={styles.detailGrid}>
      <Panel heavy className={styles.wrap}>
        <div className={styles.pillRow}>
          {ev.status === 'LIVE' && <span className={styles.livePill}>LIVE NOW</span>}
          {ev.campus && <RouteBullet campus={ev.campus} size="sm" showName />}
          <Link to={`/s/${ev.space.slug}`} className={styles.sub}>Hosted by {ev.space.name}</Link>
        </div>

        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>{ev.title}</h1>
        <p style={{ color: 'var(--text-2)' }}>{ev.description}</p>

        <div className="mono" style={{ fontSize: 13 }}>
          {new Date(ev.startsAt).toLocaleString()} — {new Date(ev.endsAt).toLocaleTimeString()}
          <br />
          {ev.location ?? 'Online'} {ev.capacity ? `· Capacity ${ev.counts.going}/${ev.capacity}` : ''}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
          <Button variant={ev.myRsvp === 'GOING' ? 'accent' : 'secondary'} onClick={() => rsvpMut.mutate(ev.myRsvp === 'GOING' ? null : 'GOING')}>
            <IconCheck size={15} /> {ev.myRsvp === 'GOING' ? 'Going' : 'RSVP Going'}
          </Button>
          <Button variant={ev.myRsvp === 'INTERESTED' ? 'accent' : 'secondary'} onClick={() => rsvpMut.mutate(ev.myRsvp === 'INTERESTED' ? null : 'INTERESTED')}>
            Interested ({ev.counts.interested})
          </Button>
          <a href={api.events.icsUrl(ev.id)} download>
            <Button variant="quiet"><IconCalendar size={15} /> Add to Calendar</Button>
          </a>
          {ev.canManage && (
            <Link to={`/events/${ev.id}/checkin`}>
              <Button variant="primary"><IconQr size={15} /> Open Organizer Check-in</Button>
            </Link>
          )}
        </div>

        {ev.connectionsGoing.length > 0 && (
          <div>
            <span className="caps">Connections Going</span>
            <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
              {ev.connectionsGoing.map((u) => (
                <Link key={u.id} to={`/u/${u.username}`} title={u.displayName}>
                  <Avatar src={u.avatarUrl} name={u.displayName} accent={u.accent} size="sm" />
                </Link>
              ))}
            </div>
          </div>
        )}
      </Panel>

      <div className={styles.wrap}>
        <Panel className={styles.badgePanel}>
          <span className="caps">Event Check-in Badge</span>
          <BadgeArt art={ev.badge.art} size={120} title={ev.badge.name} />
          <div className="sign">{ev.badge.name}</div>
          <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>{checkins} riders checked in</div>

          {ev.checkedIn ? (
            <span className={styles.checkedPill}><IconCheck size={14} /> Checked In &amp; Badge Earned</span>
          ) : ev.checkinWindow.isOpen ? (
            <div style={{ width: '100%', display: 'flex', flexDirection: 'column', gap: 8 }}>
              {ev.checkinMethod === 'CODE' && (
                <input
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                  placeholder="Enter 6-digit code"
                  maxLength={6}
                  className={styles.codeInput}
                />
              )}
              {ev.checkinMethod !== 'QR' ? (
                <Button variant="accent" fullWidth onClick={() => checkinMut.mutate()} disabled={checkinMut.isPending}>
                  Check In &amp; Claim Badge
                </Button>
              ) : (
                <p className={styles.sub}>Scan the organizer&apos;s rotating QR code at the door to check in.</p>
              )}
              {checkinMut.isError && <ErrorPanel message={errorMessage(checkinMut.error)} />}
            </div>
          ) : (
            <p className={styles.sub}>Check-in opens 15 min before start.</p>
          )}
        </Panel>
      </div>
    </div>
  );
}
