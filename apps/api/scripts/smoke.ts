/**
 * End-to-end smoke test against a running API.
 *
 *   npm run db:reset      # fresh seed (this test adds data)
 *   npm run dev:api       # in another terminal
 *   npm run smoke
 *
 * It talks to http://localhost:4000 (override with API_URL) as the demo students and checks
 * auth, privacy, minors, spaces, posts, wall notes, events, QR check-in, badges, sockets and uploads.
 * It writes to the database. Re-seed afterwards with `npm run db:reset` for a clean demo.
 */
import '../src/config/env.js';
import { createHash } from 'node:crypto';
import sharp from 'sharp';
import { io as ioClient, type Socket } from 'socket.io-client';
import { prisma } from '../src/lib/prisma.js';

const API = process.env.API_URL ?? 'http://localhost:4000';
let passed = 0;
let failed = 0;

function check(name: string, cond: unknown, extra?: unknown) {
  if (cond) {
    passed++;
    console.log(`  ✓ ${name}`);
  } else {
    failed++;
    console.log(`  ✗ ${name}`, extra !== undefined ? JSON.stringify(extra).slice(0, 400) : '');
  }
}

class Client {
  cookie = '';
  constructor(public name: string) {}
  async req<T = any>(method: string, path: string, body?: unknown): Promise<{ status: number; data: T; error?: { code: string; message: string } }> {
    const isForm = body instanceof FormData;
    const res = await fetch(`${API}/api${path}`, {
      method,
      headers: {
        ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
        ...(this.cookie ? { Cookie: this.cookie } : {}),
      },
      body: body ? (isForm ? body : JSON.stringify(body)) : undefined,
    });
    const set = res.headers.getSetCookie?.() ?? [];
    for (const c of set) {
      const pair = c.split(';')[0]!;
      if (pair.startsWith('pc_session=')) this.cookie = pair.endsWith('=') ? '' : pair;
    }
    const type = res.headers.get('content-type') ?? '';
    const json: any = type.includes('json') ? await res.json() : { data: await res.text() };
    return { status: res.status, data: json.data, error: json.error };
  }
  get = <T = any>(p: string) => this.req<T>('GET', p);
  post = <T = any>(p: string, b?: unknown) => this.req<T>('POST', p, b ?? {});
  patch = <T = any>(p: string, b?: unknown) => this.req<T>('PATCH', p, b ?? {});
  put = <T = any>(p: string, b?: unknown) => this.req<T>('PUT', p, b ?? {});
  del = <T = any>(p: string) => this.req<T>('DELETE', p);
  async login(email: string) {
    const r = await this.post('/auth/login', { email, password: 'planetcuny' });
    if (r.status !== 200) throw new Error(`login failed for ${email}: ${JSON.stringify(r.error)}`);
    return r.data;
  }
  socket(): Promise<Socket> {
    return new Promise((resolve, reject) => {
      const s = ioClient(API, { transports: ['websocket'], extraHeaders: { Cookie: this.cookie }, reconnection: false });
      s.on('connect', () => resolve(s));
      s.on('connect_error', reject);
    });
  }
}

function waitFor<T>(socket: Socket, event: string, pred: (p: T) => boolean = () => true, ms = 4000): Promise<T | null> {
  return new Promise((resolve) => {
    const timer = setTimeout(() => {
      socket.off(event, handler);
      resolve(null);
    }, ms);
    const handler = (p: T) => {
      if (pred(p)) {
        clearTimeout(timer);
        socket.off(event, handler);
        resolve(p);
      }
    };
    socket.on(event, handler);
  });
}

const emit = (s: Socket, ev: string, arg: string) => new Promise<{ ok: boolean }>((r) => s.emit(ev, arg, r));
const sha256 = (s: string) => createHash('sha256').update(s).digest('hex');

async function signupVerified(email: string, username: string, birthYear: number) {
  const c = new Client(username);
  const r = await c.post('/auth/signup', { email, password: 'testing123', username, displayName: `Test ${username}`, birthYear });
  if (r.status !== 201) throw new Error(`signup ${username}: ${JSON.stringify(r.error)}`);
  // The real code is printed in the API terminal; for the test we set a known one.
  await prisma.user.update({ where: { email }, data: { verifyCodeHash: sha256('424242') } });
  const v = await c.post('/auth/verify', { email, code: '424242' });
  if (v.status !== 200) throw new Error(`verify ${username}: ${JSON.stringify(v.error)}`);
  return c;
}

