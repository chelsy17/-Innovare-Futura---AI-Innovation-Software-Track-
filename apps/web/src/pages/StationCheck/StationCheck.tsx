/**
 * Station Check: a single diagnostic page that proves the wiring works end to end.
 *   API + database health  →  api.health()
 *   Session cookie         →  api.auth.login / me / logout (through the Vite proxy)
 *   Data                   →  api.events.list({ when: 'today' }) on a departures board
 *   Real time              →  socket rooms: event:<id> live count, user:<id> badges/notifications
 *   Check-in               →  organizer rotating QR / code, attendee check-in, badge award
 *
 * It is also the landing page for event QR codes: /checkin/:eventId?t=<token>.
 * Gemini: leave this page in place as /station; build the real product screens separately.
 */
import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { QRCodeSVG } from 'qrcode.react';
import { api, errorMessage, qk } from '../../lib/api';
import { connectSocket, disconnectSocket, onBadgeEarned, onConnectionChange, onNotification, watchEvent } from '../../lib/socket';
import { accentStyle, campusLine, onAccent } from '../../lib/design';
import type { BadgeArt, CampusMini, CheckinInput, Event, Me, UserBadge } from '../../lib/types';
import { SplitFlap } from './SplitFlap';
import styles from './StationCheck.module.css';

const DEMO_RIDERS = [
  { key: 'maya', name: 'Maya', note: 'Hunter · organizer of the live event' },
  { key: 'dev', name: 'Dev', note: 'Baruch' },
  { key: 'amara', name: 'Amara', note: 'Queens College' },
  { key: 'leo', name: 'Leo', note: 'City Tech' },
];

type LogLine = { at: string; channel: string; text: string };

const clock = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false });

function boardStatus(e: Event): { label: string; tone: 'live' | 'soon' | 'ok' | 'off' } {
  if (e.status === 'CANCELLED') return { label: 'CANCELLED', tone: 'off' };
  if (e.status === 'ENDED') return { label: 'DEPARTED', tone: 'off' };
  if (e.status === 'LIVE') return { label: 'NOW', tone: 'live' };
  if (e.checkinWindow.isOpen) return { label: 'BOARDING', tone: 'soon' };
  return { label: 'ON TIME', tone: 'ok' };
}

