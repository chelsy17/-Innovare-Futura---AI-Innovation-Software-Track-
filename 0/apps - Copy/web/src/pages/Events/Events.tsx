import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { EventWhen } from '../../lib/types';
import { Tabs } from '../../components/Tabs';
import { Panel, ErrorPanel } from '../../components/Panel';
import { RouteBullet } from '../../components/RouteBullet';
import { BadgeArt } from '../../components/BadgeArt';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { IconFlame } from '../../components/Icons';
import styles from './Events.module.css';

export function Events() {
  const [when, setWhen] = useState<EventWhen>('upcoming');
  const [freeFoodOnly, setFreeFoodOnly] = useState(false);

  const eventsQ = useQuery({
    queryKey: qk.events({ when, tag: freeFoodOnly ? 'free-food' : undefined }),
    queryFn: () => api.events.list({ when, tag: freeFoodOnly ? 'free-food' : undefined }),
  });

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Live Departures &amp; Events</h1>
          <p className={styles.sub}>Check in at campus events to unlock exclusive SVG badges and Campus Passport stamps.</p>
        </div>
        <button
          type="button"
          className={`${styles.foodToggle} ${freeFoodOnly ? styles.foodActive : ''}`}
          onClick={() => setFreeFoodOnly((v) => !v)}
        >
          <IconFlame size={16} /> Free Food Radar {freeFoodOnly ? 'ON' : 'OFF'}
        </button>
      </div>

      <Tabs<EventWhen>
        ariaLabel="Event timeframe"
        value={when}
        onChange={setWhen}
        items={[
          { value: 'now', label: 'Happening Now' },
          { value: 'today', label: 'Today' },
          { value: 'week', label: 'This Week' },
          { value: 'upcoming', label: 'All Upcoming' },
          { value: 'past', label: 'Past' },
        ]}
      />

      {eventsQ.isLoading ? (
        <div className={styles.grid}><Skeleton height="10rem" /><Skeleton height="10rem" /></div>
      ) : eventsQ.isError ? (
        <ErrorPanel message={errorMessage(eventsQ.error)} />
      ) : !eventsQ.data?.length ? (
        <EmptyState title="No Departures Scheduled" body="Try switching timeframes or turning off the Free Food filter." />
      ) : (
        <div className={styles.grid}>
          {eventsQ.data.map((ev) => (
            <Link key={ev.id} to={`/events/${ev.id}`}>
              <Panel className={styles.card}>
                <div className={styles.cardRow}>
                  <div style={{ flex: 1, minWidth: 0 }}>
                    <div className={styles.pillRow}>
                      {ev.status === 'LIVE' && <span className={styles.livePill}>LIVE NOW</span>}
                      {ev.tags.includes('free-food') && <span className={styles.foodPill}><IconFlame size={11} /> FREE FOOD</span>}
                      {ev.campus && <RouteBullet campus={ev.campus} size="sm" />}
                    </div>
                    <h2 className="sign" style={{ fontSize: 18, marginTop: 6 }}>{ev.title}</h2>
                    <p className={styles.sub} style={{ marginTop: 4 }}>{ev.space.name} · {ev.location ?? 'Online'}</p>
                    <div className="mono" style={{ fontSize: 12, color: 'var(--text-2)', marginTop: 8 }}>
                      {new Date(ev.startsAt).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                    </div>
                    <div className={styles.counts}>
                      <span>{ev.counts.going} Going</span>
                      <span>· {ev.counts.checkins} Checked In</span>
                    </div>
                  </div>
                  <BadgeArt art={ev.badge.art} size={64} title={ev.badge.name} />
                </div>
              </Panel>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
