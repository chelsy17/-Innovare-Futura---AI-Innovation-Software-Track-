/**
 * Planet CUNY seed data. Safe to re-run: it clears every table first.
 * Event times are relative to "now" so there is always one live event when you demo.
 *
 * Demo logins (password "planetcuny"):
 *   maya.demo@login.cuny.edu   Hunter, Computer Science
 *   dev.demo@login.cuny.edu    Baruch, Finance
 *   amara.demo@login.cuny.edu  Queens College, Pre-Med
 *   leo.demo@login.cuny.edu    City Tech, Game Design
 */
import '../src/config/env.js';
import bcrypt from 'bcryptjs';
import type { Borough, CampusType, CheckinMethod, MemberRole, Prisma } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';
import { SYSTEM_BADGES } from '../src/lib/constants.js';
import { newCheckinCode, newCheckinSecret } from '../src/modules/events/checkin.js';
import { randomSerial } from '../src/modules/users/serial.js';

const now = new Date();
const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;
const ago = (ms: number) => new Date(now.getTime() - ms);
const atLocal = (daysFromToday: number, hour: number, minute = 0) => {
  const d = new Date(now);
  d.setDate(d.getDate() + daysFromToday);
  d.setHours(hour, minute, 0, 0);
  return d;
};
const ymd = (d: Date) => d.toISOString().slice(0, 10);

// ─── Campuses ───────────────────────────────────────────────────────────

const CAMPUSES: [code: string, name: string, shortName: string, borough: Borough, type: CampusType][] = [
  ['BAR', 'Baruch College', 'Baruch', 'MANHATTAN', 'SENIOR'],
  ['BKC', 'Brooklyn College', 'Brooklyn', 'BROOKLYN', 'SENIOR'],
  ['CCNY', 'The City College of New York', 'City College', 'MANHATTAN', 'SENIOR'],
  ['CSI', 'College of Staten Island', 'Staten Island', 'STATEN_ISLAND', 'SENIOR'],
  ['HTR', 'Hunter College', 'Hunter', 'MANHATTAN', 'SENIOR'],
  ['JJ', 'John Jay College of Criminal Justice', 'John Jay', 'MANHATTAN', 'SENIOR'],
  ['LEH', 'Lehman College', 'Lehman', 'BRONX', 'SENIOR'],
  ['MEC', 'Medgar Evers College', 'Medgar Evers', 'BROOKLYN', 'SENIOR'],
  ['CTY', 'New York City College of Technology', 'City Tech', 'BROOKLYN', 'SENIOR'],
  ['QC', 'Queens College', 'Queens College', 'QUEENS', 'SENIOR'],
  ['YRK', 'York College', 'York', 'QUEENS', 'SENIOR'],
  ['BMCC', 'Borough of Manhattan Community College', 'BMCC', 'MANHATTAN', 'COMMUNITY'],
  ['BCC', 'Bronx Community College', 'Bronx CC', 'BRONX', 'COMMUNITY'],
  ['GUT', 'Guttman Community College', 'Guttman', 'MANHATTAN', 'COMMUNITY'],
  ['HOS', 'Hostos Community College', 'Hostos', 'BRONX', 'COMMUNITY'],
  ['KBCC', 'Kingsborough Community College', 'Kingsborough', 'BROOKLYN', 'COMMUNITY'],
  ['LAG', 'LaGuardia Community College', 'LaGuardia', 'QUEENS', 'COMMUNITY'],
  ['QCC', 'Queensborough Community College', 'Queensborough', 'QUEENS', 'COMMUNITY'],
  ['GC', 'The Graduate Center', 'Graduate Center', 'MANHATTAN', 'GRADUATE'],
  ['JRN', 'Craig Newmark Graduate School of Journalism', 'Newmark Journalism', 'MANHATTAN', 'GRADUATE'],
  ['LAW', 'CUNY School of Law', 'CUNY Law', 'QUEENS', 'PROFESSIONAL'],
  ['SPH', 'Graduate School of Public Health and Health Policy', 'Public Health', 'MANHATTAN', 'GRADUATE'],
  ['SLU', 'School of Labor and Urban Studies', 'Labor and Urban Studies', 'MANHATTAN', 'PROFESSIONAL'],
  ['SPS', 'School of Professional Studies', 'Professional Studies', 'MANHATTAN', 'PROFESSIONAL'],
  ['MHC', 'Macaulay Honors College', 'Macaulay Honors', 'MANHATTAN', 'HONORS'],
];

