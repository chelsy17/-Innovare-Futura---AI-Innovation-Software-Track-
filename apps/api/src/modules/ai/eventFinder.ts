/**
 * Rover's event finder: turns a student's question into a database query, then ranks the results
 * by how well they fit the question and the student's profile.
 *
 * - Time: "now", "today/tonight", "tomorrow", "this weekend", a weekday ("on Friday"), "this week",
 *   "next week", otherwise everything upcoming. Past events only when the student asks for them.
 * - Place: campus names, short names or codes ("Hunter", "City Tech", "BMCC"), or "my campus".
 * - Topic: free food, course codes (CSC 220) and any other keywords in the question.
 * - Profile: the student's campus, major, interests, the spaces they belong to and their RSVPs.
 * Only events in spaces the student can see are returned (same rule as the Departures page).
 */
import type { Prisma } from '@prisma/client';
import type { AssistantEvent } from '@contract';
import { prisma } from '../../lib/prisma.js';
import type { Viewer } from '../../lib/viewer.js';
import { viewableSpaceWhere } from '../spaces/access.js';

type Window = { label: string; from: Date; to: Date | null; past: boolean };

const DAY = 86_400_000;
const WEEKDAYS = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];

const EVENT_WORDS =
  /\b(events?|happening|going on|things to do|what to do|anything (to do|fun)|tonight|today|tomorrow|this weekend|weekend|free food|food|pizza|snacks|workshops?|meetups?|hackathons?|hack night|party|parties|socials?|fairs?|panels?|talks?|review sessions?|study sessions?|club meetings?|activities|rsvp|check.?in|departures?)\b/i;
const PAST_WORDS = /\b(past|last (week|month|night|semester)|yesterday|earlier this week|already happened|did i miss|i missed|previous|ago|went on)\b/i;

const STOP = new Set(
  (
    'a an the and or but if to of in on at for with about from by is are was were be been am do does did can could would should will ' +
    'i me my mine we our you your he she they them it its this that these those there here what whats which who whom when where why how ' +
    'any anything some something all please thanks thank hey hi hello find show tell give list get see look looking want need like know ' +
    'events event happening going things thing to do fun near around campus campuses cuny college school today tonight tomorrow week weekend ' +
    'next upcoming coming soon now right currently live past last yesterday free food club clubs meeting meetings morning afternoon evening ' +
    'monday tuesday wednesday thursday friday saturday sunday also just more other good best new happen happened happens missed miss went attend'
  ).split(' '),
);

function startOfDay(d: Date) {
  const x = new Date(d);
  x.setHours(0, 0, 0, 0);
  return x;
}

function timeWindow(text: string, now: Date): Window {
  const sod = startOfDay(now);
  const t = text.toLowerCase();

  if (PAST_WORDS.test(t)) {
    if (/\byesterday\b/.test(t)) return { label: 'yesterday', from: new Date(sod.getTime() - DAY), to: sod, past: true };
    if (/\blast week\b/.test(t)) return { label: 'the past 7 days', from: new Date(sod.getTime() - 7 * DAY), to: now, past: true };
    return { label: 'the past 30 days', from: new Date(now.getTime() - 30 * DAY), to: now, past: true };
  }
  if (/\b(right now|happening now|currently|live now|at the moment)\b/.test(t)) {
    return { label: 'happening right now', from: now, to: new Date(now.getTime() + 60_000), past: false };
  }
  if (/\b(today|tonight|this (morning|afternoon|evening))\b/.test(t)) {
    return { label: 'today', from: now, to: new Date(sod.getTime() + DAY), past: false };
  }
  if (/\btomorrow\b/.test(t)) {
    return { label: 'tomorrow', from: new Date(sod.getTime() + DAY), to: new Date(sod.getTime() + 2 * DAY), past: false };
  }
  if (/\bweekend\b/.test(t)) {
    const dow = now.getDay();
    const sat = new Date(sod.getTime() + ((6 - dow + 7) % 7) * DAY);
    const from = dow === 0 || dow === 6 ? now : sat;
    const to = new Date((dow === 0 ? sod.getTime() : sat.getTime()) + (dow === 0 ? 1 : 2) * DAY);
    return { label: 'this weekend', from, to, past: false };
  }
  const day = WEEKDAYS.findIndex((d) => new RegExp(`\\b${d}\\b`).test(t));
  if (day >= 0) {
    const ahead = (day - now.getDay() + 7) % 7;
    const start = new Date(sod.getTime() + ahead * DAY);
    return { label: WEEKDAYS[day]![0]!.toUpperCase() + WEEKDAYS[day]!.slice(1), from: ahead === 0 ? now : start, to: new Date(start.getTime() + DAY), past: false };
  }
  if (/\bnext week\b/.test(t)) {
    const mondayNext = new Date(sod.getTime() + (((8 - now.getDay()) % 7) || 7) * DAY);
    return { label: 'next week', from: mondayNext, to: new Date(mondayNext.getTime() + 7 * DAY), past: false };
  }
  if (/\b(this week|week)\b/.test(t)) {
    return { label: 'the next 7 days', from: now, to: new Date(sod.getTime() + 8 * DAY), past: false };
  }
  return { label: 'upcoming', from: now, to: null, past: false };
}

