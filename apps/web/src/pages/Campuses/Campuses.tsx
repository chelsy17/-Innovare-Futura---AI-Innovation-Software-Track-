import { Link, useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { BOROUGH_NAME } from '../../lib/design';
import type { Borough, Campus } from '../../lib/types';
import { Panel, ErrorPanel } from '../../components/Panel';
import { RouteBullet } from '../../components/RouteBullet';
import { Skeleton } from '../../components/Skeleton';

const BOROUGHS: Borough[] = ['MANHATTAN', 'BROOKLYN', 'QUEENS', 'BRONX', 'STATEN_ISLAND'];

export function Campuses() {
  const q = useQuery({ queryKey: qk.campuses, queryFn: api.campuses.list });
  if (q.isLoading) return <Skeleton height="18rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;

  const byBorough = new Map<Borough, Campus[]>();
  for (const c of q.data) {
    byBorough.set(c.borough, [...(byBorough.get(c.borough) ?? []), c]);
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>
      <div>
        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>25 CUNY Planetary Stations</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>Explore every college hub, its active clubs, upcoming events, and top discussions.</p>
      </div>
      {BOROUGHS.map((b) => (
        <section key={b} style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <h2 className="caps">{BOROUGH_NAME[b]}</h2>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(15rem, 1fr))', gap: 12 }}>
            {(byBorough.get(b) ?? []).map((c) => (
              <Link key={c.code} to={`/campus/${c.code}`}>
                <Panel>
                  <RouteBullet campus={c} showName />
                  <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 10 }}>
                    {c.counts.students} riders · {c.counts.spaces} stations · {c.counts.upcomingEvents} events
                  </div>
                </Panel>
              </Link>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function CampusHub() {
  const { code = '' } = useParams();
  const q = useQuery({ queryKey: qk.campus(code), queryFn: () => api.campuses.get(code) });
  if (q.isLoading) return <Skeleton height="16rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;
  const { campus, spaces, upcomingEvents } = q.data;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <Panel heavy>
        <RouteBullet campus={campus} size="lg" />
        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)', marginTop: 10 }}>{campus.name}</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: 13 }}>{campus.borough} · {campus.type} COLLEGE</p>
      </Panel>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(18rem, 1fr))', gap: 16 }}>
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10 }}>Campus Stations ({spaces.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {spaces.map((s) => (
              <Link key={s.id} to={`/s/${s.slug}`} style={{ padding: 10, borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)' }}>
                <div style={{ fontWeight: 600 }}>{s.name}</div>
                <div style={{ fontSize: 12, color: 'var(--text-muted)' }}>{s.memberCount} members</div>
              </Link>
            ))}
          </div>
        </Panel>
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10 }}>Upcoming Events ({upcomingEvents.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {upcomingEvents.map((ev) => (
              <Link key={ev.id} to={`/events/${ev.id}`} style={{ padding: 10, borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)' }}>
                <div style={{ fontWeight: 600 }}>{ev.title}</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{new Date(ev.startsAt).toLocaleString()}</div>
              </Link>
            ))}
          </div>
        </Panel>
      </div>
    </div>
  );
}