async function clear() {
  // Children first.
  await prisma.notification.deleteMany();
  await prisma.userBadge.deleteMany();
  await prisma.eventCheckin.deleteMany();
  await prisma.eventRsvp.deleteMany();
  await prisma.cardSave.deleteMany();
  await prisma.reaction.deleteMany();
  await prisma.comment.deleteMany();
  await prisma.post.deleteMany();
  await prisma.event.deleteMany();
  await prisma.badge.deleteMany();
  await prisma.wallNote.deleteMany();
  await prisma.connection.deleteMany();
  await prisma.spaceMember.deleteMany();
  await prisma.space.deleteMany();
  await prisma.user.deleteMany();
  await prisma.campus.deleteMany();
}

async function main() {
  console.log('Seeding Planet CUNY…');
  await clear();

  // Campuses
  await prisma.campus.createMany({
    data: CAMPUSES.map(([code, name, shortName, borough, type]) => ({ code, name, shortName, borough, type })),
  });
  const campus = Object.fromEntries((await prisma.campus.findMany()).map((c) => [c.code, c.id])) as Record<string, string>;

  // System badges
  for (const b of SYSTEM_BADGES) {
    await prisma.badge.create({ data: { ...b, art: b.art as Prisma.InputJsonValue } });
  }
  const sysBadge = Object.fromEntries((await prisma.badge.findMany()).map((b) => [b.slug, b.id])) as Record<string, string>;

  // Students
  const passwordHash = await bcrypt.hash('planetcuny', 10);
  const students = [
    {
      key: 'maya',
      displayName: 'Maya Torres',
      pronouns: 'she/her',
      campus: 'HTR',
      major: 'Computer Science',
      classYear: 2027,
      birthYear: 2004,
      interests: ['hackathons', 'robotics', 'transit maps', 'coffee'],
      bio: 'CS at Hunter. I build small tools that make the subway less annoying.',
      theme: { preset: 'subway', accent: '#1C3FAA', pattern: 'grid' },
      wallPolicy: 'OPEN' as const,
    },
    {
      key: 'dev',
      displayName: 'Dev Raman',
      pronouns: 'he/him',
      campus: 'BAR',
      major: 'Finance',
      classYear: 2026,
      birthYear: 2003,
      interests: ['investing', 'sql', 'basketball', 'scholarships'],
      bio: 'Finance at Baruch. Ask me about internships and spreadsheets.',
      theme: { preset: 'night', accent: '#F5C518', pattern: 'stars' },
      wallPolicy: 'APPROVAL' as const,
    },
    {
      key: 'amara',
      displayName: 'Amara Okoye',
      pronouns: 'she/they',
      campus: 'QC',
      major: 'Biology (Pre-Med)',
      classYear: 2028,
      birthYear: 2005,
      interests: ['pre-med', 'research', 'wellness', 'film photography'],
      bio: 'Pre-med at Queens College. Running on cold brew and flashcards.',
      theme: { preset: 'riso', accent: '#9B3FB5', pattern: 'halftone' },
      wallPolicy: 'OPEN' as const,
    },
    {
      key: 'leo',
      displayName: 'Leo Brandt',
      pronouns: 'he/they',
      campus: 'CTY',
      major: 'Game Design',
      classYear: 2027,
      birthYear: 2006,
      interests: ['game design', 'pixel art', 'game jams', 'synths'],
      bio: 'Making tiny games at City Tech. Currently: a subway delay simulator.',
      theme: { preset: 'hudson', accent: '#FF6319', pattern: 'none' },
      wallPolicy: 'OPEN' as const,
    },
  ];

  const user: Record<string, string> = {};
  for (const [i, s] of students.entries()) {
    const created = await prisma.user.create({
      data: {
        email: `${s.key}.demo@login.cuny.edu`,
        passwordHash,
        emailVerified: true,
        birthYear: s.birthYear,
        username: s.key,
        displayName: s.displayName,
        pronouns: s.pronouns,
        bio: s.bio,
        campusId: campus[s.campus]!,
        major: s.major,
        classYear: s.classYear,
        interests: s.interests,
        theme: s.theme,
        wallPolicy: s.wallPolicy,
        serial: randomSerial(),
        onboarded: true,
        createdAt: ago((40 - i * 5) * DAY),
      },
    });
    user[s.key] = created.id;
  }
  const U = (k: string) => user[k]!;

  // Spaces
  type SpaceSeed = {
    slug: string;
    name: string;
    type: 'PAGE' | 'GROUP';
    description: string;
    campus?: string;
    category: string;
    forumMode?: boolean;
    allowAnonymous?: boolean;
    visibility?: 'PUBLIC' | 'PRIVATE';
    joinPolicy?: 'OPEN' | 'REQUEST' | 'INVITE';
    verified?: boolean;
    courseCode?: string;
    accent: string;
    members: [string, MemberRole, ('ACTIVE' | 'PENDING')?][];
  };
  const spaces: SpaceSeed[] = [
    {
      slug: 'computer-science',
      name: 'Computer Science',
      type: 'GROUP',
      forumMode: true,
      description: 'Cross-CUNY forum for CS students: classes, projects, internships and debugging help.',
      category: 'Academics',
      accent: '#1C3FAA',
      members: [['maya', 'OWNER'], ['dev', 'MEMBER'], ['leo', 'MEMBER']],
    },
    {
      slug: 'hunter-cs-club',
      name: 'Hunter CS Club',
      type: 'PAGE',
      campus: 'HTR',
      verified: true,
      description: 'Hack nights, workshops and interview prep for Hunter computer science students.',
      category: 'Clubs',
      accent: '#1C3FAA',
      members: [['maya', 'OWNER'], ['dev', 'FOLLOWER'], ['leo', 'FOLLOWER']],
    },
    {
      slug: 'baruch-lost-and-found',
      name: 'Baruch Lost & Found',
      type: 'GROUP',
      campus: 'BAR',
      description: 'Lost something at Baruch? Found something? Post it here with where and when.',
      category: 'Campus life',
      accent: '#1C3FAA',
      members: [['dev', 'OWNER'], ['maya', 'MEMBER']],
    },
    {
      slug: 'scholarship-signal',
      name: 'Scholarship Signal',
      type: 'PAGE',
      verified: true,
      description: 'Curated scholarships, fellowships and paid research programs open to CUNY students.',
      category: 'Money',
      accent: '#F5C518',
      members: [['dev', 'OWNER'], ['amara', 'EDITOR'], ['maya', 'FOLLOWER'], ['leo', 'FOLLOWER']],
    },
    {
      slug: 'csc-220-study-squad',
      name: 'CSC 220 Study Squad',
      type: 'GROUP',
      campus: 'HTR',
      visibility: 'PRIVATE',
      joinPolicy: 'REQUEST',
      courseCode: 'CSC 220',
      description: 'Small study group for CSC 220 (Data Structures). Weekly problem sets and midterm review.',
      category: 'Study groups',
      accent: '#138A4A',
      members: [['maya', 'OWNER'], ['amara', 'MEMBER'], ['leo', 'MEMBER', 'PENDING']],
    },
    {
      slug: 'wellness-check-in',
      name: 'Wellness Check-In',
      type: 'GROUP',
      forumMode: true,
      allowAnonymous: true,
      description: 'A kind corner for stress, burnout and balance. Anonymous posts are welcome here.',
      category: 'Wellness',
      accent: '#138A4A',
      members: [['amara', 'OWNER'], ['maya', 'MODERATOR'], ['leo', 'MEMBER'], ['dev', 'MEMBER']],
    },
    {
      slug: 'city-tech-game-dev-guild',
      name: 'City Tech Game Dev Guild',
      type: 'PAGE',
      campus: 'CTY',
      description: 'Game jams, playtests and portfolio nights at City Tech. All engines welcome.',
      category: 'Clubs',
      accent: '#E8432E',
      members: [['leo', 'OWNER'], ['maya', 'FOLLOWER']],
    },
  ];

  const space: Record<string, string> = {};
  for (const s of spaces) {
    const created = await prisma.space.create({
      data: {
        slug: s.slug,
        name: s.name,
        type: s.type,
        description: s.description,
        campusId: s.campus ? campus[s.campus]! : null,
        category: s.category,
        forumMode: !!s.forumMode,
        allowAnonymous: !!s.allowAnonymous,
        visibility: s.visibility ?? 'PUBLIC',
        joinPolicy: s.joinPolicy ?? 'OPEN',
        verified: !!s.verified,
        courseCode: s.courseCode ?? null,
        accent: s.accent,
        createdById: U(s.members[0]![0]),
        createdAt: ago(30 * DAY),
        members: {
          create: s.members.map(([k, role, status]) => ({
            userId: U(k),
            role,
            status: status ?? 'ACTIVE',
            joinedAt: ago(25 * DAY),
          })),
        },
      },
    });
    space[s.slug] = created.id;
  }
  const S = (slug: string) => space[slug]!;

  // Events (each gets its own EVENT badge)
  const laterTodayStart = (() => {
    const endOfDay = atLocal(0, 23, 59);
    let start = new Date(Math.min(now.getTime() + 2 * HOUR, endOfDay.getTime() - HOUR));
    if (start.getTime() < now.getTime() + 20 * MIN) start = new Date(now.getTime() + 20 * MIN);
    start.setSeconds(0, 0);
    return start;
  })();

  type EventSeed = {
    key: string;
    space: string;
    by: string;
    title: string;
    description: string;
    startsAt: Date;
    endsAt: Date;
    campus: string | null;
    location: string | null;
    onlineUrl?: string;
    capacity?: number;
    tags: string[];
    method: CheckinMethod;
    art: { shape: string; color: string; glyph: string; label: string };
  };
  const events: EventSeed[] = [
    {
      key: 'live',
      space: 'hunter-cs-club',
      by: 'maya',
      title: 'Hack Night: Build a Bot',
      description: 'Pair up and build a small bot in 2 hours. Beginners welcome; mentors on site. Pizza at 7.',
      startsAt: ago(30 * MIN),
      endsAt: new Date(now.getTime() + 90 * MIN),
      campus: 'HTR',
      location: 'Hunter North, Room 1001',
      capacity: 60,
      tags: ['hackathon', 'free-food', 'cs'],
      method: 'QR',
      art: { shape: 'stamp', color: '#1C3FAA', glyph: 'HN', label: 'Hack Night' },
    },
    {
      key: 'today',
      space: 'scholarship-signal',
      by: 'dev',
      title: 'Scholarship Essay Clinic',
      description: 'Bring a draft (or a blank page). Peer reviewers help you tighten your personal statement.',
      startsAt: laterTodayStart,
      endsAt: new Date(laterTodayStart.getTime() + 90 * MIN),
      campus: 'BAR',
      location: 'Newman Vertical Campus, Room 14-220',
      capacity: 25,
      tags: ['scholarships', 'writing'],
      method: 'CODE',
      art: { shape: 'ticket', color: '#F5C518', glyph: 'SE', label: 'Essay Clinic' },
    },
    {
      key: 'tomorrow',
      space: 'city-tech-game-dev-guild',
      by: 'leo',
      title: 'Playtest Night',
      description: 'Bring a build, a paper prototype or just your opinions. Controllers and snacks provided.',
      startsAt: atLocal(1, 18),
      endsAt: atLocal(1, 20, 30),
      campus: 'CTY',
      location: 'Namm Hall, Room 1001',
      tags: ['games', 'free-food'],
      method: 'CODE',
      art: { shape: 'patch', color: '#E8432E', glyph: 'PT', label: 'Playtest Night' },
    },
    {
      key: 'twodays',
      space: 'csc-220-study-squad',
      by: 'maya',
      title: 'CSC 220 Midterm Review',
      description: 'Walk through the practice midterm together. Linked lists, stacks, queues and Big-O.',
      startsAt: atLocal(2, 16),
      endsAt: atLocal(2, 18),
      campus: 'HTR',
      location: 'Hunter West, Room 711',
      capacity: 12,
      tags: ['study', 'cs'],
      method: 'BUTTON',
      art: { shape: 'pin', color: '#138A4A', glyph: '220', label: 'Midterm Review' },
    },
    {
      key: 'past',
      space: 'hunter-cs-club',
      by: 'maya',
      title: 'Intro to Git Workshop',
      description: 'Commits, branches and pull requests without the panic. Laptops required.',
      startsAt: atLocal(-3, 18),
      endsAt: atLocal(-3, 20),
      campus: 'HTR',
      location: 'Hunter North, Room 1001',
      capacity: 40,
      tags: ['workshop', 'cs'],
      method: 'QR',
      art: { shape: 'stamp', color: '#8B8E91', glyph: 'GIT', label: 'Intro to Git' },
    },
  ];

  const event: Record<string, { id: string; badgeId: string }> = {};
  for (const [i, e] of events.entries()) {
    const created = await prisma.event.create({
      data: {
        space: { connect: { id: S(e.space) } },
        createdBy: { connect: { id: U(e.by) } },
        title: e.title,
        description: e.description,
        startsAt: e.startsAt,
        endsAt: e.endsAt,
        ...(e.campus ? { campus: { connect: { id: campus[e.campus]! } } } : {}),
        location: e.location,
        onlineUrl: e.onlineUrl ?? null,
        capacity: e.capacity ?? null,
        tags: e.tags,
        checkinMethod: e.method,
        checkinSecret: newCheckinSecret(),
        checkinCode: newCheckinCode(),
        createdAt: ago((10 - i) * DAY),
        badge: {
          create: {
            slug: `event-seed-${e.key}`,
            name: e.title,
            description: `Checked in at ${e.title}.`,
            type: 'EVENT',
            art: e.art,
          },
        },
      },
    });
    event[e.key] = { id: created.id, badgeId: created.badgeId };
  }
  const E = (k: string) => event[k]!;

  // RSVPs
  const rsvps: [string, string, 'GOING' | 'INTERESTED'][] = [
    ['live', 'amara', 'GOING'],
    ['live', 'leo', 'GOING'],
    ['live', 'dev', 'INTERESTED'],
    ['today', 'maya', 'GOING'],
    ['today', 'amara', 'GOING'],
    ['today', 'leo', 'INTERESTED'],
    ['tomorrow', 'maya', 'GOING'],
    ['tomorrow', 'dev', 'INTERESTED'],
    ['twodays', 'amara', 'GOING'],
    ['past', 'dev', 'GOING'],
    ['past', 'amara', 'GOING'],
    ['past', 'leo', 'GOING'],
  ];
  await prisma.eventRsvp.createMany({ data: rsvps.map(([e, u, status]) => ({ eventId: E(e).id, userId: U(u), status })) });

  // Check-ins (+ event badges)
  const checkins: [string, string, CheckinMethod, Date][] = [
    ['past', 'maya', 'QR', atLocal(-3, 18, 2)],
    ['past', 'dev', 'QR', atLocal(-3, 18, 5)],
    ['past', 'amara', 'QR', atLocal(-3, 18, 11)],
    ['past', 'leo', 'QR', atLocal(-3, 18, 20)],
    ['live', 'amara', 'QR', ago(25 * MIN)],
    ['live', 'leo', 'QR', ago(12 * MIN)],
  ];
  for (const [e, u, method, at] of checkins) {
    await prisma.eventCheckin.create({ data: { eventId: E(e).id, userId: U(u), method, checkedInAt: at } });
    await prisma.userBadge.create({ data: { userId: U(u), badgeId: E(e).badgeId, sourceEventId: E(e).id, earnedAt: at } });
  }

  // Posts
  type PostSeed = {
    key: string;
    by: string;
    space?: string;
    type?: 'POST' | 'LOST_FOUND' | 'SCHOLARSHIP' | 'EVENT_SHARE';
    body: string;
    meta?: Prisma.InputJsonValue;
    event?: string;
    anon?: boolean;
    at: Date;
  };
  const posts: PostSeed[] = [
    { key: 'maya-hello', by: 'maya', body: 'Hello Planet CUNY! CS at Hunter, looking for people to build things with. Say hi on my wall.', at: ago(20 * DAY) },
    { key: 'cs-linkedlist', by: 'maya', space: 'computer-science', body: 'Anyone else on the CSC 220 linked list set? The in-place reversal question is breaking my brain. Happy to compare approaches (ideas only, no code sharing).', at: ago(3 * HOUR) },
    { key: 'cs-sql', by: 'dev', space: 'computer-science', body: 'Hot take: learn SQL before any ORM. My finance internship interviews asked more SQL than Python.', at: ago(26 * HOUR) },
    { key: 'cs-portfolio', by: 'leo', space: 'computer-science', body: 'What do recruiters actually look at in a portfolio site? Mine is a single page with three game jam builds.', at: ago(2 * DAY) },
    { key: 'hack-live', by: 'maya', space: 'hunter-cs-club', type: 'EVENT_SHARE', event: 'live', body: 'Hack Night is live in Hunter North 1001. Pizza at 7. Check in at the door with the QR on the screen.', at: ago(28 * MIN) },
    { key: 'git-recap', by: 'maya', space: 'hunter-cs-club', body: 'Thanks to everyone who came to Intro to Git. Slides and the cheat sheet are pinned in the club drive.', at: ago(2 * DAY) },
    { key: 'lf-found', by: 'dev', space: 'baruch-lost-and-found', type: 'LOST_FOUND', meta: { lostFound: { status: 'FOUND', location: 'Newman Library, 7th floor' } }, body: 'Found: a blue water bottle with a Mets sticker. Turned it in to the library front desk.', at: ago(5 * HOUR) },
    { key: 'lf-lost', by: 'maya', space: 'baruch-lost-and-found', type: 'LOST_FOUND', meta: { lostFound: { status: 'LOST', location: 'Lexington Ave entrance' } }, body: 'Lost: black earbuds case near the Lexington entrance on Tuesday afternoon. Reward is eternal gratitude.', at: ago(30 * HOUR) },
    { key: 'sch-service', by: 'dev', space: 'scholarship-signal', type: 'SCHOLARSHIP', meta: { scholarship: { deadline: ymd(new Date(now.getTime() + 8 * DAY)), amount: '$2,500' } }, body: 'Deadline alert: a $2,500 community service scholarship closes next week. One short essay and one recommendation.', at: ago(7 * HOUR) },
    { key: 'sch-research', by: 'amara', space: 'scholarship-signal', type: 'SCHOLARSHIP', meta: { scholarship: { deadline: ymd(new Date(now.getTime() + 20 * DAY)), amount: 'Paid stipend' } }, body: 'Pre-health students: several summer research programs pay a stipend. We collected the ones open to sophomores. Ask questions below.', at: ago(2 * DAY) },
    { key: 'sch-clinic', by: 'dev', space: 'scholarship-signal', type: 'EVENT_SHARE', event: 'today', body: 'Essay Clinic is later today at Baruch. Drafts welcome, blank pages also welcome.', at: ago(4 * HOUR) },
    { key: 'study-review', by: 'maya', space: 'csc-220-study-squad', body: 'Midterm review is in two days at 4. Bring the practice midterm; I booked West 711.', at: ago(9 * HOUR) },
    { key: 'well-commute', by: 'leo', space: 'wellness-check-in', anon: true, body: 'Midterms plus a two-hour commute each way is a lot. How do you study on the train without feeling sick?', at: ago(6 * HOUR) },
    { key: 'well-counsel', by: 'amara', space: 'wellness-check-in', body: 'Reminder: most campuses have free counseling. You do not need to be in crisis to book a session.', at: ago(3 * DAY) },
    { key: 'guild-playtest', by: 'leo', space: 'city-tech-game-dev-guild', type: 'EVENT_SHARE', event: 'tomorrow', body: 'Playtest Night is tomorrow. Bring a build, a paper prototype or just your opinions.', at: ago(10 * HOUR) },
    { key: 'leo-jam', by: 'leo', body: 'Just shipped my first jam game: a 90-second subway delay simulator. You are welcome.', at: ago(4 * DAY) },
    { key: 'amara-orgo', by: 'amara', body: 'Survived orgo lab. Celebrating with a bacon egg and cheese.', at: ago(22 * HOUR) },
  ];

  const post: Record<string, string> = {};
  for (const p of posts) {
    const created = await prisma.post.create({
      data: {
        authorId: U(p.by),
        spaceId: p.space ? S(p.space) : null,
        type: p.type ?? 'POST',
        body: p.body,
        meta: p.meta ?? {},
        eventId: p.event ? E(p.event).id : null,
        isAnonymous: !!p.anon,
        createdAt: p.at,
      },
    });
    post[p.key] = created.id;
  }
  const P = (k: string) => post[k]!;

  // Reactions
  const reactions: [string, string, 'LIKE' | 'UP' | 'DOWN'][] = [
    ['cs-linkedlist', 'dev', 'UP'], ['cs-linkedlist', 'leo', 'UP'], ['cs-linkedlist', 'amara', 'LIKE'],
    ['cs-sql', 'maya', 'UP'], ['cs-sql', 'leo', 'DOWN'], ['cs-sql', 'amara', 'LIKE'],
    ['cs-portfolio', 'maya', 'UP'], ['cs-portfolio', 'dev', 'UP'],
    ['hack-live', 'dev', 'LIKE'], ['hack-live', 'amara', 'LIKE'], ['hack-live', 'leo', 'LIKE'],
    ['lf-found', 'maya', 'LIKE'],
    ['sch-service', 'maya', 'LIKE'], ['sch-service', 'amara', 'LIKE'], ['sch-service', 'leo', 'LIKE'],
    ['sch-research', 'maya', 'LIKE'],
    ['well-commute', 'maya', 'UP'], ['well-commute', 'amara', 'UP'], ['well-commute', 'dev', 'UP'],
    ['well-counsel', 'leo', 'UP'], ['well-counsel', 'maya', 'UP'],
    ['leo-jam', 'maya', 'LIKE'], ['leo-jam', 'amara', 'LIKE'],
    ['amara-orgo', 'dev', 'LIKE'], ['maya-hello', 'dev', 'LIKE'],
  ];
  await prisma.reaction.createMany({ data: reactions.map(([p, u, kind]) => ({ postId: P(p), userId: U(u), kind })) });

  // Comments (threaded)
  const c1 = await prisma.comment.create({ data: { postId: P('cs-linkedlist'), authorId: U('dev'), body: 'Draw it with three pointers: prev, current, next. It clicked for me on paper first.', createdAt: ago(2 * HOUR) } });
  await prisma.comment.create({ data: { postId: P('cs-linkedlist'), authorId: U('maya'), parentId: c1.id, body: 'Paper first. Noted. Thank you!', createdAt: ago(100 * MIN) } });
  await prisma.comment.create({ data: { postId: P('cs-linkedlist'), authorId: U('leo'), body: 'The trick is saving next before you overwrite the pointer.', createdAt: ago(90 * MIN) } });
  await prisma.comment.create({ data: { postId: P('cs-sql'), authorId: U('maya'), body: 'Agree. Window functions came up in two of my interviews.', createdAt: ago(20 * HOUR) } });
  const c5 = await prisma.comment.create({ data: { postId: P('well-commute'), authorId: U('amara'), body: 'Audio helps me: recorded lectures or reading flashcards out loud in my head. Eyes on the horizon.', createdAt: ago(5 * HOUR) } });
  await prisma.comment.create({ data: { postId: P('well-commute'), authorId: U('dev'), parentId: c5.id, isAnonymous: true, body: 'Same. Also sitting facing forward makes a big difference.', createdAt: ago(4 * HOUR) } });
  await prisma.comment.create({ data: { postId: P('sch-research'), authorId: U('maya'), body: 'Are any of these open to CS majors doing bioinformatics?', createdAt: ago(40 * HOUR) } });
  await prisma.comment.create({ data: { postId: P('leo-jam'), authorId: U('maya'), body: 'The announcement voice is too accurate.', createdAt: ago(3 * DAY) } });

  // Connections
  const connections: [string, string, 'ACCEPTED' | 'PENDING'][] = [
    ['maya', 'dev', 'ACCEPTED'],
    ['amara', 'maya', 'ACCEPTED'],
    ['dev', 'amara', 'ACCEPTED'],
    ['leo', 'amara', 'ACCEPTED'],
    ['leo', 'maya', 'PENDING'],
  ];
  for (const [a, b, status] of connections) {
    await prisma.connection.create({
      data: { requesterId: U(a), addresseeId: U(b), status, createdAt: ago(10 * DAY), respondedAt: status === 'ACCEPTED' ? ago(9 * DAY) : null },
    });
  }

  // Card deck
  await prisma.cardSave.create({ data: { userId: U('maya'), savedUserId: U('leo'), metAtEventId: E('past').id, savedAt: atLocal(-3, 19) } });
  await prisma.cardSave.create({ data: { userId: U('dev'), savedUserId: U('amara'), savedAt: ago(8 * DAY) } });

  // Wall notes
  const notes: [owner: string, author: string, body: string, color: string | null, status: 'VISIBLE' | 'PENDING', pinned: boolean][] = [
    ['maya', 'dev', 'Thanks for carrying our hackathon team. Same time next semester?', '#F5C518', 'VISIBLE', true],
    ['maya', 'amara', 'Your bot that texts you when the Q is late should be a startup.', '#9B3FB5', 'VISIBLE', false],
    ['dev', 'maya', 'Best study buddy in Midtown. Spreadsheets have never been this fun.', '#1C3FAA', 'VISIBLE', false],
    ['dev', 'leo', 'You still owe me a rematch.', '#FF6319', 'PENDING', false],
    ['amara', 'leo', 'Thanks for the flashcard tips before my exam!', '#138A4A', 'VISIBLE', false],
    ['leo', 'amara', 'The subway game made my whole commute.', null, 'VISIBLE', false],
  ];
  for (const [owner, author, body, color, status, pinned] of notes) {
    await prisma.wallNote.create({ data: { profileUserId: U(owner), authorId: U(author), body, color, status, pinned, createdAt: ago(2 * DAY) } });
  }

  // Achievement and role badges
  for (const k of ['maya', 'dev', 'amara', 'leo']) {
    await prisma.userBadge.create({ data: { userId: U(k), badgeId: sysBadge['first-post']!, earnedAt: ago(20 * DAY) } });
  }
  for (const k of ['amara', 'maya']) {
    await prisma.userBadge.create({ data: { userId: U(k), badgeId: sysBadge['club-officer']!, earnedAt: ago(25 * DAY) } });
  }

  // Pinned badges for Maya
  await prisma.userBadge.update({ where: { userId_badgeId: { userId: U('maya'), badgeId: E('past').badgeId } }, data: { pinned: true, pinOrder: 0 } });
  await prisma.userBadge.update({ where: { userId_badgeId: { userId: U('maya'), badgeId: sysBadge['first-post']! } }, data: { pinned: true, pinOrder: 1 } });

  // A few unread notifications for Maya
  const mini = async (k: string) => {
    const u = await prisma.user.findUniqueOrThrow({
      where: { id: U(k) },
      select: { id: true, username: true, displayName: true, avatarUrl: true, pronouns: true, theme: true, campus: { select: { code: true, name: true, shortName: true, borough: true, type: true } } },
    });
    return { id: u.id, username: u.username, displayName: u.displayName, avatarUrl: u.avatarUrl, pronouns: u.pronouns, campus: u.campus, accent: (u.theme as { accent: string }).accent };
  };
  await prisma.notification.createMany({
    data: [
      { userId: U('maya'), type: 'CONNECTION_REQUEST', payload: { message: 'Leo Brandt wants to connect', link: '/connections', actor: await mini('leo') }, createdAt: ago(3 * HOUR) },
      { userId: U('maya'), type: 'SPACE_JOIN_REQUEST', payload: { message: 'Leo Brandt asked to join CSC 220 Study Squad', link: '/s/csc-220-study-squad/members?status=PENDING', actor: await mini('leo') }, createdAt: ago(2 * HOUR) },
      { userId: U('maya'), type: 'POST_COMMENT', payload: { message: 'Dev Raman commented on your post', link: `/posts/${P('cs-linkedlist')}`, actor: await mini('dev'), postId: P('cs-linkedlist') }, createdAt: ago(2 * HOUR) },
      { userId: U('maya'), type: 'WALL_NOTE', payload: { message: 'Amara Okoye left a note on your wall', link: '/u/maya#wall', actor: await mini('amara') }, createdAt: ago(2 * DAY), readAt: ago(DAY) },
    ],
  });

  const counts = await Promise.all([
    prisma.campus.count(),
    prisma.user.count(),
    prisma.space.count(),
    prisma.event.count(),
    prisma.post.count(),
    prisma.badge.count(),
  ]);
  console.log(
    `Done: ${counts[0]} campuses, ${counts[1]} students, ${counts[2]} spaces, ${counts[3]} events, ${counts[4]} posts, ${counts[5]} badges.`,
  );
  console.log('Log in as maya.demo@login.cuny.edu / planetcuny (also dev, amara, leo).');
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
