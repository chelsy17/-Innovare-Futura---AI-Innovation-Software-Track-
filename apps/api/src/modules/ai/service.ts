/**
 * Rover: the Planet CUNY student assistant (formerly the MindMate prototype).
 * Answers with a model served by Ollama, grounded in live Planet CUNY data the student is allowed to see:
 * their profile, events picked for the question (eventFinder.ts), stations, official CUNY links and BMCC program pages.
 */
import type { z } from 'zod';
import type { AssistantReply, AssistantSource, AssistantStatus } from '@contract';
import { env } from '../../config/env.js';
import { prisma } from '../../lib/prisma.js';
import type { Viewer } from '../../lib/viewer.js';
import { list as listSpaces } from '../spaces/service.js';
import { findEvents, type EventSearch } from './eventFinder.js';
import { APP_GUIDE, ASSISTANT_NAME, CRISIS_REPLY, CUNY_LINKS, detectBmccProgram, fetchProgramSummary, isCrisis } from './knowledge.js';
import { chatWithFallback, status as ollamaStatus, type ChatTurn } from './ollama.js';
import type { chatBody } from './schemas.js';

const tz = env.APP_TIMEZONE;

function when(d: string | Date) {
  return new Date(d).toLocaleString('en-US', { weekday: 'short', month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: tz });
}

function eventBlock(search: EventSearch) {
  const scope = `${search.window.label}${search.campusLabel ? ` at ${search.campusLabel}` : ''}`;
  if (!search.events.length) {
    return `EVENTS FOUND FOR THIS QUESTION (${scope}): none. Say there are no matching events on Planet CUNY ${scope} and suggest browsing Departures (/events).`;
  }
  const lines = search.events.map(
    (e) =>
      `- ${e.title}${e.isLive ? ' (happening now)' : ''}${e.isPast ? ' (already ended)' : ''} | ${when(e.startsAt)} | ${e.campus ?? 'Online/all CUNY'}${e.location ? `, ${e.location}` : ''} | by ${e.spaceName}${e.freeFood ? ' | free food' : ''}${e.reasons.length ? ` | why: ${e.reasons.join(', ')}` : ''} | /events/${e.id}`,
  );
  return `EVENTS FOUND FOR THIS QUESTION (${scope}, best match first, picked from the Planet CUNY database for this student):
${lines.join('\n')}
${search.exactMatches ? '' : 'None of these match the exact topic asked; say so, then offer these as other options.\n'}The student also sees these events as cards under your answer, so mention at most the top 3 by name with day and time and one short reason each. Do not list events that are not above.`;
}

async function buildContext(viewer: Viewer) {
  const [student, spaces] = await Promise.all([
    prisma.user.findUnique({
      where: { id: viewer.id },
      select: { displayName: true, major: true, classYear: true, interests: true, campus: { select: { name: true, code: true } } },
    }),
    listSpaces(viewer, { limit: 12 }).catch(() => []),
  ]);

  const spaceLines = spaces.length
    ? spaces
        .map((s) => {
          const kind = s.type === 'PAGE' ? 'club page' : s.forumMode ? 'forum' : s.visibility === 'PRIVATE' ? 'private group' : 'group';
          return `- ${s.name} (${kind}, ${s.campus?.shortName ?? 'all CUNY'}${s.courseCode ? `, course ${s.courseCode}` : ''}) | /s/${s.slug}`;
        })
        .join('\n')
    : '- None listed.';

  const who = student
    ? `${student.displayName}${student.campus ? `, at ${student.campus.name} (${student.campus.code})` : ''}${student.major ? `, majoring in ${student.major}` : ''}${student.classYear ? `, class of ${student.classYear}` : ''}${student.interests.length ? `; interests: ${student.interests.join(', ')}` : ''}`
    : 'A CUNY student';

  return { who, spaceLines };
}

