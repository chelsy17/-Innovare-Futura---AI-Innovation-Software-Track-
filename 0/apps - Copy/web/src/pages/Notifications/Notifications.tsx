import { Link } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';

export function Notifications() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.notifications, queryFn: () => api.notifications.list() });
  const markAll = useMutation({
    mutationFn: () => api.notifications.markRead(),
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.notifications }); qc.invalidateQueries({ queryKey: qk.me }); },
  });

  if (q.isLoading) return <Skeleton height="12rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;

  return (
    <div style={{ maxWidth: '46rem', margin: '0 auto', display: 'flex', flexDirection: 'column', gap: 14 }}>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
        <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Notifications</h1>
        {q.data.unread > 0 && <Button variant="secondary" size="sm" onClick={() => markAll.mutate()}>Mark all read</Button>}
      </div>
      {!q.data.items.length ? (
        <EmptyState title="All Caught Up" body="No new orbital notifications." />
      ) : (
        q.data.items.map((n) => (
          <Link key={n.id} to={n.payload.link}>
            <Panel inset={!!n.readAt}>
              <div style={{ fontWeight: n.readAt ? 400 : 600, fontSize: 14 }}>{n.payload.message}</div>
              <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)', marginTop: 4 }}>{new Date(n.createdAt).toLocaleString()}</div>
            </Panel>
          </Link>
        ))
      )}
    </div>
  );
}
