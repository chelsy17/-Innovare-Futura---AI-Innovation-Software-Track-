import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { MemberRole, MemberStatus, SpaceMember } from '../../lib/types';
import { Panel } from '../../components/Panel';
import { Tabs } from '../../components/Tabs';
import { Avatar } from '../../components/Avatar';
import { Button } from '../../components/Button';
import { useMe } from '../../features/useMe';
import { useToast } from '../../app/ToastContext';
import styles from './Spaces.module.css';

/** Same ranking as the API (apps/api/src/modules/spaces/access.ts): lower number = more power. */
const RANK: Record<MemberRole, number> = { OWNER: 0, ADMIN: 1, EDITOR: 2, MODERATOR: 2, MEMBER: 3, FOLLOWER: 3 };

const ROLE_INFO: Record<MemberRole, { label: string; help: string }> = {
  OWNER: { label: 'Owner', help: 'Full control, including settings and roles' },
  ADMIN: { label: 'Admin', help: 'Changes roles, creates events, moderates' },
  EDITOR: { label: 'Editor', help: 'Posts for the club and creates events' },
  MODERATOR: { label: 'Moderator', help: 'Approves and removes members, creates events' },
  MEMBER: { label: 'Member', help: 'Posts in the group' },
  FOLLOWER: { label: 'Follower', help: 'Sees updates' },
};

const PAGE_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'EDITOR', 'FOLLOWER'];
const GROUP_ROLES: MemberRole[] = ['OWNER', 'ADMIN', 'MODERATOR', 'MEMBER'];

