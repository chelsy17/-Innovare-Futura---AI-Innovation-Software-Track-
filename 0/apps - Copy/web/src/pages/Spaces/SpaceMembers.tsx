import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, qk } from '../../lib/api';
import type { MemberStatus } from '../../lib/types';
import { Panel } from '../../components/Panel';
import { Tabs } from '../../components/Tabs';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import styles from './Spaces.module.css';

export function SpaceMembers() {
  const { slug = '' } = useParams();
  const qc = useQueryClient();
  const [status, setStatus] = useState<MemberStatus>('ACTIVE');

  const spaceQ = useQuery({ queryKey: qk.space(slug), queryFn: () => api.spaces.get(slug) });
  const membersQ = useQuery({ queryKey: qk.spaceMembers(slug, status), queryFn: () => api.spaces.members(slug, status) });

  const approveMut = useMutation({
    mutationFn: (userId: string) => api.spaces.approveMember(slug, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['space', slug, 'members'] }),
  });
  const removeMut = useMutation({
    mutationFn: (userId: string) => api.spaces.removeMember(slug, userId),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['space', slug, 'members'] }),
  });

  const canMod = !!spaceQ.data?.permissions.canModerate;

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1 className="sign">Members · {spaceQ.data?.name ?? slug}</h1>
        <Link to={`/s/${slug}`}><Button variant="secondary" size="sm">Back to Station</Button></Link>
      </div>
      {canMod && (
        <Tabs<MemberStatus>
          ariaLabel="Member status"
          value={status}
          onChange={setStatus}
          items={[
            { value: 'ACTIVE', label: 'Active Members' },
            { value: 'PENDING', label: 'Join Requests' },
          ]}
        />
      )}
      <div className={styles.stack}>
        {(membersQ.data ?? []).map((m) => (
          <Panel key={m.user.id} className={styles.memberRow}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
              <Avatar src={m.user.avatarUrl} name={m.user.displayName} accent={m.user.accent} size="sm" />
              <div>
                <Link to={`/u/${m.user.username}`} style={{ fontWeight: 600 }}>{m.user.displayName}</Link>
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>@{m.user.username} · {m.role}</div>
              </div>
            </div>
            {canMod && status === 'PENDING' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="accent" size="sm" onClick={() => approveMut.mutate(m.user.id)}>Approve</Button>
                <Button variant="danger" size="sm" onClick={() => removeMut.mutate(m.user.id)}>Decline</Button>
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  );
}
