import { useParams } from 'react-router-dom';
import { useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { BadgeArt, makeWelcomeOrbitBadge } from '../../components/BadgeArt';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Skeleton } from '../../components/Skeleton';

export function BadgeDetail() {
  const { id = '' } = useParams();
  const isWelcome = id === 'welcome-orbit';
  const q = useQuery({ queryKey: qk.badge(id), queryFn: () => api.badges.get(id), enabled: !isWelcome });

  if (isWelcome) {
    const b = makeWelcomeOrbitBadge(new Date().toISOString()).badge;
    return (
      <div style={{ maxWidth: '30rem', margin: '0 auto' }}>
        <Panel heavy>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: 16 }}>
            <BadgeArt art={b.art} size={120} />
            <h1 className="sign">{b.name}</h1>
            <p style={{ color: 'var(--text-2)' }}>{b.description}</p>
            <span className="caps">Earned automatically by every verified student</span>
          </div>
        </Panel>
      </div>
    );
  }

  if (q.isLoading) return <Skeleton height="14rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;

  return (
    <div style={{ maxWidth: '30rem', margin: '0 auto' }}>
      <Panel heavy>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', textAlign: 'center', gap: 14, padding: 16 }}>
          <BadgeArt art={q.data.art} size={120} />
          <h1 className="sign">{q.data.name}</h1>
          <p style={{ color: 'var(--text-2)', maxWidth: '36ch' }}>{q.data.description}</p>
          <span className="mono" style={{ fontSize: 12, color: 'var(--text-muted)' }}>
            {q.data.type} · Held by {q.data.holders} student{q.data.holders === 1 ? '' : 's'}
          </span>
        </div>
      </Panel>
    </div>
  );
}