function keywordsOf(text: string, campusWords: Set<string>) {
  const courses = [...text.matchAll(/\b([A-Za-z]{2,4})\s?-?(\d{3,4})\b/g)].map((m) => `${m[1]!.toUpperCase()} ${m[2]}`);
  const words = text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length >= 3 && !STOP.has(w) && !campusWords.has(w) && !/^\d+$/.test(w));
  if (/\bcs\b/i.test(text)) words.push('cs');
  return { courses, words: [...new Set(words)].slice(0, 8) };
}

/** Tiny synonym map so "coding" finds "cs" events and so on. */
const SYNONYMS: Record<string, string[]> = {
  coding: ['cs', 'hackathon', 'code', 'programming'],
  programming: ['cs', 'code', 'hackathon'],
  computer: ['cs'],
  tech: ['cs', 'hackathon'],
  games: ['games', 'game'],
  gaming: ['games', 'game'],
  scholarship: ['scholarships', 'scholarship'],
  scholarships: ['scholarships', 'scholarship'],
  money: ['scholarships', 'scholarship', 'finance'],
  study: ['study', 'review'],
  exam: ['review', 'study', 'midterm', 'final'],
  midterm: ['review', 'midterm'],
  career: ['career', 'resume', 'internship'],
  jobs: ['career', 'internship'],
  writing: ['writing', 'essay'],
};

export interface EventSearch {
  wanted: boolean;
  window: Window;
  campusLabel: string | null;
  events: AssistantEvent[];
  exactMatches: boolean;
}

