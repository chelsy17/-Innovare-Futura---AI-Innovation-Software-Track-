# Frontend handoff (for Gemini)

The backend, the API contract and the design tokens are finished and tested (131 end-to-end checks). Your job is **every UI screen and component** in `apps/web`. This file says what to build, in what order, and which `api.ts` function each screen uses.

Read first, in this order: `docs/DECISIONS.md` → `docs/DESIGN.md` → `apps/web/src/lib/types.ts` → `apps/web/src/lib/api.ts` → `apps/web/src/lib/socket.ts` → `apps/web/src/styles/tokens.css` → `apps/web/src/pages/StationCheck/` (a working example of every pattern).

---

## 1. Rules

1. **Data only through `api.ts`.** No `fetch`, axios or hand-written URLs. If something is missing, stop and ask; don't invent endpoints or fields.
2. **Real time only through `socket.ts`.** Never call `io()` yourself.
3. **Don't edit** `src/lib/api.ts`, `src/lib/types.ts`, `src/lib/socket.ts`, `src/styles/tokens.css`, or anything in `apps/api`. Propose changes instead.
4. **Styling:** CSS Modules (`Component.module.css`) + the variables in `tokens.css`. No Tailwind, no UI kits (shadcn, MUI, Bootstrap, Chakra…), no CSS-in-JS libraries, no hard-coded colors/fonts/shadows. Follow `DESIGN.md`.
5. **Data fetching:** TanStack Query 5 with the keys in `qk` (exported from `api.ts`). Mutations invalidate the keys in section 5.
6. **Errors:** show `errorMessage(err)`; for forms use `fieldErrors(err)`; branch on `err.code` (see `ErrorCode` in `types.ts`) for special cases.
7. **Auth:** the session is an httpOnly cookie. Never store tokens. "Am I signed in?" = `useQuery({ queryKey: qk.me, queryFn: api.auth.me })` succeeding. 401 → redirect to `/login`.
8. **Privacy is enforced by the API.** Just render what you get: `restricted: true` profiles/cards, `author: null` for anonymous posts, `permissions` on spaces, `canManage` on events, `canLeaveNote` on profiles.
9. TypeScript strict, React function components, accessible markup (labels, roles, focus, `aria-live` for live counts). Respect `prefers-reduced-motion`.
10. Keep `/station` and the footer (`SiteFooter`) exactly as they are. No new npm dependencies without asking.

## 2. Folder layout

```
apps/web/src/
├── app/            AppShell (extend the header: nav, search, notifications), RequireAuth, toasts
├── components/     shared UI: Button, TextField, Tabs, RouteBullet, PostCard, StudentCard, BadgeArt,
│                   EventRow, DeparturesBoard, WallNote, Avatar, EmptyState, ImageUpload, Composer…
├── features/       hooks per area: useMe, useFeed, useSpace, useEvent, useLiveCount… (wrap api.ts + qk)
├── pages/          one folder per route (Feed/, Profile/, Space/, Events/, …)
├── lib/            (Claude) api.ts, types.ts, socket.ts, design.ts, queryClient.ts
└── styles/         (Claude) tokens.css, global.css
```

## 3. Routes (the backend already links to the bold ones)

| Path | Screen |
|---|---|
| `/login`, `/signup`, `/verify` | Auth |
| `/welcome` | Onboarding |
| `/` | Home feed |
| **`/posts/:id`** | Post + comments |
| **`/u/:username`** (`#wall` scrolls to notes) | Profile |
| `/u/:username/card` | Full-screen student card |
| **`/connect/:username`** | Landing for a scanned card QR: show card + Connect + Save |
| `/settings` | Edit profile, theme, privacy, pins |
| **`/me/badges`** | My badges + pin manager |
| `/meet` | Meet Students |
| `/deck` | Card Deck |
| **`/connections`** | Requests and connections |
| `/spaces`, `/spaces/new` | Directory, create |
| **`/s/:slug`** | Page / group / forum |
| **`/s/:slug/members`** (`?status=PENDING`) | Members and join requests |
| `/s/:slug/settings`, `/s/:slug/events/new` | Manage space, create event |
| `/events` | Live events dashboard |
| **`/events/:id`** | Event detail |
| `/events/:id/checkin` | Organizer full-screen check-in (QR/code) |
| **`/checkin/:eventId?t=`** | Attendee check-in (URL inside the QR). Station Check handles it today; build a proper page and keep the path. |
| `/badges/:id` | Badge detail |
| `/campuses`, `/campus/:code` | Campus browser and hub |
| `/notifications`, `/search` | |
| `/station` | Station Check (keep) |