export function StationCheck() {
  const qc = useQueryClient();
  const { eventId: routeEventId } = useParams();
  const [params] = useSearchParams();
  const tokenFromUrl = params.get('t') ?? '';

  // ─── Health and session ──────────────────────────────────────────
  const [latency, setLatency] = useState<number | null>(null);
  const health = useQuery({
    queryKey: qk.health,
    queryFn: async () => {
      const t = performance.now();
      const h = await api.health();
      setLatency(Math.round(performance.now() - t));
      return h;
    },
    refetchInterval: 15_000,
  });
  const me = useQuery({ queryKey: qk.me, queryFn: api.auth.me, retry: false });
  const signedIn = me.isSuccess;

  // ─── Socket ──────────────────────────────────────────────────────
  const [live, setLive] = useState(false);
  const [log, setLog] = useState<LogLine[]>([]);
  const [lastBadge, setLastBadge] = useState<UserBadge | null>(null);
  const push = useCallback((channel: string, text: string) => {
    setLog((l) => [{ at: new Date().toLocaleTimeString([], { hour12: false }), channel, text }, ...l].slice(0, 14));
  }, []);

  useEffect(() => onConnectionChange(setLive), []);
  useEffect(() => {
    if (!signedIn) {
      disconnectSocket();
      return;
    }
    connectSocket();
    const offN = onNotification((n) => push('notification:new', n.payload.message));
    const offB = onBadgeEarned((b) => {
      push('badge:earned', b.badge.name);
      setLastBadge(b);
    });
    return () => {
      offN();
      offB();
    };
  }, [signedIn, me.data?.id, push]);

  // ─── Departures ──────────────────────────────────────────────────
  const today = useQuery({
    queryKey: qk.events({ when: 'today' }),
    queryFn: () => api.events.list({ when: 'today' }),
    enabled: signedIn,
    refetchInterval: 60_000,
  });
  const [selectedId, setSelectedId] = useState<string | null>(routeEventId ?? null);
  useEffect(() => {
    if (routeEventId) setSelectedId(routeEventId);
  }, [routeEventId]);
  useEffect(() => {
    if (!selectedId && today.data?.length) setSelectedId((today.data.find((e) => e.status === 'LIVE') ?? today.data[0])!.id);
  }, [today.data, selectedId]);

  // ─── Selected event ──────────────────────────────────────────────
  const event = useQuery({
    queryKey: qk.event(selectedId ?? ''),
    queryFn: () => api.events.get(selectedId!),
    enabled: signedIn && !!selectedId,
  });
  const [liveCount, setLiveCount] = useState<number | null>(null);
  useEffect(() => {
    setLiveCount(null);
    if (!signedIn || !selectedId) return;
    return watchEvent(selectedId, (count) => {
      setLiveCount(count);
      push('event:checkin-count', `${count} checked in`);
    });
  }, [selectedId, signedIn, push]);

  const count = liveCount ?? event.data?.counts.checkins ?? 0;

  // ─── Auth actions ────────────────────────────────────────────────
  const afterAuth = (user: Me) => {
    qc.setQueryData(qk.me, user);
    qc.invalidateQueries({ predicate: (q) => q.queryKey[0] !== 'me' });
    push('session', `signed in as @${user.username}`);
  };
  const login = useMutation({ mutationFn: (v: { email: string; password: string }) => api.auth.login(v.email, v.password), onSuccess: afterAuth });
  const logout = useMutation({
    mutationFn: api.auth.logout,
    onSuccess: () => {
      qc.removeQueries({ predicate: (q) => q.queryKey[0] !== 'health' });
      qc.setQueryData(qk.me, undefined);
      qc.invalidateQueries({ queryKey: qk.me });
      setLastBadge(null);
      push('session', 'signed out');
    },
  });

  return (
    <div className={styles.page}>
      <section className={styles.intro}>
        <p className="caps">Diagnostics · Platform 0</p>
        <h1 className={`sign ${styles.title}`}>Station Check</h1>
        <p className={styles.lede}>
          If every lamp below is lit, the web app, API, database and live signals are connected. Sign in as a demo rider, pick a
          departure, and check in.
        </p>
      </section>

      <StatusStrip
        api={health.isSuccess}
        db={health.data?.db === 'up'}
        session={signedIn}
        live={live && signedIn}
        latency={latency}
        version={health.data?.version}
        apiError={health.isError}
      />

      <div className={styles.grid}>
        <section className={styles.boardWrap} aria-labelledby="departures">
          <div className={styles.board}>
            <header className={styles.boardHead}>
              <h2 id="departures" className="sign">
                Departures · Today
              </h2>
              <BoardClock />
            </header>
            {!signedIn && <p className={styles.boardEmpty}>Sign in to load today&rsquo;s events.</p>}
            {signedIn && today.isLoading && <p className={styles.boardEmpty}>Loading departures…</p>}
            {signedIn && today.isError && <p className={styles.boardEmpty}>{errorMessage(today.error)}</p>}
            {signedIn && today.data?.length === 0 && <p className={styles.boardEmpty}>No more departures today.</p>}
            {signedIn && !!today.data?.length && (
              <ol className={styles.rows}>
                {today.data.map((e) => {
                  const s = boardStatus(e);
                  const selected = e.id === selectedId;
                  return (
                    <li key={e.id}>
                      <button
                        type="button"
                        className={`${styles.row} ${selected ? styles.rowSelected : ''}`}
                        onClick={() => setSelectedId(e.id)}
                        aria-pressed={selected}
                      >
                        <span className={`mono ${styles.time}`}>
                          <SplitFlap value={clock(e.startsAt)} />
                        </span>
                        <Bullet campus={e.campus} />
                        <span className={styles.dest}>
                          <span className={styles.destTitle}>{e.title}</span>
                          <span className={styles.destVia}>
                            {e.space.name}
                            {e.location ? ` · ${e.location}` : ''}
                          </span>
                        </span>
                        <span className={`mono ${styles.status} ${styles[`tone_${s.tone}`]}`}>{s.label}</span>
                      </button>
                    </li>
                  );
                })}
              </ol>
            )}
          </div>
        </section>

        <aside className={styles.side}>
          {signedIn && me.data ? (
            <PassCard me={me.data} onLogout={() => logout.mutate()} pending={logout.isPending} />
          ) : (
            <LoginPanel onSubmit={(email, password) => login.mutate({ email, password })} pending={login.isPending} error={login.error} />
          )}
        </aside>
      </div>

      {signedIn && selectedId && (
        <CheckinPanel
          event={event.data}
          loading={event.isLoading}
          error={event.error}
          count={count}
          tokenFromUrl={tokenFromUrl}
          lastBadge={lastBadge}
          onCheckedIn={(n) => {
            setLiveCount(n);
            qc.invalidateQueries({ queryKey: qk.event(selectedId) });
            qc.invalidateQueries({ queryKey: ['events'] });
          }}
        />
      )}

      <section className={styles.logWrap} aria-labelledby="signal-log">
        <h2 id="signal-log" className="caps">
          Signal log
        </h2>
        {log.length === 0 ? (
          <p className={styles.logEmpty}>Socket events will appear here as they arrive.</p>
        ) : (
          <ol className={`mono ${styles.log}`} aria-live="polite">
            {log.map((l, i) => (
              <li key={`${l.at}-${i}`}>
                <span className={styles.logAt}>{l.at}</span>
                <span className={styles.logChannel}>{l.channel}</span>
                <span>{l.text}</span>
              </li>
            ))}
          </ol>
        )}
      </section>
    </div>
  );
}

