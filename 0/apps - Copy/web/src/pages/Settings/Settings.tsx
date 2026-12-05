import { useEffect, useState, type FormEvent } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../../lib/api';
import type { Theme, Visibility, WallPolicy } from '../../lib/types';
import { useMe } from '../../features/useMe';
import { useToast } from '../../app/ToastContext';
import { Panel, ErrorPanel } from '../../components/Panel';
import { TextField, TextArea } from '../../components/TextField';
import { Button } from '../../components/Button';
import { Avatar } from '../../components/Avatar';
import { ImageUpload } from '../../components/ImageUpload';
import { ThemePicker } from '../../components/ThemePicker';
import { BadgeArt, makeWelcomeOrbitBadge } from '../../components/BadgeArt';
import { Skeleton } from '../../components/Skeleton';
import styles from './Settings.module.css';

export function Settings() {
  const { data: me, isLoading } = useMe();
  const qc = useQueryClient();
  const { pushToast } = useToast();

  const [displayName, setDisplayName] = useState('');
  const [pronouns, setPronouns] = useState('');
  const [bio, setBio] = useState('');
  const [major, setMajor] = useState('');
  const [classYear, setClassYear] = useState('');
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [bannerUrl, setBannerUrl] = useState<string | null>(null);
  const [visibility, setVisibility] = useState<Visibility>('CUNY');
  const [wallPolicy, setWallPolicy] = useState<WallPolicy>('OPEN');
  const [theme, setTheme] = useState<Theme>({ preset: 'subway', accent: '#1C3FAA', pattern: 'stars' });
  const [pinnedIds, setPinnedIds] = useState<string[]>([]);

  const badgesQ = useQuery({ queryKey: qk.userBadges(me?.username ?? 'me'), queryFn: () => api.users.badges(me!.username), enabled: !!me });

  useEffect(() => {
    if (!me) return;
    setDisplayName(me.displayName);
    setPronouns(me.pronouns ?? '');
    setBio(me.bio ?? '');
    setMajor(me.major ?? '');
    setClassYear(me.classYear ? String(me.classYear) : '');
    setAvatarUrl(me.avatarUrl);
    setBannerUrl(me.bannerUrl);
    setVisibility(me.visibility);
    setWallPolicy(me.wallPolicy);
    setTheme(me.theme);
  }, [me]);

  useEffect(() => {
    if (!badgesQ.data) return;
    setPinnedIds(badgesQ.data.filter((b) => b.pinned).sort((a, b) => (a.pinOrder ?? 99) - (b.pinOrder ?? 99)).map((b) => b.badge.id));
  }, [badgesQ.data]);

  const saveProfile = useMutation({
    mutationFn: () =>
      api.users.updateMe({
        displayName: displayName.trim(),
        pronouns: pronouns.trim() || null,
        bio: bio.trim() || null,
        major: major.trim() || null,
        classYear: classYear ? Number(classYear) : null,
        avatarUrl,
        bannerUrl,
        visibility,
        wallPolicy,
        theme,
      }),
    onSuccess: (u) => {
      qc.setQueryData(qk.me, u);
      qc.invalidateQueries({ queryKey: ['user', u.username] });
      pushToast({ kind: 'info', message: 'Profile, images & theme updated!' });
    },
  });

  const savePins = useMutation({
    mutationFn: () => api.users.setPinnedBadges(pinnedIds),
    onSuccess: () => {
      if (!me) return;
      qc.invalidateQueries({ queryKey: qk.userBadges(me.username) });
      qc.invalidateQueries({ queryKey: qk.profile(me.username) });
      pushToast({ kind: 'info', message: 'Badge pins saved!' });
    },
  });

  if (isLoading || !me) return <Skeleton height="16rem" />;

  const togglePin = (id: string) =>
    setPinnedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : prev.length >= 6 ? prev : [...prev, id]));

  const welcome = makeWelcomeOrbitBadge(me.memberSince);

  return (
    <div className={styles.wrap}>
      <h1 className="sign" style={{ fontSize: 'var(--text-2xl)' }}>Theme, Profile &amp; Badges</h1>

      <form className={styles.wrap} onSubmit={(e: FormEvent) => { e.preventDefault(); saveProfile.mutate(); }}>
        <Panel heavy>
          <h2 className="sign" style={{ marginBottom: 14 }}>Profile Photo &amp; Banner</h2>
          <div className={styles.mediaGrid}>
            <div className={styles.mediaBlock}>
              <span className="caps">Profile Picture</span>
              <div style={{ display: 'flex', alignItems: 'center', gap: 14, marginTop: 8 }}>
                <Avatar src={avatarUrl} name={displayName || me.displayName} accent={theme.accent} size="xl" />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <ImageUpload label="Upload profile photo" onUploaded={(img) => setAvatarUrl(img.url)} />
                  {avatarUrl && <Button variant="quiet" size="sm" onClick={() => setAvatarUrl(null)}>Remove photo</Button>}
                </div>
              </div>
            </div>

            <div className={styles.mediaBlock}>
              <span className="caps">Profile Banner (3:1)</span>
              <div className={styles.bannerPreview}>
                {bannerUrl ? <img src={bannerUrl} alt="Banner preview" className={styles.bannerImg} /> : <span className="caps">No banner uploaded</span>}
              </div>
              <div style={{ display: 'flex', gap: 8, marginTop: 8 }}>
                <ImageUpload label="Upload banner" onUploaded={(img) => setBannerUrl(img.url)} />
                {bannerUrl && <Button variant="quiet" size="sm" onClick={() => setBannerUrl(null)}>Remove banner</Button>}
              </div>
            </div>
          </div>
        </Panel>

        <Panel heavy>
          <h2 className="sign" style={{ marginBottom: 14 }}>Profile Theme &amp; Live Preview</h2>
          <ThemePicker value={theme} onChange={setTheme} sampleName={displayName || me.displayName} />
        </Panel>

        <Panel>
          <h2 className="sign" style={{ marginBottom: 14 }}>Identity &amp; Privacy</h2>
          <div className={styles.grid2}>
            <TextField label="Display Name" value={displayName} onChange={(e) => setDisplayName(e.target.value)} required />
            <TextField label="Pronouns" value={pronouns} onChange={(e) => setPronouns(e.target.value)} />
            <TextField label="Major" value={major} onChange={(e) => setMajor(e.target.value)} />
            <TextField label="Class Year" type="number" value={classYear} onChange={(e) => setClassYear(e.target.value)} />
          </div>
          <div style={{ marginTop: 14 }}>
            <TextArea label="Bio" value={bio} onChange={(e) => setBio(e.target.value)} maxLength={240} currentLength={bio.length} />
          </div>
          <div className={styles.grid2} style={{ marginTop: 14 }}>
            <label className={styles.selWrap}>
              <span className="caps">Profile Visibility</span>
              <select value={visibility} onChange={(e) => setVisibility(e.target.value as Visibility)} className={styles.sel}>
                <option value="CUNY">All of CUNY</option>
                <option value="CAMPUS">My Campus Only</option>
                <option value="CONNECTIONS">Connections Only</option>
              </select>
            </label>
            <label className={styles.selWrap}>
              <span className="caps">Wall Notes Policy</span>
              <select value={wallPolicy} onChange={(e) => setWallPolicy(e.target.value as WallPolicy)} className={styles.sel}>
                <option value="OPEN">Open to everyone</option>
                <option value="APPROVAL">Require approval</option>
                <option value="OFF">Turned off</option>
              </select>
            </label>
          </div>
          {saveProfile.isError && <div style={{ marginTop: 12 }}><ErrorPanel message={errorMessage(saveProfile.error)} /></div>}
          <div style={{ marginTop: 16 }}>
            <Button type="submit" variant="accent" disabled={saveProfile.isPending}>
              {saveProfile.isPending ? 'Saving…' : 'Save Changes'}
            </Button>
          </div>
        </Panel>
      </form>

      <Panel>
        <div className={styles.pinHead}>
          <h2 className="sign">Badge Showcase &amp; Pins ({pinnedIds.length}/6)</h2>
          <Button variant="accent" size="sm" onClick={() => savePins.mutate()} disabled={savePins.isPending}>Save Pins</Button>
        </div>
        <div className={styles.pinGrid}>
          <div className={`${styles.pinCard} ${styles.pinActive}`}>
            <span className={styles.pinTag}>AUTO</span>
            <BadgeArt art={welcome.badge.art} size={64} />
            <span style={{ fontSize: 12, fontWeight: 600 }}>{welcome.badge.name}</span>
          </div>
          {(badgesQ.data ?? []).map((ub) => {
            const idx = pinnedIds.indexOf(ub.badge.id);
            return (
              <button key={ub.badge.id} type="button" className={`${styles.pinCard} ${idx >= 0 ? styles.pinActive : ''}`} onClick={() => togglePin(ub.badge.id)}>
                {idx >= 0 && <span className={styles.pinTag}>#{idx + 1}</span>}
                <BadgeArt art={ub.badge.art} size={64} />
                <span style={{ fontSize: 12, fontWeight: 600 }}>{ub.badge.name}</span>
              </button>
            );
          })}
        </div>
      </Panel>
    </div>
  );
}