export function SpaceMembers() {
  const { slug = '' } = useParams();
  const qc = useQueryClient();
  const { pushToast } = useToast();
  const { data: me } = useMe();
  const [status, setStatus] = useState<MemberStatus>('ACTIVE');
  const [username, setUsername] = useState('');
  const [newRole, setNewRole] = useState<MemberRole | ''>('');

  const spaceQ = useQuery({ queryKey: qk.space(slug), queryFn: () => api.spaces.get(slug) });
  const membersQ = useQuery({ queryKey: qk.spaceMembers(slug, status), queryFn: () => api.spaces.members(slug, status) });

  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['space', slug, 'members'] });
    qc.invalidateQueries({ queryKey: qk.space(slug) });
  };
  const onError = (err: unknown) => pushToast({ kind: 'error', message: errorMessage(err) });

  const approveMut = useMutation({ mutationFn: (userId: string) => api.spaces.approveMember(slug, userId), onSuccess: refresh, onError });
  const removeMut = useMutation({ mutationFn: (userId: string) => api.spaces.removeMember(slug, userId), onSuccess: refresh, onError });
  const roleMut = useMutation({
    mutationFn: ({ userId, role }: { userId: string; role: MemberRole }) => api.spaces.setMemberRole(slug, userId, role),
    onSuccess: (m) => {
      refresh();
      pushToast({ kind: 'info', message: `${m.user.displayName} is now ${ROLE_INFO[m.role].label}.` });
    },
    onError,
  });
  const addMut = useMutation({
    mutationFn: () => api.spaces.addMember(slug, username.trim().replace(/^@/, ''), (newRole || undefined) as Exclude<MemberRole, 'OWNER'> | undefined),
    onSuccess: (m) => {
      refresh();
      setUsername('');
      setNewRole('');
      pushToast({ kind: 'info', message: `Added ${m.user.displayName} as ${ROLE_INFO[m.role].label}.` });
    },
    onError,
  });

  const space = spaceQ.data;
  const canMod = !!space?.permissions.canModerate;
  const canManage = !!space?.permissions.canManage;
  const isSiteAdmin = me?.role === 'ADMIN';
  const myRank = isSiteAdmin ? -1 : space?.membership ? RANK[space.membership.role] : 99;
  const roles = space?.type === 'PAGE' ? PAGE_ROLES : GROUP_ROLES;
  const grantable = roles.filter((r) => RANK[r] >= myRank);
  const eventRoles = roles.filter((r) => (space?.type === 'PAGE' ? r !== 'FOLLOWER' : r !== 'MEMBER')).map((r) => ROLE_INFO[r].label);

  const canEdit = (m: SpaceMember) => canManage && m.user.id !== me?.id && (isSiteAdmin || RANK[m.role] > myRank);
  const canRemove = (m: SpaceMember) => canMod && m.user.id !== me?.id && (isSiteAdmin || RANK[m.role] > myRank);

  function onAdd(e: FormEvent) {
    e.preventDefault();
    if (username.trim()) addMut.mutate();
  }

  return (
    <div className={styles.wrap}>
      <div className={styles.head}>
        <h1 className="sign">Members · {space?.name ?? slug}</h1>
        <Link to={`/s/${slug}`}><Button variant="secondary" size="sm">Back to Station</Button></Link>
      </div>

      {canManage && space && !space.forumMode && (
        <p className={styles.sub}>
          Who can create events here: {eventRoles.join(', ')}. Change someone's role below to let them create events.
        </p>
      )}

      {canMod && (
        <Panel>
          <form onSubmit={onAdd} style={{ display: 'flex', flexWrap: 'wrap', gap: 8, alignItems: 'center' }}>
            <input
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="Add by username, e.g. dev"
              aria-label="Username to add"
              style={{ flex: '1 1 14rem', padding: '9px 12px', borderRadius: 10, border: 'var(--border-heavy)', background: 'var(--bg)', color: 'var(--text)' }}
            />
            {canManage && (
              <select
                value={newRole}
                onChange={(e) => setNewRole(e.target.value as MemberRole | '')}
                aria-label="Role for the new member"
                style={{ padding: '9px 10px', borderRadius: 10, border: 'var(--border-heavy)', background: 'var(--bg)', color: 'var(--text)' }}
              >
                <option value="">{space?.type === 'PAGE' ? 'Follower' : 'Member'} (default)</option>
                {grantable
                  .filter((r) => r !== 'OWNER' && r !== 'MEMBER' && r !== 'FOLLOWER')
                  .map((r) => (
                    <option key={r} value={r}>{ROLE_INFO[r].label}</option>
                  ))}
              </select>
            )}
            <Button type="submit" variant="primary" size="sm" disabled={!username.trim() || addMut.isPending}>Add</Button>
          </form>
        </Panel>
      )}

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
                <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>
                  @{m.user.username} · {ROLE_INFO[m.role].label}
                  {m.user.id === me?.id ? ' (you)' : ''}
                </div>
              </div>
            </div>
            {canMod && status === 'PENDING' && (
              <div style={{ display: 'flex', gap: 8 }}>
                <Button variant="accent" size="sm" onClick={() => approveMut.mutate(m.user.id)}>Approve</Button>
                <Button variant="danger" size="sm" onClick={() => removeMut.mutate(m.user.id)}>Decline</Button>
              </div>
            )}
            {status === 'ACTIVE' && (canEdit(m) || canRemove(m)) && (
              <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                {canEdit(m) && (
                  <select
                    value={m.role}
                    disabled={roleMut.isPending}
                    onChange={(e) => roleMut.mutate({ userId: m.user.id, role: e.target.value as MemberRole })}
                    aria-label={`Role for ${m.user.displayName}`}
                    title={ROLE_INFO[m.role].help}
                    style={{ padding: '7px 10px', borderRadius: 10, border: 'var(--border-heavy)', background: 'var(--surface)', color: 'var(--text)' }}
                  >
                    {grantable.map((r) => (
                      <option key={r} value={r}>{ROLE_INFO[r].label}: {ROLE_INFO[r].help}</option>
                    ))}
                  </select>
                )}
                {canRemove(m) && (
                  <Button
                    variant="quiet"
                    size="sm"
                    onClick={() => {
                      if (window.confirm(`Remove ${m.user.displayName} from ${space?.name}?`)) removeMut.mutate(m.user.id);
                    }}
                  >
                    Remove
                  </Button>
                )}
              </div>
            )}
          </Panel>
        ))}
      </div>
    </div>
  );
}