// ─── Pieces ─────────────────────────────────────────────────────────────

function StatusStrip(props: { api: boolean; db: boolean; session: boolean; live: boolean; latency: number | null; version?: string; apiError: boolean }) {
  const lamps = [
    { code: 'API', label: 'API', ok: props.api, detail: props.apiError ? 'unreachable' : props.latency != null ? `${props.latency} ms` : '…' },
    { code: 'DB', label: 'Database', ok: props.db, detail: props.db ? 'up' : 'down' },
    { code: 'ID', label: 'Session', ok: props.session, detail: props.session ? 'cookie ok' : 'signed out' },
    { code: 'LV', label: 'Live signal', ok: props.live, detail: props.live ? 'socket open' : 'idle' },
  ];
  return (
    <ul className={styles.strip} aria-label="System status">
      {lamps.map((l, i) => (
        <li key={l.code} className={styles.stop}>
          <span className={`${styles.lamp} ${l.ok ? styles.lampOn : ''}`} aria-hidden="true" />
          <span className={styles.stopCode} aria-hidden="true">
            {l.code}
          </span>
          <span className={styles.stopText}>
            <span className={styles.stopLabel}>{l.label}</span>
            <span className={`mono ${styles.stopDetail}`}>
              <span className="visually-hidden">{l.ok ? 'OK: ' : 'Not ready: '}</span>
              {l.detail}
            </span>
          </span>
          {i < lamps.length - 1 && <span className={styles.track} aria-hidden="true" />}
        </li>
      ))}
      {props.version && <li className={`mono ${styles.version}`}>v{props.version}</li>}
    </ul>
  );
}

function BoardClock() {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000 * 15);
    return () => clearInterval(t);
  }, []);
  return (
    <span className={`mono ${styles.boardClock}`} aria-label={`Current time ${now.toLocaleTimeString()}`}>
      <SplitFlap value={now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', hour12: false })} />
    </span>
  );
}

function Bullet({ campus }: { campus: CampusMini | null }) {
  const color = campusLine(campus);
  const code = campus?.code ?? 'ALL';
  return (
    <span
      className={`${styles.bullet} ${code.length > 2 ? styles.bulletWide : ''}`}
      style={{ background: color, color: onAccent(color) }}
      title={campus?.name ?? 'All CUNY'}
    >
      {code}
    </span>
  );
}

function LoginPanel({ onSubmit, pending, error }: { onSubmit: (email: string, password: string) => void; pending: boolean; error: unknown }) {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    onSubmit(email, password);
  };
  return (
    <div className={styles.panel}>
      <h2 className={`sign ${styles.panelTitle}`}>Board as a rider</h2>
      <p className={styles.muted}>Demo riders use the password “planetcuny”.</p>
      <div className={styles.riders}>
        {DEMO_RIDERS.map((r) => (
          <button
            key={r.key}
            type="button"
            className={styles.rider}
            disabled={pending}
            onClick={() => onSubmit(`${r.key}.demo@login.cuny.edu`, 'planetcuny')}
          >
            <span className={styles.riderName}>{r.name}</span>
            <span className={styles.riderNote}>{r.note}</span>
          </button>
        ))}
      </div>
      <form className={styles.form} onSubmit={submit}>
        <label className={styles.field}>
          <span className="caps">CUNY email</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label className={styles.field}>
          <span className="caps">Password</span>
          <input type="password" autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>
        <button className={styles.primary} type="submit" disabled={pending}>
          {pending ? 'Boarding…' : 'Sign in'}
        </button>
        {!!error && (
          <p className={styles.error} role="alert">
            {errorMessage(error)}
          </p>
        )}
      </form>
    </div>
  );
}

