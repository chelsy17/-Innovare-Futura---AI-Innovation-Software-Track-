import { useState } from 'react';
import { Link } from 'react-router-dom';
import { useInfiniteQuery, useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { FeedTab } from '../../lib/types';
import { Tabs } from '../../components/Tabs';
import { PostComposer } from '../../components/PostComposer';
import { PostCard } from '../../components/PostCard';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { IconCalendar, IconFlame, IconRocket } from '../../components/Icons';
import styles from './Feed.module.css';

export function Feed() {
  const [tab, setTab] = useState<FeedTab>('all');

  const feedQ = useInfiniteQuery({
    queryKey: qk.feed(tab),
    queryFn: ({ pageParam }) => api.posts.feed(tab, pageParam),
    initialPageParam: undefined as string | undefined,
    getNextPageParam: (p) => p.nextCursor ?? undefined,
  });

  const liveEventsQ = useQuery({
    queryKey: qk.events({ when: 'upcoming', limit: 4 }),
    queryFn: () => api.events.list({ when: 'upcoming', limit: 4 }),
  });

  const posts = feedQ.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className={styles.grid}>
      <div className={styles.mainCol}>
        <div className={styles.header}>
          <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Orbit Feed</h1>
          <Tabs<FeedTab>
            ariaLabel="Feed filter"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'all', label: 'All CUNY' },
              { value: 'following', label: 'Following' },
              { value: 'campus', label: 'My Campus' },
              { value: 'trending', label: 'Trending' },
            ]}
          />
        </div>

        <PostComposer />

        {feedQ.isLoading ? (
          <div className={styles.stack}><Skeleton height="9rem" /><Skeleton height="9rem" /></div>
        ) : feedQ.isError ? (
          <ErrorPanel message={errorMessage(feedQ.error)} />
        ) : posts.length === 0 ? (
          <EmptyState title="Quiet Orbit" body="No signals in this feed yet. Follow stations or launch the first post!" />
        ) : (
          <div className={styles.stack}>
            {posts.map((post) => <PostCard key={post.id} post={post} />)}
            {feedQ.hasNextPage && (
              <Button variant="secondary" onClick={() => feedQ.fetchNextPage()} disabled={feedQ.isFetchingNextPage}>
                {feedQ.isFetchingNextPage ? 'Loading…' : 'Load older signals'}
              </Button>
            )}
          </div>
        )}
      </div>

      <aside className={styles.rail}>
        <Panel>
          <div className={styles.railTitle}><IconCalendar size={16} /> <span className="sign">Upcoming Departures</span></div>
          <div className={styles.eventList}>
            {(liveEventsQ.data ?? []).map((ev) => (
              <Link key={ev.id} to={`/events/${ev.id}`} className={styles.eventItem}>
                <div className={styles.eventTop}>
                  <span style={{ fontWeight: 600, fontSize: 13 }}>{ev.title}</span>
                  {ev.tags.includes('free-food') && <span className={styles.foodPill}><IconFlame size={11} /> Free Food</span>}
                </div>
                <span className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  {new Date(ev.startsAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}
                </span>
              </Link>
            ))}
          </div>
          <Link to="/events" className={styles.railLink}>View all departures &amp; Free Food Radar →</Link>
        </Panel>

        <Panel>
          <div className={styles.railTitle}><IconRocket size={16} /> <span className="sign">Student Launchpad</span></div>
          <p style={{ fontSize: 13, color: 'var(--text-muted)', marginBottom: 12 }}>
            Study Matcher, Commute Crew, Scholarship Tracker &amp; Campus Passport stamps.
          </p>
          <Link to="/launchpad"><Button variant="accent" size="sm" fullWidth>Open Launchpad</Button></Link>
        </Panel>
      </aside>
    </div>
  );
}