## 4. Build order and the API for each screen

### Step 1: Foundation
App shell (header nav: Feed, Events, Spaces, Campuses, Meet, search box, notifications bell with unread count, avatar menu), `RequireAuth` wrapper, toast system, and the base components: Button, TextField/TextArea with counter, Tabs, RouteBullet, Avatar, Panel, EmptyState, Skeleton, ImageUpload.
- `api.auth.me`, `api.auth.logout`, `api.notifications.list`
- `connectSocket()` once signed in, `disconnectSocket()` on logout; `onNotification` → toast + bump unread; `onBadgeEarned` → badge toast.

### Step 2: Auth
Sign up (email, password, username, display name, birth year) → Verify (6 boxes; "Resend code"; hint text from `SignupResult.hint`) → Log in.
- `api.auth.signup`, `api.auth.verify`, `api.auth.resendCode`, `api.auth.login`
- `EMAIL_NOT_VERIFIED` on login → go to `/verify` (a new code was just sent).
- `EMAIL_DOMAIN`, `EMAIL_TAKEN`, `USERNAME_TAKEN`, `USERNAME_RESERVED`, `INVALID_CODE`, `CODE_EXPIRED`, `TOO_MANY_ATTEMPTS`.
- After verify/login: `queryClient.setQueryData(qk.me, me)`; if `!me.onboarded` → `/welcome`.

### Step 3: Onboarding `/welcome`
Campus picker (25 route bullets grouped by borough), major, class year, interests (≤ 10 tags), theme preset + accent + pattern preview → suggestions (follow/join spaces, RSVP events, connect with people).
- `api.campuses.list`, `api.users.updateMe({ ..., onboarded: true })`, `api.users.suggestions`, `api.spaces.join`, `api.events.rsvp`, `api.connections.request`

### Step 4: Feed `/` and posts
Tabs Following · My Campus · All CUNY · Trending; infinite scroll with `nextCursor` (trending has no cursor). Composer for profile posts (body ≤ 500, ≤ 4 images). PostCard with reactions and type banners. Post page with threaded comments (reply, delete).
- `api.posts.feed(tab, before)`, `api.posts.createProfilePost`, `api.uploads.image`, `api.posts.react`, `api.posts.get`, `api.posts.update`, `api.posts.remove`, `api.posts.comments`, `api.posts.addComment`, `api.posts.deleteComment`
- Use `useInfiniteQuery` with `getNextPageParam: (p) => p.nextCursor ?? undefined`.

### Step 5: Profile, settings, badges
Themed profile (`data-theme`, `data-pattern`, accent), restricted view, pinned badge rail, tabs Posts / Wall / Badges / Events / Spaces, Connect / Save card buttons from `relationship`. Wall notes as taped flyers: composer (≤ 280, color), owner tools (approve, hide, pin, delete). Settings page. Badge pin manager (≤ 6, ordered). **BadgeArt SVG renderer** (stamp, pin, ticket, patch, see DESIGN.md).
- `api.users.profile`, `api.users.posts`, `api.users.badges`, `api.users.eventsAttended`, `api.users.spaces`, `api.users.connections`, `api.users.updateMe`, `api.users.setPinnedBadges`, `api.notes.*`, `api.badges.get`
- `NOTES_OFF`, `NOTES_CONNECTIONS_ONLY` → hide the composer when `canLeaveNote` is false and say why.

### Step 6: Student card, Meet Students, Card Deck, connections
StudentCard component (front/back flip, QR of `origin + qrPath`), `/u/:username/card`, `/connect/:username`, Meet Students grid with campus/major/interest filters, Card Deck ("met at" event), connections page with incoming/outgoing.
- `api.users.card`, `api.cards.discover`, `api.cards.deck`, `api.cards.save`, `api.cards.unsave`, `api.connections.overview/request/accept/decline/remove`

### Step 7: Spaces
Directory (filters: type, forum, campus, search, mine), create space, space page: header with Follow/Join/Request button from `permissions.joinAction` and membership state, posts (forum view: threads sorted by activity with Up/Down score; group/page view: feed), composer with post type (Lost & Found requires LOST/FOUND; Scholarship deadline/amount/link; Event share picks an event) and anonymous toggle when `permissions.canPostAnonymously`. Members page with roles; moderators see requests (approve/decline), add by username; managers change roles. Settings.
- `api.spaces.*`, `api.posts.react`, `api.events.list({ space })`
- Live: `watchSpace(slug, () => invalidate qk.spacePosts(slug))`.
- Private group + `permissions.canView === false` → show description and the Request button only.