function PassCard({ me, onLogout, pending }: { me: Me; onLogout: () => void; pending: boolean }) {
  return (
    <div className={styles.pass} style={accentStyle(me.accent)}>
      <div className={styles.passStripe} />
      <span className={styles.punch} aria-hidden="true" />
      <div className={styles.passBody}>
        <p className="caps">Rider pass</p>
        <p className={`sign ${styles.passName}`}>{me.displayName}</p>
        <p className={styles.passMeta}>
          @{me.username}
          {me.pronouns ? ` · ${me.pronouns}` : ''}
        </p>
        <div className={styles.passRow}>
          <Bullet campus={me.campus} />
          <span>{me.campus?.shortName ?? 'No campus yet'}</span>
        </div>
        <p className={`mono ${styles.serial}`}>{me.serial}</p>
      </div>
      <button type="button" className={styles.secondary} onClick={onLogout} disabled={pending}>
        Sign out
      </button>
    </div>
  );
}

function CheckinPanel(props: {
  event?: Event;
  loading: boolean;
  error: unknown;
  count: number;
  tokenFromUrl: string;
  lastBadge: UserBadge | null;
  onCheckedIn: (count: number) => void;
}) {
  const { event } = props;
  if (props.loading) return <section className={styles.checkin}>Loading platform…</section>;
  if (props.error || !event) return <section className={styles.checkin}>{errorMessage(props.error)}</section>;

  return (
    <section className={styles.checkin} aria-labelledby="platform" style={accentStyle(event.badge.art.color)}>
      <div className={styles.platform}>
        <p className="caps">Platform · {event.checkinMethod === 'BUTTON' ? 'Honor check-in' : `${event.checkinMethod} check-in`}</p>
        <h2 id="platform" className={`sign ${styles.platformTitle}`}>
          {event.title}
        </h2>
        <p className={styles.muted}>
          {event.space.name} · {clock(event.startsAt)}–{clock(event.endsAt)}
          {event.location ? ` · ${event.location}` : ''}
        </p>
        <div className={styles.counter}>
          <span className={`mono ${styles.counterDigits}`} aria-live="polite" aria-label={`${props.count} checked in`}>
            <SplitFlap value={String(props.count).padStart(3, '0')} />
          </span>
          <span className="caps">checked in · live</span>
        </div>
        <p className={styles.window}>
          Check-in window {clock(event.checkinWindow.opensAt)}–{clock(event.checkinWindow.closesAt)}{' '}
          <strong>{event.checkinWindow.isOpen ? 'open' : 'closed'}</strong>
        </p>
      </div>
      <div className={styles.station}>
        {event.canManage ? <OrganizerStation event={event} /> : null}
        <AttendeeCheckin event={event} tokenFromUrl={props.tokenFromUrl} onCheckedIn={props.onCheckedIn} />
        {props.lastBadge && (
          <div className={styles.earned} role="status">
            <Stamp art={props.lastBadge.badge.art} />
            <div>
              <p className="caps">Badge earned</p>
              <p className={styles.earnedName}>{props.lastBadge.badge.name}</p>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

function OrganizerStation({ event }: { event: Event }) {
  const station = useQuery({
    queryKey: qk.checkinStation(event.id),
    queryFn: () => api.events.checkinStation(event.id),
    // Refetch right after the QR token rotates.
    refetchInterval: (q) => {
      const exp = q.state.data?.qr?.expiresAt;
      return exp ? Math.max(1_000, new Date(exp).getTime() - Date.now() + 300) : 30_000;
    },
  });
  const url = useMemo(() => (station.data?.qr ? `${window.location.origin}${station.data.qr.path}` : ''), [station.data?.qr]);
  const secondsLeft = useCountdown(station.data?.qr?.expiresAt);

  if (station.isLoading) return <div className={styles.organizer}>Opening station…</div>;
  if (station.isError || !station.data) return <div className={styles.organizer}>{errorMessage(station.error)}</div>;
  const s = station.data;

  return (
    <div className={styles.organizer}>
      <p className="caps">Organizer screen</p>
      {s.qr && (
        <>
          <div className={styles.qr}>
            <QRCodeSVG value={url} size={184} level="M" marginSize={2} bgColor="#F3EEE3" fgColor="#17171A" title="Check-in QR code" />
          </div>
          <p className={styles.muted}>
            Rotates every {s.qr.rotateSeconds}s · next in <span className="mono">{secondsLeft}s</span>
          </p>
          <p className={`mono ${styles.token}`} title="Token (for testing on one computer)">
            t={s.qr.token}
          </p>
        </>
      )}
      {s.code && (
        <p className={`mono ${styles.code}`} aria-label={`Check-in code ${s.code.split('').join(' ')}`}>
          {s.code}
        </p>
      )}
      {s.method === 'BUTTON' && <p className={styles.muted}>Honor mode: attendees tap “Check in” during the window.</p>}
    </div>
  );
}

function AttendeeCheckin({ event, tokenFromUrl, onCheckedIn }: { event: Event; tokenFromUrl: string; onCheckedIn: (n: number) => void }) {
  const [token, setToken] = useState(tokenFromUrl);
  const [code, setCode] = useState('');
  useEffect(() => setToken(tokenFromUrl), [tokenFromUrl]);
  const checkin = useMutation({
    mutationFn: (input: CheckinInput) => api.events.checkin(event.id, input),
    onSuccess: (r) => onCheckedIn(r.count),
  });

  if (event.checkedIn || checkin.isSuccess) {
    return (
      <div className={styles.done}>
        <span className="sign">Checked in</span>
        <span className={styles.muted}>Your badge is on your profile.</span>
      </div>
    );
  }

  const submit = (e: FormEvent) => {
    e.preventDefault();
    if (event.checkinMethod === 'QR') checkin.mutate({ method: 'QR', token: token.trim() });
    else if (event.checkinMethod === 'CODE') checkin.mutate({ method: 'CODE', code: code.trim() });
    else checkin.mutate({ method: 'BUTTON' });
  };

  return (
    <form className={styles.attendee} onSubmit={submit}>
      <p className="caps">Rider check-in</p>
      {event.checkinMethod === 'QR' && (
        <label className={styles.field}>
          <span className={styles.muted}>Scan the organizer&rsquo;s QR with your phone camera, or paste the token.</span>
          <input className="mono" value={token} onChange={(e) => setToken(e.target.value)} placeholder="token" spellCheck={false} />
        </label>
      )}
      {event.checkinMethod === 'CODE' && (
        <label className={styles.field}>
          <span className={styles.muted}>Enter the 6-digit code the organizer announces.</span>
          <input
            className="mono"
            inputMode="numeric"
            pattern="\d{6}"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value.replace(/\D/g, ''))}
            placeholder="000000"
          />
        </label>
      )}
      <button className={styles.primary} type="submit" disabled={checkin.isPending || !event.checkinWindow.isOpen}>
        {event.checkinWindow.isOpen ? (checkin.isPending ? 'Checking in…' : 'Check in') : 'Check-in closed'}
      </button>
      {checkin.isError && (
        <p className={styles.error} role="alert">
          {errorMessage(checkin.error)}
        </p>
      )}
    </form>
  );
}

/** Minimal ink stamp from BadgeArt (the full badge renderer is a Gemini component). */
function Stamp({ art }: { art: BadgeArt }) {
  return (
    <svg viewBox="0 0 64 64" width="56" height="56" aria-hidden="true">
      <circle cx="32" cy="32" r="29" fill="none" stroke={art.color} strokeWidth="3" strokeDasharray="3 2" />
      <circle cx="32" cy="32" r="22" fill={art.color} />
      <text x="32" y="38" textAnchor="middle" fontFamily="Archivo, sans-serif" fontWeight="900" fontSize="16" fill={onAccent(art.color)}>
        {art.glyph}
      </text>
    </svg>
  );
}

function useCountdown(iso?: string) {
  const [left, setLeft] = useState(0);
  useEffect(() => {
    if (!iso) return;
    const tick = () => setLeft(Math.max(0, Math.ceil((new Date(iso).getTime() - Date.now()) / 1000)));
    tick();
    const t = setInterval(tick, 1000);
    return () => clearInterval(t);
  }, [iso]);
  return left;
}