export async function findEvents(viewer: Viewer, message: string, now = new Date()): Promise<EventSearch> {
  const text = message;
  const window = timeWindow(text, now);

  const [campuses, student, memberships] = await Promise.all([
    prisma.campus.findMany({ select: { id: true, code: true, name: true, shortName: true } }),
    prisma.user.findUnique({ where: { id: viewer.id }, select: { major: true, interests: true, campusId: true } }),
    prisma.spaceMember.findMany({ where: { userId: viewer.id, status: 'ACTIVE' }, select: { spaceId: true } }),
  ]);

  // Campus mentions: "Hunter", "City Tech", "BMCC", "Baruch College", or "my campus".
  const lower = text.toLowerCase();
  const mentioned = campuses.filter((c) => {
    const names = [c.shortName, c.name, c.code].map((n) => n.toLowerCase());
    return names.some((n) => n.length >= 3 && new RegExp(`\\b${n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`).test(lower));
  });
  if (/\b(my campus|my school|my college|on campus|near me)\b/i.test(text) && student?.campusId) {
    const mine = campuses.find((c) => c.id === student.campusId);
    if (mine && !mentioned.includes(mine)) mentioned.push(mine);
  }
  const campusWords = new Set(
    campuses.flatMap((c) => [c.shortName, c.name, c.code]).flatMap((n) => n.toLowerCase().split(/\s+/)),
  );

  const freeFood = /\b(free food|food|pizza|snacks|hungry|lunch|dinner)\b/i.test(text);
  const { courses, words } = keywordsOf(text, campusWords);
  const wanted =
    EVENT_WORDS.test(text) ||
    (window.past && /\b(happen\w*|miss\w*|went|go to)\b/i.test(text)) ||
    (courses.length > 0 && /\b(review|session|meet|happening)\b/i.test(text));

  const where: Prisma.EventWhereInput = {
    AND: [
      { cancelledAt: null },
      { space: viewableSpaceWhere(viewer) },
      window.past
        ? { endsAt: { lt: now }, startsAt: { gte: window.from, ...(window.to ? { lt: window.to } : {}) } }
        : { endsAt: { gte: window.from }, ...(window.to ? { startsAt: { lt: window.to } } : {}) },
      mentioned.length ? { campusId: { in: mentioned.map((c) => c.id) } } : {},
      freeFood ? { tags: { has: 'free-food' } } : {},
    ],
  };

  const rows = await prisma.event.findMany({
    where,
    include: {
      campus: { select: { shortName: true, code: true } },
      space: { select: { name: true, slug: true } },
      rsvps: { where: { userId: viewer.id }, select: { status: true } },
    },
    orderBy: { startsAt: window.past ? 'desc' : 'asc' },
    take: 80,
  });

  const memberOf = new Set(memberships.map((m) => m.spaceId));
  const interests = (student?.interests ?? []).map((i) => i.toLowerCase());
  const majorWords = (student?.major ?? '')
    .toLowerCase()
    .split(/\s+/)
    .filter((w) => w.length > 3);
  if (/computer science/i.test(student?.major ?? '')) majorWords.push('cs');
  const expanded = [...new Set(words.flatMap((w) => [w, ...(SYNONYMS[w] ?? [])]))];

  const scored = rows.map((e) => {
    const title = e.title.toLowerCase();
    const tags = e.tags.map((t) => t.toLowerCase());
    const body = `${e.description} ${e.space.name} ${e.location ?? ''}`.toLowerCase();
    const reasons: string[] = [];
    let score = 0;
    let topical = 0;

    for (const c of courses) {
      if (`${e.title} ${e.description} ${e.space.name}`.toUpperCase().replace(/\s+/g, ' ').includes(c)) {
        score += 6;
        topical++;
        reasons.push(c);
      }
    }
    for (const w of expanded) {
      if (title.includes(w)) (score += 3), topical++;
      else if (tags.includes(w)) (score += 2.5), topical++;
      else if (body.includes(w)) (score += 1), topical++;
    }
    const live = e.startsAt <= now && e.endsAt >= now;
    if (live && !window.past) (score += 1.5), reasons.push('Happening now');
    if (e.rsvps[0]?.status === 'GOING') (score += 2), reasons.push("You're going");
    if (memberOf.has(e.spaceId)) (score += 2), reasons.push(`From ${e.space.name}`);
    if (!mentioned.length && student?.campusId && e.campusId === student.campusId) (score += 2), reasons.push('At your campus');
    const interestHits = interests.filter((i) => tags.includes(i) || title.includes(i) || i.split(/\s+/).some((p) => p.length > 3 && title.includes(p)));
    const majorHit = majorWords.some((m) => tags.includes(m) || title.includes(m));
    if (interestHits.length) (score += 1.5 * interestHits.length), reasons.push(`Matches ${interestHits[0]}`);
    else if (majorHit) (score += 1.5), reasons.push('Fits your major');
    if (e.tags.includes('free-food')) reasons.push('Free food');
    // Sooner is slightly better for upcoming searches.
    if (!window.past) score += Math.max(0, 1 - (e.startsAt.getTime() - now.getTime()) / (14 * DAY));

    return { e, score, topical, reasons, live };
  });

  const hasTopic = courses.length + words.length > 0;
  const topicalOnes = scored.filter((s) => s.topical > 0);
  const pool = hasTopic && topicalOnes.length ? topicalOnes : scored;
  pool.sort((a, b) => b.score - a.score || a.e.startsAt.getTime() - b.e.startsAt.getTime());

  const events: AssistantEvent[] = pool.slice(0, 5).map(({ e, reasons, live }) => ({
    id: e.id,
    title: e.title,
    startsAt: e.startsAt.toISOString(),
    endsAt: e.endsAt.toISOString(),
    isLive: live,
    isPast: e.endsAt < now,
    campus: e.campus?.shortName ?? null,
    location: e.location,
    spaceName: e.space.name,
    freeFood: e.tags.includes('free-food'),
    reasons: [...new Set(reasons)].slice(0, 3),
  }));

  return {
    wanted,
    window,
    campusLabel: mentioned.length ? mentioned.map((c) => c.shortName).join(', ') : null,
    events,
    exactMatches: !hasTopic || topicalOnes.length > 0,
  };
}
