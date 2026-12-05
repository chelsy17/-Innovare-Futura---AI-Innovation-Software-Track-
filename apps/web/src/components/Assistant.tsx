/**
 * Rover: Planet CUNY's AI student assistant, as a floating chat button + panel.
 * Talks only through api.ai (POST /api/ai/chat). Shown to signed-in students.
 * To rename the assistant, change ASSISTANT_NAME here and in apps/api/src/modules/ai/knowledge.ts.
 */
import { Fragment, useEffect, useRef, useState, type FormEvent, type KeyboardEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { useMutation, useQuery } from '@tanstack/react-query';
import { api, errorMessage, qk } from '../lib/api';
import type { AssistantEvent, AssistantMessage, AssistantSource, Me } from '../lib/types';
import { IconClose } from './Icons';
import styles from './Assistant.module.css';

export const ASSISTANT_NAME = 'Rover';
const LOGO = '/rover-logo.svg';

const SUGGESTIONS = [
  "What's happening today?",
  'Free food this week',
  'Any coding events coming up?',
  'Where do I check my grades?',
];

interface ChatItem extends AssistantMessage {
  id: number;
  sources?: AssistantSource[];
  events?: AssistantEvent[];
  offline?: boolean;
}

/** Turns URLs and in-app paths (/events/…, /s/…) into links; everything else stays plain text. */
function linkify(text: string): ReactNode[] {
  const parts = text.split(
    /(https?:\/\/[^\s)]+|(?<![\w/])\/(?:events|spaces|campuses|campus|launchpad|meet|deck|settings|me\/badges|s|u)(?:\/[A-Za-z0-9_-]+)*(?![\w-]))/g,
  );
  return parts.map((part, i) => {
    if (/^https?:\/\//.test(part)) {
      const clean = part.replace(/[.,;:!?]+$/, '');
      const tail = part.slice(clean.length);
      return (
        <Fragment key={i}>
          <a href={clean} target="_blank" rel="noopener noreferrer">
            {clean.replace(/^https?:\/\//, '')}
          </a>
          {tail}
        </Fragment>
      );
    }
    if (/^\/[a-z]/.test(part) && i % 2 === 1) {
      return (
        <Link key={i} to={part}>
          {part}
        </Link>
      );
    }
    return <Fragment key={i}>{part}</Fragment>;
  });
}

function SourceChip({ source }: { source: AssistantSource }) {
  return source.url.startsWith('/') ? (
    <Link className={styles.source} to={source.url}>
      {source.title}
    </Link>
  ) : (
    <a className={styles.source} href={source.url} target="_blank" rel="noopener noreferrer">
      {source.title} ↗
    </a>
  );
}

function eventTime(e: AssistantEvent) {
  const start = new Date(e.startsAt);
  const now = new Date();
  const time = start.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' });
  if (e.isLive) return `Now · until ${new Date(e.endsAt).toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  const days = Math.round((new Date(start).setHours(0, 0, 0, 0) - new Date(now).setHours(0, 0, 0, 0)) / 86_400_000);
  if (days === 0) return `Today · ${time}`;
  if (days === 1) return `Tomorrow · ${time}`;
  return `${start.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })} · ${time}`;
}

function EventCard({ event: e }: { event: AssistantEvent }) {
  const tags = e.reasons.filter((r) => r !== 'Happening now' && r !== 'Free food');
  return (
    <Link className={styles.event} to={`/events/${e.id}`}>
      <span className={styles.eventTop}>
        <span className={`mono ${styles.eventWhen}`}>{eventTime(e)}</span>
        {e.isLive && <span className={styles.live}>Live</span>}
        {e.freeFood && <span className={styles.food}>Free food</span>}
      </span>
      <span className={styles.eventTitle}>{e.title}</span>
      <span className={styles.eventMeta}>
        {[e.campus ?? 'Online', e.location].filter(Boolean).join(' · ')}
      </span>
      {!!tags.length && <span className={styles.eventWhy}>{tags.join(' · ')}</span>}
    </Link>
  );
}

export function Assistant({ me }: { me: Me }) {
  const [open, setOpen] = useState(false);
  const [expanded, setExpanded] = useState(false);
  const [input, setInput] = useState('');
  const [items, setItems] = useState<ChatItem[]>([]);
  const nextId = useRef(1);
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const status = useQuery({
    queryKey: qk.aiStatus,
    queryFn: api.ai.status,
    enabled: open,
    refetchInterval: open ? 60_000 : false,
  });

  const send = useMutation({
    mutationFn: ({ message, history }: { message: string; history: AssistantMessage[] }) => api.ai.chat(message, history),
    onSuccess: (r) =>
      setItems((prev) => [
        ...prev,
        { id: nextId.current++, role: 'assistant', content: r.reply, sources: r.sources, events: r.events, offline: !r.available },
      ]),
    onError: (err) =>
      setItems((prev) => [...prev, { id: nextId.current++, role: 'assistant', content: errorMessage(err), offline: true }]),
  });

  useEffect(() => {
    if (open) inputRef.current?.focus();
  }, [open]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' });
  }, [items.length, send.isPending]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open]);

  function submit(text: string) {
    const message = text.trim();
    if (!message || send.isPending) return;
    const history: AssistantMessage[] = items
      .filter((m) => !m.offline)
      .slice(-10)
      .map(({ role, content }) => ({ role, content }));
    setItems((prev) => [...prev, { id: nextId.current++, role: 'user', content: message }]);
    setInput('');
    send.mutate({ message, history });
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    submit(input);
  }

  function onKeyDown(e: KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      submit(input);
    }
  }

  const online = status.data?.available;
  const firstName = me.displayName.split(' ')[0];

  return (
    <>
      {open && (
        <section
          className={`${styles.panel} ${expanded ? styles.panelExpanded : ''}`}
          role="dialog"
          aria-label={`${ASSISTANT_NAME} assistant`}
        >
          <header className={styles.header}>
            <img src={LOGO} alt="" className={styles.headerLogo} />
            <div className={styles.headerText}>
              <span className={`sign ${styles.title}`}>{ASSISTANT_NAME}</span>
              <span className={styles.subtitle}>
                <span
                  className={`${styles.dot} ${online ? styles.dotOn : status.isLoading ? '' : styles.dotOff}`}
                  aria-hidden="true"
                />
                {status.isLoading
                  ? 'Checking…'
                  : online
                    ? `Online · ${status.data?.model ?? 'local AI'}`
                    : 'Offline'}
              </span>
            </div>
            <button
              type="button"
              className={styles.iconBtn}
              onClick={() => setExpanded((v) => !v)}
              aria-label={expanded ? 'Make chat smaller' : 'Make chat bigger'}
              title={expanded ? 'Smaller' : 'Bigger'}
            >
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
                {expanded ? <path d="M4 14h6v6M20 10h-6V4M14 10l7-7M3 21l7-7" /> : <path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7" />}
              </svg>
            </button>
            <button type="button" className={styles.iconBtn} onClick={() => setOpen(false)} aria-label={`Close ${ASSISTANT_NAME}`}>
              <IconClose size={16} />
            </button>
          </header>

          <div className={styles.messages} ref={listRef} aria-live="polite">
            <div className={`${styles.msg} ${styles.bot}`}>
              Hi {firstName}! I'm {ASSISTANT_NAME}. I explore Planet CUNY for you: ask me what's happening today, find events that fit
              you, clubs and study groups, or where to find things like grades and registration.
            </div>
            {items.length === 0 && (
              <div className={styles.suggestions}>
                {SUGGESTIONS.map((s) => (
                  <button key={s} type="button" className={styles.chip} onClick={() => submit(s)}>
                    {s}
                  </button>
                ))}
              </div>
            )}
            {items.map((m) => (
              <div key={m.id} className={`${styles.msg} ${m.role === 'user' ? styles.user : styles.bot} ${m.offline ? styles.offline : ''}`}>
                {m.role === 'assistant' ? linkify(m.content) : m.content}
                {!!m.events?.length && (
                  <div className={styles.events}>
                    {m.events.map((e) => (
                      <EventCard key={e.id} event={e} />
                    ))}
                  </div>
                )}
                {!!m.sources?.length && (
                  <div className={styles.sources}>
                    {m.sources.map((s) => (
                      <SourceChip key={s.url} source={s} />
                    ))}
                  </div>
                )}
              </div>
            ))}
            {send.isPending && (
              <div className={`${styles.msg} ${styles.bot} ${styles.typing}`} aria-label={`${ASSISTANT_NAME} is thinking`}>
                <span />
                <span />
                <span />
              </div>
            )}
          </div>

          <form className={styles.composer} onSubmit={onSubmit}>
            <textarea
              ref={inputRef}
              className={styles.input}
              rows={1}
              maxLength={1000}
              placeholder={send.isPending ? `${ASSISTANT_NAME} is exploring…` : `Ask ${ASSISTANT_NAME}…`}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={onKeyDown}
              aria-label={`Message ${ASSISTANT_NAME}`}
            />
            <button type="submit" className={styles.send} disabled={send.isPending || !input.trim()} aria-label="Send">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                <path d="M22 2 11 13M22 2l-7 20-4-9-9-4z" />
              </svg>
            </button>
          </form>
          <p className={styles.disclaimer}>AI can make mistakes. In a crisis, call or text 988.</p>
        </section>
      )}

      <button
        type="button"
        className={`${styles.launcher} ${open ? styles.launcherOpen : ''}`}
        onClick={() => setOpen((v) => !v)}
        aria-label={open ? `Close ${ASSISTANT_NAME} assistant` : `Open ${ASSISTANT_NAME} assistant`}
        aria-expanded={open}
        title={ASSISTANT_NAME}
      >
        <img src={LOGO} alt="" />
      </button>
    </>
  );
}