function systemPrompt(ctx: Awaited<ReturnType<typeof buildContext>>, extra: string[]) {
  const now = new Date().toLocaleString('en-US', { weekday: 'long', month: 'long', day: 'numeric', year: 'numeric', hour: 'numeric', minute: '2-digit', timeZone: tz });
  return `You are ${ASSISTANT_NAME}, the friendly student assistant inside Planet CUNY, a student-built campus-life platform for all 25 CUNY colleges. Like a rover exploring a planet, you explore Planet CUNY and report back what students need: events, clubs, study groups and where to find things. Planet CUNY is a student project, not affiliated with or endorsed by CUNY. You know BMCC especially well, but you help students from every CUNY college.

STYLE
- Warm, encouraging, professional and concise: under 120 words unless the student asks for more.
- Plain text. Use a short list when listing several items. No tables, no markdown headings.
- When it fits, end with one short follow-up question.

RULES
- Use only the CONTEXT below plus general, well-known student advice. If you do not know, say so and point to the right official site or campus office.
- Never invent events, clubs, dates, times, deadlines, numbers, people or links. Only share links and paths that appear in the CONTEXT, written exactly as given.
- Only talk about past events if the student asked about the past.
- You are not a counselor or doctor. If a student mentions a crisis, self-harm or feeling unsafe, tell them to call or text 988 (Suicide & Crisis Lifeline) or 911 in an emergency, and to contact their campus counseling center.
- Never ask for passwords or login details.

CONTEXT
Now: ${now} (New York time).
Student: ${ctx.who}.

Stations on Planet CUNY (clubs, groups and forums):
${ctx.spaceLines}

${APP_GUIDE}
${extra.length ? `\n${extra.join('\n\n')}` : ''}`;
}

function offlineReply(search: EventSearch | null) {
  if (search?.wanted && search.events.length) {
    return `${ASSISTANT_NAME}'s AI is offline right now, but I found these events for ${search.window.label} in Planet CUNY. Tap one to open it.`;
  }
  return `${ASSISTANT_NAME} is offline right now, so I can't answer. You can still browse Departures (/events) for events and Stations (/spaces) for clubs and study groups. Please try again in a little while.`;
}

export async function chat(viewer: Viewer, input: z.infer<typeof chatBody>): Promise<AssistantReply> {
  const message = input.message.trim();

  // Safety first: answer crisis messages with fixed, reliable resources (no model needed).
  if (isCrisis(message)) {
    return {
      reply: CRISIS_REPLY,
      available: true,
      model: null,
      sources: [{ title: '988 Suicide & Crisis Lifeline', url: 'https://988lifeline.org' }],
      events: [],
    };
  }

  const sources: AssistantSource[] = [];
  const extra: string[] = [];

  for (const link of CUNY_LINKS) {
    if (link.keywords.test(message)) {
      extra.push(link.note);
      sources.push(link.source);
    }
  }

  const program = env.AI_WEB_LOOKUP ? detectBmccProgram(message) : null;
  const [summary, search, ctx] = await Promise.all([
    program ? fetchProgramSummary(program.url) : Promise.resolve(''),
    findEvents(viewer, message).catch((err) => {
      console.warn(`[rover] event search failed: ${(err as Error).message}`);
      return null;
    }),
    buildContext(viewer),
  ]);

  if (program) {
    extra.push(
      summary
        ? `BMCC ${program.name} program (from the official BMCC page ${program.url}): ${summary}`
        : `The student is asking about BMCC's ${program.name} program. Its official page is ${program.url}.`,
    );
    sources.push({ title: `BMCC ${program.name} program`, url: program.url });
  }

  const showEvents = !!search && search.wanted;
  if (search) {
    if (showEvents) {
      extra.push(eventBlock(search));
      sources.push({ title: 'All events', url: '/events' });
    } else if (search.events.length) {
      // Not an events question: still give the model a short look at what's coming up.
      extra.push(
        `Coming up for this student (only mention if relevant):\n${search.events
          .slice(0, 3)
          .map((e) => `- ${e.title} | ${when(e.startsAt)} | ${e.campus ?? 'Online'} | /events/${e.id}`)
          .join('\n')}`,
      );
    }
  }
  if (/\b(club|clubs|group|groups|forum|study group|study squad|station)\b/i.test(message)) {
    sources.push({ title: 'Clubs and groups', url: '/spaces' });
  }

  const turns: ChatTurn[] = [
    { role: 'system', content: systemPrompt(ctx, extra) },
    ...input.history.map((h) => ({ role: h.role, content: h.content })),
    { role: 'user', content: message },
  ];

  const events = showEvents && search ? search.events : [];
  const answer = await chatWithFallback(turns);
  if (!answer) return { reply: offlineReply(search), available: false, model: null, sources: showEvents ? sources : [], events };

  return { reply: answer.content.slice(0, 4000), available: true, model: answer.model, sources, events };
}

export function getStatus(): Promise<AssistantStatus> {
  return ollamaStatus();
}