async function main() {
  const stamp = Date.now().toString(36).slice(-5);
  const thisYear = new Date().getFullYear();

  console.log('\nHealth and public');
  const anon = new Client('anon');
  const health = await anon.get('/health');
  check('GET /health ok with db up', health.status === 200 && health.data.db === 'up', health);
  const campuses = await anon.get('/campuses');
  check('25 campuses, public', campuses.status === 200 && campuses.data.length === 25, campuses.data?.length);
  check('protected route needs a session', (await anon.get('/feed')).status === 401);

  console.log('\nAuth');
  const maya = new Client('maya');
  const dev = new Client('dev');
  const amara = new Client('amara');
  const leo = new Client('leo');
  const meMaya = await maya.login('maya.demo@login.cuny.edu');
  await dev.login('dev.demo@login.cuny.edu');
  await amara.login('amara.demo@login.cuny.edu');
  await leo.login('leo.demo@login.cuny.edu');
  check('login returns Me with serial', /^PC-[A-Z0-9]{6}$/.test(meMaya.serial), meMaya.serial);
  check('GET /auth/me', (await maya.get('/auth/me')).data.username === 'maya');
  const wrongPw = await anon.post('/auth/login', { email: 'maya.demo@login.cuny.edu', password: 'nope' });
  check('wrong password -> INVALID_CREDENTIALS', wrongPw.error?.code === 'INVALID_CREDENTIALS');
  const badDomain = await anon.post('/auth/signup', { email: `x${stamp}@gmail.com`, password: 'testing123', username: `x${stamp}`, displayName: 'X', birthYear: 2000 });
  check('non-cuny email -> EMAIL_DOMAIN', badDomain.error?.code === 'EMAIL_DOMAIN', badDomain.error);
  const lookalike = await anon.post('/auth/signup', { email: `x${stamp}@notcuny.edu`, password: 'testing123', username: `x${stamp}`, displayName: 'X', birthYear: 2000 });
  check('lookalike domain notcuny.edu rejected', lookalike.error?.code === 'EMAIL_DOMAIN', lookalike.error);
  const reserved = await anon.post('/auth/signup', { email: `r${stamp}@hunter.cuny.edu`, password: 'testing123', username: 'admin', displayName: 'X', birthYear: 2000 });
  check('reserved username -> USERNAME_RESERVED', reserved.error?.code === 'USERNAME_RESERVED', reserved.error);

  const newEmail = `new${stamp}@hunter.cuny.edu`;
  const fresh = new Client('fresh');
  const su = await fresh.post('/auth/signup', { email: newEmail, password: 'testing123', username: `new_${stamp}`, displayName: 'New Student', birthYear: 2002 });
  check('signup 201 with hint', su.status === 201 && !!su.data.hint, su);
  const row = await prisma.user.findUnique({ where: { email: newEmail } });
  check('code stored as sha256, expires ~15 min', !!row?.verifyCodeHash && row.verifyCodeHash.length === 64 && Math.abs(row.verifyCodeExpires!.getTime() - Date.now() - 15 * 60000) < 60000);
  const loginUnverified = await fresh.post('/auth/login', { email: newEmail, password: 'testing123' });
  check('unverified login -> EMAIL_NOT_VERIFIED', loginUnverified.error?.code === 'EMAIL_NOT_VERIFIED');
  await prisma.user.update({ where: { email: newEmail }, data: { verifyCodeHash: sha256('111111') } });
  const wrongCode = await fresh.post('/auth/verify', { email: newEmail, code: '222222' });
  check('wrong code -> INVALID_CODE', wrongCode.error?.code === 'INVALID_CODE');
  const okCode = await fresh.post('/auth/verify', { email: newEmail, code: '111111' });
  check('verify sets session cookie', okCode.status === 200 && fresh.cookie.startsWith('pc_session='));
  const onboard = await fresh.patch('/users/me', { campusCode: 'HTR', major: 'Math', interests: ['chess'], onboarded: true, theme: { preset: 'night', accent: '#138A4A', pattern: 'stars' } });
  check('onboarding PATCH /users/me', onboard.data?.campus?.code === 'HTR' && onboard.data.onboarded && onboard.data.theme.preset === 'night', onboard.error);
  const badTheme = await fresh.patch('/users/me', { theme: { preset: 'night', accent: '#123456', pattern: 'stars' } });
  check('theme accent outside the 7 colors rejected', badTheme.status === 400);
  const sugg = await fresh.get('/users/me/suggestions');
  check('suggestions return spaces/events/people', Array.isArray(sugg.data?.spaces) && sugg.data.spaces.length > 0, sugg.error);
  const logout = await fresh.post('/auth/logout');
  check('logout clears cookie', logout.status === 200 && fresh.cookie === '');

  console.log('\nMinors');
  const minor = await signupVerified(`minor${stamp}@login.cuny.edu`, `minor_${stamp}`, thisYear - 16);
  await minor.patch('/users/me', { campusCode: 'HTR', interests: ['robotics'], onboarded: true });
  const minorMe = await minor.get('/auth/me');
  check('isMinor true for age ≤ 18', minorMe.data.isMinor === true);
  const discover = await maya.get('/cards/discover?limit=50');
  check('minor hidden from Meet Students', !discover.data.items.some((c: any) => c.user.username === `minor_${stamp}`));
  check('Meet Students excludes self', !discover.data.items.some((c: any) => c.user.username === 'maya'));
  const searchMinor = await maya.get(`/search?q=minor_${stamp}&type=people`);
  check('minor hidden from people search', searchMinor.data.people.length === 0, searchMinor.data);
  const noteMinor = await maya.post(`/users/minor_${stamp}/notes`, { body: 'hi' });
  check('non-connection cannot note a minor', noteMinor.error?.code === 'NOTES_CONNECTIONS_ONLY', noteMinor.error);
  const minorProfile = await maya.get(`/users/minor_${stamp}`);
  check('minor profile canLeaveNote=false for non-connection', minorProfile.data.canLeaveNote === false);

  console.log('\nProfiles and visibility');
  const leoCard = await maya.get('/users/leo/card');
  check('student card has serial, ≤3 badges/spaces, qrPath', /^PC-/.test(leoCard.data.serial) && leoCard.data.topBadges.length <= 3 && leoCard.data.topSpaces.length <= 3 && leoCard.data.qrPath === '/connect/leo', leoCard.data);
  check('relationship INCOMING (leo asked maya)', leoCard.data.relationship.connection === 'INCOMING');
  await amara.patch('/users/me', { visibility: 'CONNECTIONS' });
  const restricted = await minor.get('/users/amara');
  check('CONNECTIONS profile is restricted to strangers', restricted.data.restricted === true && !('bio' in restricted.data), restricted.data);
  const restrictedCard = await minor.get('/users/amara/card');
  check('restricted card hides serial/major', restrictedCard.data.restricted && restrictedCard.data.serial === null && restrictedCard.data.major === null);
  const full = await maya.get('/users/amara');
  check('connection sees full profile', full.data.restricted === false && !!full.data.bio);
  check('restricted posts endpoint -> 403', (await minor.get('/users/amara/posts')).status === 403);
  await amara.patch('/users/me', { visibility: 'CUNY' });
  const pinsTooMany = await maya.put('/users/me/badges/pins', { badgeIds: ['a', 'b', 'c', 'd', 'e', 'f', 'g'] });
  check('more than 6 pins rejected', pinsTooMany.status === 400);
  const mayaBadges = await maya.get('/users/maya/badges');
  const pinIds = mayaBadges.data.slice(0, 2).map((b: any) => b.badge.id);
  const pins = await maya.put('/users/me/badges/pins', { badgeIds: pinIds.reverse() });
  check('pin badges in order', pins.data[0].badge.id === pinIds[0] && pins.data[0].pinned, pins.error);

  console.log('\nConnections and Card Deck');
  const conns = await maya.get('/connections');
  const incoming = conns.data.incoming.find((c: any) => c.user.username === 'leo');
  check('incoming request from leo', !!incoming);
  const accepted = await maya.patch(`/connections/${incoming.id}`, { action: 'accept' });
  check('accept connection', accepted.data.status === 'ACCEPTED');
  const save = await amara.post('/cards/save', { username: 'leo' });
  check('save card to deck', save.status === 201 && save.data.card.user.username === 'leo');
  const deck = await maya.get('/cards/deck');
  check('maya deck has leo met at an event', deck.data.some((d: any) => d.card.user.username === 'leo' && d.metAt));

  console.log('\nWall notes');
  const pending = await leo.post('/users/dev/notes', { body: `Approval test ${stamp}`, color: '#FF6319' });
  check('APPROVAL wall -> PENDING note', pending.data.status === 'PENDING', pending.error);
  const tooLong = await leo.post('/users/maya/notes', { body: 'x'.repeat(281) });
  check('note > 280 chars rejected', tooLong.status === 400);
  const mayaSeesBefore = await maya.get('/users/dev/notes');
  check('others do not see pending notes', !mayaSeesBefore.data.some((n: any) => n.id === pending.data.id));
  const devNotes = await dev.get('/users/dev/notes');
  check('owner sees pending note', devNotes.data.some((n: any) => n.id === pending.data.id && n.canModerate));
  await dev.patch(`/notes/${pending.data.id}`, { status: 'VISIBLE', pinned: true });
  const mayaSeesAfter = await maya.get('/users/dev/notes');
  check('approved + pinned note visible first', mayaSeesAfter.data[0]?.id === pending.data.id);
  check('non-owner cannot moderate', (await maya.patch(`/notes/${pending.data.id}`, { status: 'HIDDEN' })).status === 403);
  check('author can delete own note', (await leo.del(`/notes/${pending.data.id}`)).status === 200);
  check('cannot note own wall', (await maya.post('/users/maya/notes', { body: 'me' })).status === 403);

  console.log('\nSpaces');
  const spaces = await dev.get('/spaces');
  check('list spaces', spaces.data.length >= 7);
  const squad = await dev.get('/spaces/csc-220-study-squad');
  check('private group visible but canView=false', squad.data.visibility === 'PRIVATE' && squad.data.permissions.canView === false && squad.data.permissions.joinAction === 'REQUEST');
  check('private posts hidden from non-members', (await dev.get('/spaces/csc-220-study-squad/posts')).status === 403);
  check('private members hidden from non-members', (await dev.get('/spaces/csc-220-study-squad/members')).status === 403);
  const devEvents = await dev.get('/events?when=upcoming');
  check('private event hidden from non-members', !devEvents.data.some((e: any) => e.title === 'CSC 220 Midterm Review'));
  const reqJoin = await dev.post('/spaces/csc-220-study-squad/join');
  check('request to join -> PENDING', reqJoin.data.membership?.status === 'PENDING');
  const pendingList = await maya.get('/spaces/csc-220-study-squad/members?status=PENDING');
  const devPending = pendingList.data.find((m: any) => m.user.username === 'dev');
  check('moderator sees join requests', !!devPending);
  await maya.patch(`/spaces/csc-220-study-squad/members/${devPending.user.id}`, { status: 'ACTIVE' });
  check('approved member can read private posts', (await dev.get('/spaces/csc-220-study-squad/posts')).status === 200);
  const devSock = await dev.socket();
  const badgeWait = waitFor<any>(devSock, 'badge:earned', (b) => b.badge.slug === 'club-officer');
  const promote = await maya.patch(`/spaces/csc-220-study-squad/members/${devPending.user.id}`, { role: 'MODERATOR' });
  check('promote to MODERATOR', promote.data.role === 'MODERATOR', promote.error);
  check('Club Officer badge pushed over socket', !!(await badgeWait));
  check('invite-only/forum: follow only works on pages', (await dev.post('/spaces/computer-science/follow')).status === 400);
  const follow = await amara.post('/spaces/hunter-cs-club/follow');
  check('follow a page -> FOLLOWER', follow.data.membership?.role === 'FOLLOWER');
  const created = await leo.post('/spaces', { type: 'GROUP', name: `Commute Crew ${stamp}`, joinPolicy: 'INVITE', visibility: 'PRIVATE', campusCode: 'CTY' });
  check('create invite-only group (creator = OWNER)', created.status === 201 && created.data.membership.role === 'OWNER', created.error);
  check('invite-only join refused', (await maya.post(`/spaces/${created.data.slug}/join`)).status === 403);
  const added = await leo.post(`/spaces/${created.data.slug}/members`, { username: 'maya' });
  check('moderator adds member by username', added.status === 201 && added.data.status === 'ACTIVE', added.error);

  console.log('\nPosts, reactions, comments, sockets');
  const watch = await emit(devSock, 'space:watch', 'computer-science');
  check('socket joins space room', watch.ok);
  const privWatch = await emit(await leo.socket(), 'space:watch', 'csc-220-study-squad');
  check('socket refuses private room for non-member', !privWatch.ok);
  const postWait = waitFor<any>(devSock, 'post:new', (p) => p.slug === 'computer-science');
  const newPost = await maya.post('/spaces/computer-science/posts', { body: `Smoke test post ${stamp} #cuny` });
  check('create forum post', newPost.status === 201 && newPost.data.isMine, newPost.error);
  const pushed = await postWait;
  check('post:new pushed to space room (neutral)', pushed?.post.id === newPost.data.id && pushed.post.myReactions.length === 0);
  const autoJoin = await amara.post('/spaces/computer-science/posts', { body: 'Forum auto-join test' });
  check('posting in a forum auto-joins', autoJoin.status === 201 && (await amara.get('/spaces/computer-science')).data.membership?.status === 'ACTIVE');
  check('post > 500 chars rejected', (await maya.post('/posts', { body: 'x'.repeat(501) })).status === 400);
  check('5 images rejected', (await maya.post('/posts', { body: 'imgs', media: Array(5).fill({ url: '/uploads/2026-01/a.webp', width: 1, height: 1 }) })).status === 400);
  check('anonymous outside forum rejected', (await maya.post('/spaces/baruch-lost-and-found/posts', { body: 'anon?', isAnonymous: true })).status === 400);
  check('follower cannot post on a page', (await dev.post('/spaces/hunter-cs-club/posts', { body: 'hi' })).status === 403);
  const anonPost = await leo.post('/spaces/wellness-check-in/posts', { body: `Anonymous smoke ${stamp}`, isAnonymous: true });
  check('anonymous forum post', anonPost.status === 201 && anonPost.data.isAnonymous, anonPost.error);
  const asDev = await dev.get(`/posts/${anonPost.data.id}`);
  check('members do not see anonymous author', asDev.data.author === null);
  const asMod = await maya.get(`/posts/${anonPost.data.id}`);
  check('moderator sees anonymous author', asMod.data.author?.username === 'leo');
  const lf = await dev.post('/spaces/baruch-lost-and-found/posts', { body: 'Found keys', type: 'LOST_FOUND', meta: { lostFound: { status: 'FOUND', location: 'Lobby' } } });
  check('LOST_FOUND post with meta', lf.data?.meta?.lostFound?.status === 'FOUND', lf.error);
  check('LOST_FOUND without meta rejected', (await dev.post('/spaces/baruch-lost-and-found/posts', { body: 'x', type: 'LOST_FOUND' })).status === 400);
  const up = await dev.post(`/posts/${newPost.data.id}/react`, { kind: 'UP' });
  const down = await dev.post(`/posts/${newPost.data.id}/react`, { kind: 'DOWN' });
  check('UP then DOWN is exclusive', up.data.counts.up === 1 && down.data.counts.up === 0 && down.data.counts.down === 1 && down.data.myReactions.join() === 'DOWN');
  const like = await dev.post(`/posts/${newPost.data.id}/react`, { kind: 'LIKE' });
  check('LIKE is independent', like.data.counts.likes === 1 && like.data.myReactions.length === 2);
  const unlike = await dev.post(`/posts/${newPost.data.id}/react`, { kind: 'LIKE' });
  check('react again toggles off', unlike.data.counts.likes === 0);
  const mayaSock = await maya.socket();
  const notifWait = waitFor<any>(mayaSock, 'notification:new', (n) => n.type === 'POST_COMMENT');
  const c1 = await dev.post(`/posts/${newPost.data.id}/comments`, { body: 'Top-level comment' });
  check('author notified of comment over socket', (await notifWait)?.payload.actor.username === 'dev');
  const c2 = await leo.post(`/posts/${newPost.data.id}/comments`, { body: 'Reply', parentId: c1.data.id });
  check('threaded reply', c2.status === 201 && c2.data.parentId === c1.data.id);
  const tree = await maya.get(`/posts/${newPost.data.id}/comments`);
  check('comments returned as tree', tree.data[0].replies[0].id === c2.data.id);
  await dev.del(`/comments/${c1.data.id}`);
  const tree2 = await maya.get(`/posts/${newPost.data.id}/comments`);
  check('deleted parent kept as [deleted] for thread', tree2.data[0].deleted && tree2.data[0].body === '[deleted]' && tree2.data[0].replies.length === 1);
  const edited = await maya.patch(`/posts/${newPost.data.id}`, { body: 'Edited body' });
  check('author edits post', edited.data.body === 'Edited body' && !!edited.data.editedAt);
  check('others cannot edit', (await dev.patch(`/posts/${newPost.data.id}`, { body: 'hack' })).status === 403);

  console.log('\nFeed');
  for (const tab of ['following', 'campus', 'all', 'trending']) {
    const f = await maya.get(`/feed?tab=${tab}&limit=5`);
    check(`feed tab=${tab}`, f.status === 200 && Array.isArray(f.data.items), f.error);
  }
  const page1 = await maya.get('/feed?tab=all&limit=3');
  const page2 = await maya.get(`/feed?tab=all&limit=3&before=${encodeURIComponent(page1.data.nextCursor)}`);
  check('cursor pagination with before', page1.data.nextCursor && page2.data.items.length > 0 && page2.data.items[0].createdAt < page1.data.items[2].createdAt);
  const allFeedDev = await leo.get('/feed?tab=all&limit=50');
  check('feed excludes private group posts for non-members', !allFeedDev.data.items.some((p: any) => p.space?.slug === 'csc-220-study-squad'));
  const trending = await maya.get('/feed?tab=trending&limit=50');
  const rank = (p: any) => p.counts.score + p.counts.likes + 2 * p.counts.comments;
  check('trending sorted by score + likes + 2×comments', trending.data.items.every((p: any, i: number, a: any[]) => i === 0 || rank(a[i - 1]) >= rank(p)));

  console.log('\nEvents and check-in');
  const live = await maya.get('/events?when=now');
  const hack = live.data.find((e: any) => e.title === 'Hack Night: Build a Bot');
  check('live event in when=now', hack?.status === 'LIVE' && hack.checkinWindow.isOpen);
  check('organizer canManage', hack?.canManage === true);
  for (const w of ['today', 'week', 'upcoming', 'past']) {
    const r = await maya.get(`/events?when=${w}`);
    check(`events when=${w}`, r.status === 200 && r.data.length > 0, r.data?.length);
  }
  check('campus filter', (await maya.get('/events?when=upcoming&campus=CTY')).data.every((e: any) => e.campus?.code === 'CTY'));
  check('tag filter', (await maya.get('/events?when=upcoming&tag=free-food')).data.every((e: any) => e.tags.includes('free-food')));
  check('attendee cannot open station', (await dev.get(`/events/${hack.id}/checkin-code`)).status === 403);
  const station = await maya.get(`/events/${hack.id}/checkin-code`);
  check('station returns rotating QR', station.data.method === 'QR' && station.data.qr.token.length === 22 && station.data.qr.path.startsWith(`/checkin/${hack.id}?t=`));
  const roomOk = await emit(devSock, 'event:watch', hack.id);
  check('socket joins event room', roomOk.ok);
  const countWait = waitFor<any>(devSock, 'event:checkin-count', (p) => p.eventId === hack.id);
  const evBadgeWait = waitFor<any>(devSock, 'badge:earned', (b) => b.badge.eventId === hack.id);
  check('wrong method -> WRONG_METHOD', (await dev.post(`/events/${hack.id}/checkin`, { method: 'BUTTON' })).error?.code === 'WRONG_METHOD');
  check('bad QR token -> CHECKIN_INVALID', (await dev.post(`/events/${hack.id}/checkin`, { method: 'QR', token: 'x'.repeat(22) })).error?.code === 'CHECKIN_INVALID');
  const ci = await dev.post(`/events/${hack.id}/checkin`, { method: 'QR', token: station.data.qr.token });
  check('QR check-in succeeds, awards event badge', ci.status === 201 && ci.data.badge.badge.eventId === hack.id, ci.error);
  const count = await countWait;
  check('live count pushed over socket', count?.count === ci.data.count && ci.data.count === hack.counts.checkins + 1, { count, ci: ci.data?.count });
  check('badge:earned pushed for event badge', !!(await evBadgeWait));
  check('double check-in -> ALREADY_CHECKED_IN', (await dev.post(`/events/${hack.id}/checkin`, { method: 'QR', token: station.data.qr.token })).error?.code === 'ALREADY_CHECKED_IN');
  const today = (await maya.get('/events?when=today')).data.find((e: any) => e.title === 'Scholarship Essay Clinic');
  const closed = await maya.post(`/events/${today.id}/checkin`, { method: 'CODE', code: '000000' });
  check('check-in outside window -> CHECKIN_CLOSED (or wrong code if open)', ['CHECKIN_CLOSED', 'CHECKIN_INVALID'].includes(closed.error?.code ?? ''), closed.error);
  const attendees = await maya.get(`/events/${hack.id}/attendees`);
  check('organizer sees attendees', attendees.data.some((a: any) => a.user.username === 'dev'));
  const attended = await maya.get('/users/dev/events-attended');
  check('events attended on profile', attended.data.some((a: any) => a.event.id === hack.id));

  const start = new Date(Date.now() + 2 * 60000).toISOString();
  const end = new Date(Date.now() + 62 * 60000).toISOString();
  const newEvent = await maya.post('/spaces/hunter-cs-club/events', { title: `Smoke Event ${stamp}`, startsAt: start, endsAt: end, capacity: 1, checkinMethod: 'BUTTON', tags: ['test'] });
  check('create event auto-creates EVENT badge', newEvent.status === 201 && newEvent.data.badge.type === 'EVENT' && newEvent.data.badge.art.label.length <= 24, newEvent.error);
  check('forums cannot host events', (await maya.post('/spaces/computer-science/events', { title: 'Nope', startsAt: start, endsAt: end })).status === 403);
  check('followers cannot create events', (await dev.post('/spaces/hunter-cs-club/events', { title: 'Nope', startsAt: start, endsAt: end })).status === 403);
  const g1 = await dev.post(`/events/${newEvent.data.id}/rsvp`, { status: 'GOING' });
  check('RSVP GOING', g1.data.myRsvp === 'GOING' && g1.data.isFull);
  const full2 = await amara.post(`/events/${newEvent.data.id}/rsvp`, { status: 'GOING' });
  check('capacity enforced -> EVENT_FULL', full2.error?.code === 'EVENT_FULL');
  check('INTERESTED allowed when full', (await amara.post(`/events/${newEvent.data.id}/rsvp`, { status: 'INTERESTED' })).data.myRsvp === 'INTERESTED');
  const button = await amara.post(`/events/${newEvent.data.id}/checkin`, { method: 'BUTTON' });
  check('BUTTON check-in works 15 min before start', button.status === 201, button.error);
  const icsRes = await fetch(`${API}/api/events/${newEvent.data.id}/ics`, { headers: { Cookie: maya.cookie } });
  check('ICS export', icsRes.headers.get('content-type')?.includes('text/calendar') && (await icsRes.text()).includes('BEGIN:VEVENT'));
  const cancel = await maya.del(`/events/${newEvent.data.id}`);
  check('cancel event', cancel.data.status === 'CANCELLED');

  console.log('\nAchievements');
  // Give dev 4 more check-ins (5 total) across campuses to unlock Regular Rider + Campus Hopper.
  const otherCampuses = ['BAR', 'QC', 'CTY', 'LEH'];
  for (const code of otherCampuses) {
    const e = await maya.post('/spaces/hunter-cs-club/events', { title: `Hop ${code} ${stamp}`, startsAt: start, endsAt: end, campusCode: code, checkinMethod: 'BUTTON' });
    const r = await dev.post(`/events/${e.data.id}/checkin`, { method: 'BUTTON' });
    if (code === 'LEH') {
      const slugs = r.data.newBadges.map((b: any) => b.badge.slug);
      check('Regular Rider (5 check-ins) awarded', slugs.includes('social-butterfly') || (await dev.get('/users/dev/badges')).data.some((b: any) => b.badge.slug === 'social-butterfly'));
    }
  }
  const devBadges = await dev.get('/users/dev/badges');
  check('Campus Hopper (3 campuses) awarded', devBadges.data.some((b: any) => b.badge.slug === 'explorer'));
  const firstPoster = await signupVerified(`fp${stamp}@login.cuny.edu`, `fp_${stamp}`, 2001);
  const fp = await firstPoster.post('/posts', { body: 'My first post' });
  const fpBadges = await firstPoster.get('/users/me/badges'.replace('/me/', `/fp_${stamp}/`));
  check('First Signal awarded on first post', fp.status === 201 && fpBadges.data.some((b: any) => b.badge.slug === 'first-post'));

  console.log('\nCampuses, search, notifications');
  const htr = await maya.get('/campuses/HTR');
  check('campus hub', htr.data.campus.code === 'HTR' && htr.data.spaces.length > 0 && Array.isArray(htr.data.topThreads));
  const s = await maya.get('/search?q=hack');
  check('search finds events', s.data.events.some((e: any) => e.title.includes('Hack')));
  const notifs = await maya.get('/notifications');
  check('notifications list with unread count', notifs.data.items.length > 0 && typeof notifs.data.unread === 'number');
  const read = await maya.patch('/notifications/read', {});
  check('mark all read', read.data.unread === 0);

  console.log('\nUploads');
  const jpeg = await sharp({ create: { width: 3000, height: 2000, channels: 3, background: '#E8432E' } })
    .jpeg()
    .withExif({ IFD0: { Copyright: 'secret', Make: 'TestCam' }, IFD3: { GPSLatitudeRef: 'N', GPSLatitude: '40/1 46/1 0/1' } })
    .toBuffer();
  const before = await sharp(jpeg).metadata();
  check('test image has EXIF before upload', !!before.exif);
  const form = new FormData();
  form.append('file', new Blob([jpeg], { type: 'image/jpeg' }), 'photo.jpg');
  const up1 = await maya.post('/uploads/image', form);
  check('upload returns webp ≤1600px', up1.status === 201 && up1.data.url.endsWith('.webp') && up1.data.width === 1600, up1);
  const served = await fetch(`${API}${up1.data.url}`);
  const servedBuf = Buffer.from(await served.arrayBuffer());
  const meta = await sharp(servedBuf).metadata();
  check('served image is WebP with EXIF/GPS stripped', meta.format === 'webp' && !meta.exif, meta);
  const txt = new FormData();
  txt.append('file', new Blob(['hello'], { type: 'text/plain' }), 'x.txt');
  check('non-image rejected', (await maya.post('/uploads/image', txt)).error?.code === 'UPLOAD_INVALID');
  const big = new FormData();
  big.append('file', new Blob([Buffer.alloc(6 * 1024 * 1024 + 10)], { type: 'image/png' }), 'big.png');
  check('> 6 MB rejected', (await maya.post('/uploads/image', big)).status === 413);
  const withImg = await maya.post('/posts', { body: 'With image', media: [up1.data] });
  check('post with uploaded image', withImg.status === 201 && withImg.data.media.length === 1);

  devSock.close();
  mayaSock.close();
  console.log(`\n${passed} passed, ${failed} failed\n`);
  if (failed) process.exitCode = 1;
}

main()
  .catch((err) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
    setTimeout(() => process.exit(), 100);
  });
