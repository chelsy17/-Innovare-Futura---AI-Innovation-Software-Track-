import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { StudentCard } from '../../components/StudentCard';
import { Panel, ErrorPanel } from '../../components/Panel';
import { Button } from '../../components/Button';
import { Avatar } from '../../components/Avatar';
import { Skeleton } from '../../components/Skeleton';
import { EmptyState } from '../../components/EmptyState';

export function Meet() {
  const [major, setMajor] = useState('');
  const [interest, setInterest] = useState('');
  const q = useQuery({
    queryKey: qk.discover({ major: major || undefined, interest: interest || undefined }),
    queryFn: () => api.cards.discover({ major: major || undefined, interest: interest || undefined }),
  });

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 18 }}>
      <div style={{ display: 'flex', flexWrap: 'wrap', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
        <div>
          <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Meet Riders Across CUNY</h1>
          <p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Flip any orbital pass to scan their QR and connect instantly.</p>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <Link to="/deck"><Button variant="secondary" size="sm">My Card Deck</Button></Link>
          <Link to="/connections"><Button variant="accent" size="sm">Connections</Button></Link>
        </div>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10 }}>
        <input placeholder="Filter by major…" value={major} onChange={(e) => setMajor(e.target.value)} style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--surface)', border: 'var(--border)', color: 'var(--text)' }} />
        <input placeholder="Filter by interest…" value={interest} onChange={(e) => setInterest(e.target.value)} style={{ padding: '8px 12px', borderRadius: 10, background: 'var(--surface)', border: 'var(--border)', color: 'var(--text)' }} />
      </div>

      {q.isLoading ? <Skeleton height="14rem" /> : q.isError ? <ErrorPanel message={errorMessage(q.error)} /> : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(21rem, 1fr))', gap: 20 }}>
          {(q.data?.items ?? []).map((card) => (
            <div key={card.user.id} style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              <StudentCard card={card} />
              <Link to={`/u/${card.user.username}`} style={{ fontSize: 12, color: 'var(--accent)', fontWeight: 600 }}>View full profile →</Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function CardDeck() {
  const deckQ = useQuery({ queryKey: qk.deck, queryFn: api.cards.deck });
  if (deckQ.isLoading) return <Skeleton height="12rem" />;
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>My Card Deck</h1>
      {!deckQ.data?.length ? (
        <EmptyState title="Deck is Empty" body="Save student passes from profiles or Meet Riders to collect them here." />
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(21rem, 1fr))', gap: 20 }}>
          {deckQ.data.map((d) => (
            <div key={d.card.user.id}>
              <StudentCard card={d.card} />
              {d.metAt && <p style={{ fontSize: 12, color: 'var(--text-muted)', marginTop: 6 }}>Met at {d.metAt.title}</p>}
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function Connections() {
  const qc = useQueryClient();
  const q = useQuery({ queryKey: qk.connections, queryFn: api.connections.overview });
  const acceptMut = useMutation({ mutationFn: api.connections.accept, onSuccess: () => qc.invalidateQueries({ queryKey: qk.connections }) });
  const declineMut = useMutation({ mutationFn: api.connections.decline, onSuccess: () => qc.invalidateQueries({ queryKey: qk.connections }) });

  if (q.isLoading) return <Skeleton height="12rem" />;
  if (q.isError || !q.data) return <ErrorPanel message={errorMessage(q.error)} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Connections &amp; Requests</h1>
      {q.data.incoming.length > 0 && (
        <Panel>
          <h2 className="sign" style={{ marginBottom: 12 }}>Incoming Requests ({q.data.incoming.length})</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
            {q.data.incoming.map((c) => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <Avatar src={c.user.avatarUrl} name={c.user.displayName} accent={c.user.accent} size="sm" />
                  <Link to={`/u/${c.user.username}`} style={{ fontWeight: 600 }}>{c.user.displayName}</Link>
                </div>
                <div style={{ display: 'flex', gap: 8 }}>
                  <Button variant="accent" size="sm" onClick={() => acceptMut.mutate(c.id)}>Accept</Button>
                  <Button variant="secondary" size="sm" onClick={() => declineMut.mutate(c.id)}>Decline</Button>
                </div>
              </div>
            ))}
          </div>
        </Panel>
      )}
      <Panel>
        <h2 className="sign" style={{ marginBottom: 12 }}>Mutual Connections ({q.data.connections.length})</h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(15rem, 1fr))', gap: 10 }}>
          {q.data.connections.map((c) => (
            <Link key={c.id} to={`/u/${c.user.username}`} style={{ display: 'flex', alignItems: 'center', gap: 10, padding: 10, borderRadius: 10, background: 'var(--surface-2)', border: 'var(--border)' }}>
              <Avatar src={c.user.avatarUrl} name={c.user.displayName} accent={c.user.accent} size="sm" />
              <div>
                <div style={{ fontWeight: 600, fontSize: 13 }}>{c.user.displayName}</div>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>@{c.user.username}</div>
              </div>
            </Link>
          ))}
        </div>
      </Panel>
    </div>
  );
}

export function ConnectLanding() {
  const { username = '' } = useParams();
  const qc = useQueryClient();
  const cardQ = useQuery({ queryKey: qk.card(username), queryFn: () => api.users.card(username) });
  const reqMut = useMutation({ mutationFn: () => api.connections.request(username), onSuccess: () => qc.invalidateQueries({ queryKey: qk.card(username) }) });
  const saveMut = useMutation({ mutationFn: () => api.cards.save(username), onSuccess: () => qc.invalidateQueries({ queryKey: qk.deck }) });

  if (cardQ.isLoading) return <Skeleton height="14rem" />;
  if (cardQ.isError || !cardQ.data) return <ErrorPanel message={errorMessage(cardQ.error)} />;

  return (
    <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 16 }}>
      <h1 className="sign">QR Pass Scanned</h1>
      <StudentCard card={cardQ.data} />
      <div style={{ display: 'flex', gap: 10 }}>
        <Button variant="accent" onClick={() => reqMut.mutate()}>Connect Instantly</Button>
        <Button variant="secondary" onClick={() => saveMut.mutate()}>Save to Card Deck</Button>
      </div>
    </div>
  );
}
