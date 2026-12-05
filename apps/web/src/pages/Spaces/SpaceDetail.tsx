import { useEffect, useState, type CSSProperties } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { accentStyle } from '../../lib/design';
import { watchSpace } from '../../lib/socket';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { RouteBullet } from '../../components/RouteBullet';
import { PostComposer } from '../../components/PostComposer';
import { PostCard } from '../../components/PostCard';
import { Tabs } from '../../components/Tabs';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';
import { IconCalendar, IconLock, IconPlus, IconUsers } from '../../components/Icons';
import styles from './Spaces.module.css';

export function SpaceDetail() {
  const { slug = '' } = useParams();
  const qc = useQueryClient();
  const [tab, setTab] = useState<'posts' | 'events'>('posts');

  const spaceQ = useQuery({ queryKey: qk.space(slug), queryFn: () => api.spaces.get(slug) });
  const postsQ = useQuery({
    queryKey: qk.spacePosts(slug),
    queryFn: () => api.spaces.posts(slug),
    enabled: !!spaceQ.data?.permissions.canView,
  });
  const eventsQ = useQuery({
    queryKey: qk.spaceEvents(slug),
    queryFn: () => api.spaces.events(slug),
    enabled: !!spaceQ.data?.permissions.canView && !spaceQ.data.forumMode,
  });

  useEffect(() => {
    if (!slug) return;
    return watchSpace(slug, () => qc.invalidateQueries({ queryKey: qk.spacePosts(slug) }));
  }, [slug, qc]);

  const joinMut = useMutation({
    mutationFn: () => (spaceQ.data?.type === 'PAGE' ? api.spaces.follow(slug) : api.spaces.join(slug)),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.space(slug) });
      qc.invalidateQueries({ queryKey: ['spaces'] });
      qc.invalidateQueries({ queryKey: ['feed'] });
    },
  });

  const leaveMut = useMutation({
    mutationFn: () => api.spaces.leave(slug),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: qk.space(slug) });
      qc.invalidateQueries({ queryKey: ['spaces'] });
    },
  });

  if (spaceQ.isLoading) return <Skeleton height="14rem" />;
  if (spaceQ.isError || !spaceQ.data) return <ErrorPanel message={errorMessage(spaceQ.error)} />;

  const s = spaceQ.data;

  return (
    <div className={styles.wrap} style={accentStyle(s.accent) as CSSProperties}>
      <Panel heavy className={styles.spaceHero}>
        <div className={styles.heroTop}>
          <div>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
              <span className={styles.kindPill} style={{ borderColor: s.accent, color: s.accent }}>
                {s.forumMode ? 'CROSS-CUNY FORUM' : s.type}
              </span>
              {s.campus && <RouteBullet campus={s.campus} size="sm" showName />}
              {s.courseCode && <span className={styles.courseTag}>{s.courseCode}</span>}
            </div>
            <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>{s.name}</h1>
            <p className={styles.sub} style={{ marginTop: 6 }}>{s.description}</p>
            <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 8 }}>
              {s.memberCount} {s.type === 'PAGE' ? 'followers' : 'members'}
              {s.allowAnonymous ? ' · Anonymous posting enabled' : ''}
            </div>
          </div>

          <div className={styles.heroBtns}>
            {s.permissions.joinAction !== 'NONE' && (
              <Button variant="accent" onClick={() => joinMut.mutate()} disabled={joinMut.isPending}>
                {s.permissions.joinAction === 'FOLLOW' ? 'Follow Page' : s.permissions.joinAction === 'REQUEST' ? 'Request to Join' : 'Join Station'}
              </Button>
            )}
            {s.membership && s.membership.role !== 'OWNER' && (
              <Button variant="secondary" onClick={() => leaveMut.mutate()} disabled={leaveMut.isPending}>
                {s.membership.status === 'PENDING' ? 'Cancel Request' : s.type === 'PAGE' ? 'Following' : 'Leave'}
              </Button>
            )}
            {s.permissions.canCreateEvents && (
              <Link to={`/s/${s.slug}/events/new`}><Button variant="primary"><IconPlus size={15} /> Create Event</Button></Link>
            )}
            {s.permissions.canView && (
              <Link to={`/s/${s.slug}/members`}><Button variant="secondary"><IconUsers size={15} /> Members</Button></Link>
            )}
          </div>
        </div>
      </Panel>

      {!s.permissions.canView ? (
        <Panel>
          <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
            <IconLock size={20} />
            <div>
              <div className="sign">Private Station</div>
              <p className={styles.sub}>Request membership to view posts, events, and study resources.</p>
            </div>
          </div>
        </Panel>
      ) : (
        <>
          {!s.forumMode && (
            <Tabs<'posts' | 'events'>
              ariaLabel="Station sections"
              value={tab}
              onChange={setTab}
              items={[
                { value: 'posts', label: 'Feed' },
                { value: 'events', label: 'Events', count: eventsQ.data?.length },
              ]}
            />
          )}

          {tab === 'posts' ? (
            <div className={styles.stack}>
              {s.permissions.canPost && (
                <PostComposer
                  spaceSlug={s.slug}
                  allowAnonymous={s.permissions.canPostAnonymously}
                  placeholder={s.forumMode ? `Start a thread in ${s.name}…` : `Post in ${s.name}…`}
                />
              )}
              {postsQ.isLoading ? (
                <Skeleton height="8rem" />
              ) : !postsQ.data?.items.length ? (
                <EmptyState title="No Posts Yet" body="Be the first to start a conversation in this station." />
              ) : (
                postsQ.data.items.map((p) => <PostCard key={p.id} post={p} forumStyle={s.forumMode} />)
              )}
            </div>
          ) : (
            <div className={styles.stack}>
              {!eventsQ.data?.length ? (
                <EmptyState title="No Scheduled Events" body="Organizers can launch an event with custom check-in badges." />
              ) : (
                eventsQ.data.map((ev) => (
                  <Link key={ev.id} to={`/events/${ev.id}`}>
                    <Panel className={styles.eventRow}>
                      <IconCalendar size={18} />
                      <div>
                        <div className="sign">{ev.title}</div>
                        <div className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
                          {new Date(ev.startsAt).toLocaleString()} · {ev.location ?? 'Online'}
                        </div>
                      </div>
                    </Panel>
                  </Link>
                ))
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
