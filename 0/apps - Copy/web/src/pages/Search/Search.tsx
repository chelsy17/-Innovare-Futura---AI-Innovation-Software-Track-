import { Link, useSearchParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { Panel, ErrorPanel } from '../../components/Panel';
import { PostCard } from '../../components/PostCard';
import { Avatar } from '../../components/Avatar';
import { Skeleton } from '../../components/Skeleton';

export function Search() {
  const [params] = useSearchParams();
  const query = params.get('q') ?? '';
  const q = useQuery({ queryKey: qk.search(query, 'all'), queryFn: () => api.search(query, 'all'), enabled: query.trim().length >= 2 });

  if (query.trim().length < 2) return <Panel><p>Enter at least 2 characters in the search bar.</p></Panel>;
  if (q.isLoading) return <Skeleton height="12rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Search: &ldquo;{query}&rdquo;</h1>
      {q.data.people.length > 0 && (
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10 }}>Riders</h2>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
            {q.data.people.map((u) => (
              <Link key={u.id} to={`/u/${u.username}`} style={{ display: 'flex', alignItems: 'center', gap: 8, padding: 8, borderRadius: 10, background: 'var(--surface-2)' }}>
                <Avatar src={u.avatarUrl} name={u.displayName} accent={u.accent} size="sm" />
                <span>{u.displayName}</span>
              </Link>
            ))}
          </div>
        </Panel>
      )}
      {q.data.spaces.length > 0 && (
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10 }}>Stations</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {q.data.spaces.map((s) => <Link key={s.id} to={`/s/${s.slug}`}>{s.name} · {s.type}</Link>)}
          </div>
        </Panel>
      )}
      {q.data.events.length > 0 && (
        <Panel>
          <h2 className="sign" style={{ marginBottom: 10 }}>Events</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {q.data.events.map((ev) => <Link key={ev.id} to={`/events/${ev.id}`}>{ev.title}</Link>)}
          </div>
        </Panel>
      )}
      {q.data.posts.length > 0 && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          {q.data.posts.map((p) => <PostCard key={p.id} post={p} />)}
        </div>
      )}
    </div>
  );
}
