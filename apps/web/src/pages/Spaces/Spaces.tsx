import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { Tabs } from '../../components/Tabs';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { RouteBullet } from '../../components/RouteBullet';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { IconCheck, IconPlus } from '../../components/Icons';
import styles from './Spaces.module.css';

type Filter = 'all' | 'PAGE' | 'GROUP' | 'FORUM' | 'MINE';

export function Spaces() {
  const [filter, setFilter] = useState<Filter>('all');
  const [q, setQ] = useState('');

  const params = {
    type: filter === 'PAGE' ? ('PAGE' as const) : filter === 'GROUP' ? ('GROUP' as const) : undefined,
    forum: filter === 'FORUM' ? true : undefined,
    mine: filter === 'MINE' ? true : undefined,
    q: q.trim() || undefined,
  };

  const spacesQ = useQuery({ queryKey: qk.spaces(params), queryFn: () => api.spaces.list(params) });

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <div>
          <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Orbital Stations</h1>
          <p className={styles.sub}>Pages (Clubs &amp; Orgs) · Groups (Lost &amp; Found, Study Squads) · Cross-CUNY Forums (Reddit-style threads)</p>
        </div>
        <Link to="/spaces/new"><Button variant="accent"><IconPlus size={16} /> Create Station</Button></Link>
      </div>

      <div className={styles.bar}>
        <Tabs<Filter>
          ariaLabel="Station type"
          value={filter}
          onChange={setFilter}
          items={[
            { value: 'all', label: 'All Stations' },
            { value: 'PAGE', label: 'Pages' },
            { value: 'GROUP', label: 'Groups' },
            { value: 'FORUM', label: 'Forums' },
            { value: 'MINE', label: 'My Stations' },
          ]}
        />
        <input
          type="search"
          placeholder="Filter stations…"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          className={styles.search}
        />
      </div>

      {spacesQ.isLoading ? (
        <div className={styles.grid}><Skeleton height="9rem" /><Skeleton height="9rem" /><Skeleton height="9rem" /></div>
      ) : spacesQ.isError ? (
        <ErrorPanel message={errorMessage(spacesQ.error)} />
      ) : !spacesQ.data?.length ? (
        <EmptyState title="No Stations Found" body="Try another filter or launch a new club page, group, or forum." />
      ) : (
        <div className={styles.grid}>
          {spacesQ.data.map((s) => (
            <Link key={s.id} to={`/s/${s.slug}`} className={styles.cardLink}>
              <Panel className={styles.card}>
                <div className={styles.cardTop}>
                  <span className={styles.kindPill} style={{ borderColor: s.accent, color: s.accent }}>
                    {s.forumMode ? 'FORUM' : s.type}
                  </span>
                  {s.campus && <RouteBullet campus={s.campus} size="sm" />}
                </div>
                <div className={styles.titleRow}>
                  <h2 className="sign" style={{ fontSize: 17 }}>{s.name}</h2>
                  {s.verified && <span className={styles.verified} title="Verified official page"><IconCheck size={12} /></span>}
                </div>
                <p className={styles.desc}>{s.description || 'No description yet.'}</p>
                <div className={styles.meta}>
                  <span className="mono">{s.memberCount} {s.type === 'PAGE' ? 'followers' : 'members'}</span>
                  {s.courseCode && <span className={styles.courseTag}>{s.courseCode}</span>}
                </div>
              </Panel>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}
