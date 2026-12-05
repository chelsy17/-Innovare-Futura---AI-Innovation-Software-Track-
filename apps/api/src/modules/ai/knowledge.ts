/** The assistant's display name. Change it here and in apps/web/src/components/Assistant.tsx. */
export const ASSISTANT_NAME = 'Rover';

/**
 * Static knowledge for Rover: how Planet CUNY works, official CUNY links,
 * and the BMCC program pages from the original MindMate prototype.
 */
import type { AssistantSource } from '@contract';

export const APP_GUIDE = `How Planet CUNY works (use these page names and paths):
- Orbit Feed (/): posts from people, clubs and forums you follow; tabs Following, My Campus, All CUNY, Trending.
- Departures (/events): events happening now, today and this week across all 25 campuses; filter Free Food. Open an event to RSVP or add it to your calendar.
- Event check-in: at the event, scan the organizer's QR code (it changes every 30 seconds) or enter their 6-digit code. Checking in earns that event's badge.
- Badges: First Signal (first post), Campus Hopper (events at 3 campuses), Regular Rider (5 check-ins), Club Officer (club role). Pin up to 6 on your profile (/me/badges).
- Stations (/spaces): club pages you follow, groups you join (open, request-to-join or invite-only) and cross-CUNY forums. The Wellness Check-In forum allows anonymous posts.
- Orbital Pass: your digital student card. It flips to a QR code that others scan to connect. Save people's cards to your Card Deck (/deck).
- Meet Riders (/meet): browse students across CUNY by campus, major or interest.
- Launchpad (/launchpad): Campus Passport, Study Matcher (find a study group by course code), Free Food Radar.
- Settings (/settings): profile theme, who can see your profile (all CUNY, your campus, or connections), and wall-note rules.
- 25 Campuses (/campuses): each college's clubs, upcoming events and top threads.`;

export const CUNY_LINKS: { keywords: RegExp; source: AssistantSource; note: string }[] = [
  {
    keywords: /\b(brightspace|blackboard|course ?work|assignments?|syllabus|my courses|class materials?|grades?)\b/i,
    source: { title: 'Brightspace (courses)', url: 'https://brightspace.cuny.edu' },
    note: 'Brightspace (https://brightspace.cuny.edu) is CUNY\'s course site for assignments, course materials and course grades. Sign in with your CUNY Login.',
  },
  {
    keywords: /\b(cunyfirst|register|registration|enroll|enrol|class schedule|financial aid|transcript|tuition|bill|final grades?)\b/i,
    source: { title: 'CUNYfirst', url: 'https://home.cunyfirst.cuny.edu' },
    note: 'CUNYfirst (https://home.cunyfirst.cuny.edu) is where students register for classes and check their schedule, financial aid, bills and final grades.',
  },
  {
    keywords: /\b(handshake|jobs?|internships?|career|resume|employer)\b/i,
    source: { title: 'Handshake (jobs and internships)', url: 'https://app.joinhandshake.com/login' },
    note: 'Each CUNY college has its own Handshake for jobs, internships and career events; students sign in at https://app.joinhandshake.com/login and choose their school. The campus career center can help.',
  },
  {
    keywords: /\b(cuny ?login|log ?in|password|account|mfa|two.?factor)\b/i,
    source: { title: 'CUNY Login', url: 'https://www.cuny.edu/cuny-login/' },
    note: 'The CUNY Login portal (https://www.cuny.edu/cuny-login/) links to CUNY systems. Rover never needs a student\'s password.',
  },
];

export const BMCC_PROGRAMS: Record<string, string> = {
  'computer science':
    'https://www.bmcc.cuny.edu/academics/departments/mathematics-engineering-computer-science/computer-science/',
  business: 'https://www.bmcc.cuny.edu/academics/departments/business-management/',
  nursing: 'https://www.bmcc.cuny.edu/academics/departments/nursing/',
  psychology:
    'https://www.bmcc.cuny.edu/academics/departments/social-sciences-human-services-criminal-justice/psychology/',
  'liberal arts': 'https://www.bmcc.cuny.edu/academics/departments/english/',
  engineering:
    'https://www.bmcc.cuny.edu/academics/departments/mathematics-engineering-computer-science/engineering-science/',
};

const PROGRAM_HINT = /\b(major|program|degree|study|studying|learn about|information about|tell me about|department)\b/i;

/** Same detection as the original MindMate prototype: a program keyword plus a known BMCC program name. */
export function detectBmccProgram(message: string): { name: string; url: string } | null {
  const text = message.toLowerCase();
  if (!PROGRAM_HINT.test(text)) return null;
  for (const [name, url] of Object.entries(BMCC_PROGRAMS)) {
    if (text.includes(name)) return { name, url };
  }
  return null;
}

function decodeEntities(s: string) {
  return s
    .replace(/&nbsp;/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&rsquo;|&lsquo;/g, "'")
    .replace(/&ldquo;|&rdquo;/g, '"')
    .replace(/&ndash;|&mdash;/g, '-')
    .replace(/&#(\d+);/g, (_, n) => String.fromCharCode(Number(n)))
    .replace(/&[a-z]+;/gi, ' ');
}

/** Fetch a BMCC program page and keep its first few substantial paragraphs. Fixed URLs only. */
export async function fetchProgramSummary(url: string, timeoutMs = 8000): Promise<string> {
  try {
    const res = await fetch(url, {
      headers: { 'User-Agent': 'Mozilla/5.0 (Planet CUNY Rover student project)' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return '';
    const html = await res.text();
    const scope =
      html.match(/<main[\s\S]*?<\/main>/i)?.[0] ?? html.match(/<article[\s\S]*?<\/article>/i)?.[0] ?? html;
    const paragraphs = [...scope.matchAll(/<p[^>]*>([\s\S]*?)<\/p>/gi)]
      .map((m) => decodeEntities(m[1]!.replace(/<[^>]+>/g, ' ')).replace(/\s+/g, ' ').trim())
      .filter((t) => t.length > 50)
      .slice(0, 3);
    return paragraphs.join(' ').slice(0, 1800);
  } catch {
    return '';
  }
}

const CRISIS = /\b(suicid\w*|kill (my|him|her)self|killing myself|end (my|it all)|want to die|self[- ]?harm|hurt(ing)? myself|cutting myself|no reason to live)\b/i;

export function isCrisis(message: string) {
  return CRISIS.test(message);
}

export const CRISIS_REPLY =
  "I'm really sorry you're going through this, and I'm glad you said something. You don't have to handle it alone.\n\n" +
  'If you are in the U.S., you can call or text 988 to reach the 988 Suicide & Crisis Lifeline any time, day or night. ' +
  'If you are in immediate danger, call 911.\n\n' +
  "Your college's counseling center is also there for students. If you tell me your campus, I can point you to its student services page.";
