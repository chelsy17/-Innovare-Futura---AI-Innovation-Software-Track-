import { useState, type CSSProperties, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import { ACCENTS, accentStyle } from '../../lib/design';
import type { AccentHex } from '../../lib/types';
import { useMe } from '../../features/useMe';
import { useToast } from '../../app/ToastContext';
import { Avatar } from '../../components/Avatar';
import { RouteBullet } from '../../components/RouteBullet';
import { BadgeArt, makeWelcomeOrbitBadge } from '../../components/BadgeArt';
import { Button } from '../../components/Button';
import { Tabs } from '../../components/Tabs';
import { Panel, ErrorPanel } from '../../components/Panel';
import { EmptyState } from '../../components/EmptyState';
import { Skeleton } from '../../components/Skeleton';
import { TextArea } from '../../components/TextField';
import { StudentCard } from '../../components/StudentCard';
import { WallNote } from '../../components/WallNote';
import { PostCard } from '../../components/PostCard';
import { ImageUpload } from '../../components/ImageUpload';
import { IconAward, IconBookmark, IconCalendar, IconCheck, IconEdit, IconLock, IconMessage, IconUserPlus, IconUsers } from '../../components/Icons';
import styles from './Profile.module.css';

type ProfileTab = 'wall' | 'badges' | 'posts' | 'events' | 'spaces';

export function Profile() {
  const { username = 'me' } = useParams();
  const { data: me } = useMe();
  const qc = useQueryClient();
  const { pushToast } = useToast();

  const [tab, setTab] = useState<ProfileTab>('wall');
  const [noteBody, setNoteBody] = useState('');
  const [noteColor, setNoteColor] = useState<AccentHex | null>(null);
  const [noteErr, setNoteErr] = useState<string | null>(null);

  const profileQ = useQuery({ queryKey: qk.profile(username), queryFn: () => api.users.profile(username) });
  const cardQ = useQuery({ queryKey: qk.card(username), queryFn: () => api.users.card(username), enabled: !!profileQ.data && !profileQ.data.restricted });
  const notesQ = useQuery({ queryKey: qk.notes(username), queryFn: () => api.notes.list(username), enabled: !!profileQ.data && !profileQ.data.restricted && tab === 'wall' });
  const badgesQ = useQuery({ queryKey: qk.userBadges(username), queryFn: () => api.users.badges(username), enabled: !!profileQ.data && !profileQ.data.restricted && tab === 'badges' });
  const postsQ = useQuery({ queryKey: qk.userPosts(username), queryFn: () => api.users.posts(username), enabled: !!profileQ.data && !profileQ.data.restricted && tab === 'posts' });
  const eventsQ = useQuery({ queryKey: qk.userEvents(username), queryFn: () => api.users.eventsAttended(username), enabled: !!profileQ.data && !profileQ.data.restricted && tab === 'events' });
  const spacesQ = useQuery({ queryKey: qk.userSpaces(username), queryFn: () => api.users.spaces(username), enabled: !!profileQ.data && !profileQ.data.restricted && tab === 'spaces' });

  const updateMediaMut = useMutation({
    mutationFn: (patch: { avatarUrl?: string | null; bannerUrl?: string | null }) => api.users.updateMe(patch),
    onSuccess: (updated) => {
      qc.setQueryData(qk.me, updated);
      qc.invalidateQueries({ queryKey: ['user', updated.username] });
      pushToast({ kind: 'info', message: 'Profile image updated!' });
    },
  });

  const connectMut = useMutation({
    mutationFn: () => api.connections.request(username),
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.profile(username) }); qc.invalidateQueries({ queryKey: qk.connections }); },
  });
  const saveCardMut = useMutation({
    mutationFn: async (saved: boolean) => {
      if (saved) await api.cards.unsave(username);
      else await api.cards.save(username);
    },
    onSuccess: () => { qc.invalidateQueries({ queryKey: qk.profile(username) }); qc.invalidateQueries({ queryKey: qk.deck }); },
  });
  const addNoteMut = useMutation({
    mutationFn: () => api.notes.create(username, { body: noteBody.trim(), color: noteColor }),
    onSuccess: () => { setNoteBody(''); setNoteErr(null); qc.invalidateQueries({ queryKey: qk.notes(username) }); },
    onError: (e) => setNoteErr(errorMessage(e)),
  });
  const approveNote = useMutation({ mutationFn: api.notes.approve, onSuccess: () => qc.invalidateQueries({ queryKey: qk.notes(username) }) });
  const hideNote = useMutation({ mutationFn: api.notes.hide, onSuccess: () => qc.invalidateQueries({ queryKey: qk.notes(username) }) });
  const pinNote = useMutation({ mutationFn: ({ id, pinned }: { id: string; pinned: boolean }) => api.notes.setPinned(id, pinned), onSuccess: () => qc.invalidateQueries({ queryKey: qk.notes(username) }) });
  const delNote = useMutation({ mutationFn: api.notes.remove, onSuccess: () => qc.invalidateQueries({ queryKey: qk.notes(username) }) });

  if (profileQ.isLoading) return <div style={{ display: 'grid', gap: 16 }}><Skeleton height="12rem" /><Skeleton height="14rem" /></div>;
  if (profileQ.isError || !profileQ.data) return <ErrorPanel message={errorMessage(profileQ.error)} />;

  const profile = profileQ.data;
  if (profile.restricted) {
    return (
      <Panel heavy className={styles.restricted}>
        <Avatar src={profile.user.avatarUrl} name={profile.user.displayName} accent={profile.user.accent} size="lg" />
        <h1 className="sign">{profile.user.displayName}</h1>
        <p style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: 6 }}>
          <IconLock size={15} /> Profile visible to {profile.reason.toLowerCase()} only.
        </p>
        {profile.relationship.connection === 'NONE' && (
          <Button variant="accent" onClick={() => connectMut.mutate()}><IconUserPlus size={15} /> Connect</Button>
        )}
      </Panel>
    );
  }

  const isSelf = profile.relationship.connection === 'SELF' || me?.username === profile.user.username;
  const welcomeBadge = makeWelcomeOrbitBadge(profile.memberSince);
  const pinnedList = [welcomeBadge, ...profile.pinnedBadges.filter((b) => b.badge.slug !== 'welcome-orbit')].slice(0, 6);
  const allBadges = [welcomeBadge, ...(badgesQ.data ?? []).filter((b) => b.badge.slug !== 'welcome-orbit')];

  function onNoteSubmit(e: FormEvent) {
    e.preventDefault();
    if (noteBody.trim()) addNoteMut.mutate();
  }

  return (
    <div
      className={styles.page}
      data-theme={profile.theme.preset}
      data-pattern={profile.theme.pattern}
      style={accentStyle(profile.theme.accent) as CSSProperties}
    >
      {/* Banner with quick upload for profile owner */}
      <div className={styles.banner}>
        {profile.bannerUrl ? <img src={profile.bannerUrl} alt="" className={styles.bannerImg} /> : <div className={styles.bannerGrad} />}
        {isSelf && (
          <div className={styles.bannerUpload}>
            <ImageUpload label="Change banner" onUploaded={(img) => updateMediaMut.mutate({ bannerUrl: img.url })} />
          </div>
        )}
      </div>

      <div className={styles.hero}>
        <div className={styles.heroLeft}>
          <div className={styles.avatarShift}>
            <Avatar src={profile.user.avatarUrl} name={profile.user.displayName} accent={profile.theme.accent} size="xl" />
            {isSelf && (
              <div style={{ marginTop: 8 }}>
                <ImageUpload label="Photo" onUploaded={(img) => updateMediaMut.mutate({ avatarUrl: img.url })} />
              </div>
            )}
          </div>
          <div className={styles.heroInfo}>
            <div className={styles.nameLine}>
              <h1 className={`sign ${styles.name}`}>{profile.user.displayName}</h1>
              {profile.user.pronouns && <span className={styles.pronouns}>{profile.user.pronouns}</span>}
              {profile.user.campus && <RouteBullet campus={profile.user.campus} size="sm" showName />}
            </div>
            <div className={styles.subMeta}>
              <span className="mono">@{profile.user.username}</span>
              {profile.major && <span>· {profile.major}</span>}
              {profile.classYear && <span className="mono">· &apos;{String(profile.classYear).slice(-2)}</span>}
              <span>· {profile.counts.connections} Connections</span>
            </div>
            {profile.bio && <p className={styles.bio}>{profile.bio}</p>}
            {profile.interests.length > 0 && (
              <div className={styles.chips}>
                {profile.interests.map((t) => <span key={t} className={styles.chip}>#{t}</span>)}
              </div>
            )}
          </div>
        </div>

        <div className={styles.heroActions}>
          {isSelf ? (
            <Link to="/settings"><Button variant="accent" size="sm"><IconEdit size={14} /> Customize Theme &amp; Bio</Button></Link>
          ) : (
            <>
              <Button variant="accent" size="sm" disabled={profile.relationship.connection !== 'NONE'} onClick={() => connectMut.mutate()}>
                {profile.relationship.connection === 'CONNECTED' ? <><IconCheck size={14} /> Connected</> : <><IconUserPlus size={14} /> Connect</>}
              </Button>
              <Button variant="secondary" size="sm" onClick={() => saveCardMut.mutate(profile.relationship.saved)}>
                <IconBookmark size={14} /> {profile.relationship.saved ? 'In Deck' : 'Save Pass'}
              </Button>
            </>
          )}
        </div>
      </div>

      {/* Earned Badges Showcase */}
      <section className={styles.badgeShelf}>
        <div className={styles.shelfHead}>
          <span className="caps"><IconAward size={14} /> Earned Badges &amp; Milestones ({profile.counts.badges + 1})</span>
          {isSelf && <Link to="/me/badges" className={styles.shelfLink}>Manage Pins →</Link>}
        </div>
        <div className={styles.shelfRow}>
          {pinnedList.map((ub) => (
            <Link key={ub.badge.id} to={`/badges/${ub.badge.slug}`} className={styles.shelfItem} title={ub.badge.description}>
              <BadgeArt art={ub.badge.art} size={64} title={ub.badge.name} />
              <span className={styles.shelfName}>{ub.badge.name}</span>
            </Link>
          ))}
        </div>
      </section>

      {/* Main Content + Properly Sized Student Card Sidebar */}
      <div className={styles.bodyGrid}>
        <div className={styles.mainCol}>
          <Tabs<ProfileTab>
            ariaLabel="Profile sections"
            value={tab}
            onChange={setTab}
            items={[
              { value: 'wall', label: 'Wall Notes' },
              { value: 'badges', label: 'All Badges', count: profile.counts.badges + 1 },
              { value: 'posts', label: 'Posts' },
              { value: 'events', label: 'Events', count: profile.counts.eventsAttended },
              { value: 'spaces', label: 'Stations', count: profile.counts.spaces },
            ]}
          />

          <div style={{ marginTop: 18 }}>
            {tab === 'wall' && (
              <div id="wall" className={styles.stack}>
                {profile.canLeaveNote ? (
                  <Panel inset>
                    <form onSubmit={onNoteSubmit} className={styles.stack}>
                      <TextArea label="Leave a Wall Note" value={noteBody} onChange={(e) => setNoteBody(e.target.value)} maxLength={280} currentLength={noteBody.length} placeholder="Drop a note on their orbit wall…" error={noteErr ?? undefined} />
                      <div className={styles.noteBar}>
                        <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                          <span className="caps">Glow:</span>
                          {ACCENTS.map((a) => (
                            <button key={a.hex} type="button" className={`${styles.dot} ${noteColor === a.hex ? styles.dotActive : ''}`} style={{ background: a.hex }} onClick={() => setNoteColor(a.hex)} aria-label={a.name} />
                          ))}
                        </div>
                        <Button type="submit" variant="accent" size="sm" disabled={addNoteMut.isPending || !noteBody.trim()}>
                          <IconMessage size={14} /> Post Note
                        </Button>
                      </div>
                    </form>
                  </Panel>
                ) : (
                  <Panel inset><p style={{ fontSize: 13, color: 'var(--text-muted)' }}>Wall notes are restricted on this profile.</p></Panel>
                )}

                {notesQ.isLoading ? <Skeleton height="8rem" /> : !notesQ.data?.length ? (
                  <EmptyState title="No Wall Notes Yet" body="Be the first student to leave a note." />
                ) : (
                  <div className={styles.noteGrid}>
                    {notesQ.data.map((n) => (
                      <WallNote key={n.id} note={n} onApprove={(id) => approveNote.mutate(id)} onHide={(id) => hideNote.mutate(id)} onTogglePin={(id, pinned) => pinNote.mutate({ id, pinned })} onDelete={(id) => delNote.mutate(id)} />
                    ))}
                  </div>
                )}
              </div>
            )}

            {tab === 'badges' && (
              <div className={styles.badgeGrid}>
                {allBadges.map((ub) => (
                  <Panel key={ub.badge.id} inset className={styles.badgeTile}>
                    <BadgeArt art={ub.badge.art} size={72} title={ub.badge.name} />
                    <div className="sign" style={{ fontSize: 14 }}>{ub.badge.name}</div>
                    <p style={{ fontSize: 12, color: 'var(--text-muted)' }}>{ub.badge.description}</p>
                  </Panel>
                ))}
              </div>
            )}

            {tab === 'posts' && (
              <div className={styles.stack}>
                {(postsQ.data?.items ?? []).length === 0 ? <EmptyState title="No Profile Posts" body="Nothing broadcast yet." /> : postsQ.data!.items.map((p) => <PostCard key={p.id} post={p} />)}
              </div>
            )}

            {tab === 'events' && (
              <div className={styles.stack}>
                {(eventsQ.data ?? []).length === 0 ? <EmptyState title="No Events Attended" body="Check in at campus events to build your Campus Passport." /> : eventsQ.data!.map((ev) => (
                  <Panel key={ev.event.id} inset className={styles.rowItem}>
                    <IconCalendar size={18} />
                    <div>
                      <div className="sign" style={{ fontSize: 14 }}>{ev.event.title}</div>
                      <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{ev.space.name} · {new Date(ev.checkedInAt).toLocaleDateString()}</div>
                    </div>
                  </Panel>
                ))}
              </div>
            )}

            {tab === 'spaces' && (
              <div className={styles.stack}>
                {(spacesQ.data ?? []).length === 0 ? <EmptyState title="No Stations Joined" body="Follow pages or join groups and forums." /> : spacesQ.data!.map((sp) => (
                  <Link key={sp.space.id} to={`/s/${sp.space.slug}`}>
                    <Panel inset className={styles.rowItem}>
                      <IconUsers size={18} />
                      <div>
                        <div className="sign" style={{ fontSize: 14 }}>{sp.space.name}</div>
                        <div className="mono" style={{ fontSize: 11, color: 'var(--text-muted)' }}>{sp.role}</div>
                      </div>
                    </Panel>
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>

        <aside className={styles.sideCol}>
          {cardQ.data && <StudentCard card={cardQ.data} />}
        </aside>
      </div>
    </div>
  );
}