### Step 8: Events
Dashboard `/events` as departures boards (Happening now, Later today, This week) with campus and tag filters; event detail (RSVP Going/Interested, capacity, `connectionsGoing`, add to calendar via `<a href={api.events.icsUrl(id)} download>`, check-in button when `checkinWindow.isOpen`); create/edit event with a **badge art designer** (shape, color, glyph, label, live preview); organizer full-screen check-in (`/events/:id/checkin`: big rotating QR or code, live count, attendee list); attendee `/checkin/:eventId` page.
- `api.events.list({ when, campus, tag })`, `api.events.get/update/cancel/rsvp/checkinStation/checkin/attendees`, `api.spaces.createEvent`
- Live count: `watchEvent(id, setCount)`. QR: refetch `checkinStation` when `qr.expiresAt` passes (see `OrganizerStation` in StationCheck).
- `EVENT_FULL`, `CHECKIN_CLOSED`, `CHECKIN_INVALID` ("scan again"), `WRONG_METHOD`, `ALREADY_CHECKED_IN`.
- After check-in show the earned badge (`result.badge`) and any `result.newBadges`.

### Step 9: Campuses, notifications, search
Campus browser (25 bullets on a stylized route map, grouped by borough) and campus hub (spaces, upcoming events, top threads). Notifications page (click → `payload.link`, mark read). Search with type tabs.
- `api.campuses.list/get`, `api.notifications.list/markRead`, `api.search(q, type)`

## 5. Cache invalidation after mutations

| Mutation | Invalidate |
|---|---|
| login / verify / updateMe | set `qk.me`; invalidate `['user', me.username]` |
| logout | `queryClient.clear()` |
| createProfilePost / createPost / remove post | `['feed']`, `qk.userPosts(me)`, `qk.spacePosts(slug)` |
| react | update the post in place from `ReactionResult` (setQueryData) |
| addComment / deleteComment | `qk.comments(postId)`, `qk.post(postId)` |
| notes.* | `qk.notes(username)` |
| connections.* | `qk.connections`, `qk.profile(other)`, `qk.card(other)` |
| cards.save/unsave | `qk.deck`, `qk.card(username)` |
| spaces.join/follow/leave/update | `qk.space(slug)`, `['spaces']`, `['feed']` |
| member changes | `['space', slug, 'members']` |
| events.rsvp/update/cancel | `qk.event(id)`, `['events']` |
| events.checkin | `qk.event(id)`, `['events']`, `qk.userBadges(me)`, `qk.userEvents(me)` |
| setPinnedBadges | `qk.userBadges(me)`, `qk.profile(me)` |
| notifications.markRead | `qk.notifications`, `qk.me` |

## 6. Real time cheatsheet

```ts
useEffect(() => watchEvent(eventId, setCount), [eventId]);          // live check-ins
useEffect(() => watchSpace(slug, () => qc.invalidateQueries({ queryKey: qk.spacePosts(slug) })), [slug]);
useEffect(() => onNotification((n) => toast(n.payload.message, n.payload.link)), []);
useEffect(() => onBadgeEarned((b) => showBadgeToast(b)), []);
```
`post:new` carries a viewer-neutral post (no `myReactions`, anonymous authors hidden): show "New posts" and refetch rather than inserting it directly.

## 7. Demo data to design against
Log in as `maya.demo@login.cuny.edu` / `planetcuny` (also `dev`, `amara`, `leo`). There is always one live event (Hack Night), one later today, one tomorrow, one in two days (private study group) and one past event with check-ins. Maya has unread notifications, a pending connection request from Leo, notes on her wall and pinned badges. Dev's wall requires approval. Wellness Check-In has an anonymous post. Run `npm run db:reset` to reset.

## 8. Definition of done (per screen)
- Uses only `api.ts`/`socket.ts`; keys from `qk`; invalidates per section 5.
- Loading, empty and error states designed (DESIGN.md §5).
- Works at 375px and 1280px wide; keyboard reachable; visible focus; no contrast failures.
- Matches DESIGN.md (tokens only, square corners, print offsets, signage/body/mono roles).
- `npm run typecheck` and `npm run build:web` pass.
