> **Note:** Some decisions below were superseded by a later planning session. Read `docs/DECISIONS.md` first; it wins wherever the two differ (no Docker, no Mailpit, no Tailwind, no packages/shared, profile fields on users, and more).

# PROJECT_CONTEXT.md: Planet CUNY

> **For AI assistants (IBM Bob, Gemini, etc.):** This file is the single source of truth for the project.
> Read it fully before doing any task. Follow the stack, structure, and conventions below.
> Do not change the tech stack, folder structure, or data model without asking the team first.
> Work on one module at a time and keep changes small and reviewable.

Last updated: December 4, 2026
Status: Planning complete. No code written yet. Next step is Stage 1 (scaffolding).

---

## 1. Project summary

**Planet CUNY** is a social networking and campus-life platform for students across CUNY's 25 colleges
(City University of New York). It combines:

- **Facebook:** profiles, connections, pages, a profile wall
- **Reddit:** communities, threaded forums, upvotes
- **Handshake:** events, check-ins, club recruitment

**Official description:**
Planet CUNY is a social networking and campus-life platform built for students across CUNY campuses.
Students can personalize their profiles with custom themes and interactive notes where peers leave
public messages. Digital student cards show majors, interests, and campus affiliations to make meeting
students across colleges easier. It is also a centralized hub for campus engagement, with a live event
dashboard, a club recruitment board, and cross-CUNY forums where students from different colleges
connect, share resources, and build community.

**Goal:** A new student should be able to make friends, find their people, and never miss important
events, clubs, or resources.

**Important:** Planet CUNY is a student project and is **not affiliated with or endorsed by CUNY**.
Never use CUNY's official logo, seals, or brand colors. The footer must say:
*"Planet CUNY is a student project, not affiliated with or endorsed by The City University of New York."*

---

## 2. Key decisions already made

| Decision | Choice |
|---|---|
| Name | Planet CUNY |
| Environment | **Runs locally on a MacBook only.** No cloud hosting for now. |
| Frontend | React + Vite + TypeScript |
| Backend | Node.js + Express + TypeScript |
| Database | PostgreSQL (SQL, not JSON files), run in Docker |
| ORM | Prisma |
| Real-time | Socket.IO |
| Validation | Zod (schemas shared between frontend and backend) |
| Styling | Tailwind CSS |
| Data fetching | TanStack Query |
| Routing | React Router |
| Image storage | Local `uploads/` folder (handled by Multer) |
| Email (dev) | Mailpit (fake local inbox, no real emails sent) |
| Auth | Email + password (bcrypt), session token in an httpOnly cookie, 6-digit email verification |
| AI dev tool | IBM Bob (AI coding agent), with MCP servers |
| Repo layout | Monorepo: `apps/web`, `apps/api`, `packages/shared` |

---

## 3. Core concept: Pages vs Groups vs Forums

| | **Page** | **Group** | **Forum** |
|---|---|---|---|
| What it is | Official voice of an organization | Community of people | Cross-CUNY discussion board |
| How users connect | **Follow** | **Join** (open / request / invite) | Join or browse |
| Who posts | Only page admins/editors (as the page) | Any member | Any member, as threads |
| Like | Facebook Page / Handshake employer page | Facebook Group | Reddit subreddit |
| Hosts events | Yes | Yes | No (can share events) |
| Recruits members | Yes | No | No |

- A **club** = a **Page** (public face, events, recruiting) + an optional private members-only **Group**.
- **CS** → a Forum "Computer Science" (all CUNY) + campus groups like "Hunter CS"
- **Lost and Found** → a Group per campus; anyone posts using the Lost and Found post type
- **Scholarships** → a Page (curated, trustworthy) + a Forum for questions
- **Study groups** → small Groups (usually request-to-join) tagged with a course code, e.g. "CSC 220, Hunter"

**Implementation:** All three live in one `spaces` table with `type = page | group` and a boolean
`forum_mode` (a forum is a public group with thread view and voting turned on).

---

## 4. Features by module

### 4.1 Accounts and onboarding
- Sign up only with emails ending in `cuny.edu`; verify with a 6-digit code (caught by Mailpit locally).
- Onboarding: choose campus, major, class year, interests → suggest groups, pages, events.
- Ask birth year at signup (some CUNY students are under 18; see Security).

### 4.2 Profiles
- **Custom themes:** preset themes only (e.g. "Night Sky", "Subway", "Hudson Sunset"), accent color,
  banner image, layout style. Stored as JSON of allowed values. **No custom CSS/HTML.**
- **Wall notes:** peers leave public notes; owner can approve, hide, pin, report, or turn notes off.
- **Showcase:** pinned badges, events attended, groups and pages, connections.
- **Privacy:** visible to all of CUNY / my campus only / connections only.

### 4.3 Digital student card
- Front: photo, name, pronouns, campus, major, year, top interests.
- Back: clubs, top badges, QR code.
- Scan someone's QR to connect instantly; saved cards go into your **Card Deck**.
- **Meet Students:** browse cards filtered by campus, major, interests.

### 4.4 Connections
- **Connect** (mutual), **Follow** pages, **Join** groups. Block and mute.

### 4.5 Feed and posts
- Short posts up to 500 characters with images, polls, links, hashtags.
- Post to own profile, a group, or a page (admins/editors only).
- Reactions, threaded comments, reposts.
- Feed tabs: **Following, My Campus, All CUNY, Trending**.
- Special post types: `lost_found`, `scholarship` (with deadline), `recruitment`, `event_share`, `poll`.

### 4.6 Events and live dashboard
- Pages and groups create events: title, description, time, campus, room or online link, tags, capacity.
- Dashboard sections: **Happening Now, Today, This Week**; filter by campus and category.
- RSVP (Going / Interested), reminders, add-to-calendar (.ics), see which connections are going.

### 4.7 Check-in and badges
- Check-in methods:
  - `qr`: organizer screen shows a QR code that rotates every 30 seconds (secure)
  - `code`: 6-digit code announced at the event
  - `button`: honor-mode button, only works during the event time window
- On check-in: save attendance → award badge → notify user → event shows under "Events attended".
- Badge types: `event` (custom per event), `achievement` (First Post, Explorer, Social Butterfly),
  `role` (Club Officer, Moderator). Users can pin badges on their profile.

### 4.8 Club recruitment board
- Clubs post openings: general membership, officer roles, project teams.
- Fields: role, commitment, skills, deadline, short application form (JSON).
- Students apply in-app; clubs mark applications pending / accepted / declined.
- Recommend postings by student interests and major.

### 4.9 Cross-CUNY forums
- Topics: CS, Pre-Med, Transfer Students, Commuters, Jobs and Internships, Housing, Freshman Help, Wellness.
- Threads, upvote/downvote, flairs, "best answer", pinned resources.

### 4.10 Campus browser
- One hub per college (25 total): its pages, groups, upcoming events, top threads, active students count.

### 4.11 Notifications and search
- Real-time in-app notifications via Socket.IO (comments, wall notes, RSVP reminders, badges, application updates).
- Search people, pages, groups, events, posts (PostgreSQL full-text search).

### 4.12 Moderation
- Report button on all content, mod queue per space, platform admin dashboard,
  remove content, suspend users, word filter.

---

## 5. Standout features (Phase 3)

- **Campus Passport:** collect stamps for attending events at different CUNY colleges; "Explorer" badges; planet map.
- **Free Food Radar:** events tagged `free-food` highlighted on the dashboard.
- **Commute Crew:** opt-in groups by borough/subway line. Never show addresses or live location.
- **Study Matcher:** enter course code + campus → suggested or auto-created study groups.
- **New Student Launchpad:** first-semester checklist + upperclassman/transfer buddy matching.
- **Club Fair Mode:** one QR scan = follow the club page + check in + get a badge.
- **Scholarship Tracker:** save scholarships, get deadline reminders.
- **Anonymous posting** in sensitive forums (hidden from students, visible to moderators).
- **Direct messages** (DMs and group chats).

---

## 6. Roles and permissions

| Role | Can do |
|---|---|
| Student | Profile, card, posts, comments, wall notes, join groups, follow pages, RSVP, check in, apply to clubs |
| Group member | Post and comment inside the group |
| Group moderator / owner | Approve join requests, remove posts, pin, create events, manage members |
| Page editor | Post as the page, create events |
| Page admin | Editor rights + manage editors, recruitment, applications, check-in |
| Platform admin | Handle reports, suspend users, verify official pages, manage campuses and badges |

---

## 7. Local architecture (MacBook)

```
Browser ──► React app (Vite, localhost:5173)
                 │
                 ▼
          Node API (Express + Socket.IO, localhost:4000)
           │              │                 │
           ▼              ▼                 ▼
   PostgreSQL       uploads/ folder      Mailpit
 (Docker, 5432)   (profile & post imgs) (fake inbox, UI on 8025, SMTP 1025)
```

- PostgreSQL and Mailpit run in **Docker** (same setup for every teammate; easy reset).
- React and Node run **directly on the Mac** for fast hot reload.
- Socket.IO rooms: one per user (notifications), per event (live check-in count), per space (new posts).
- Demo to teammates on the same Wi-Fi: run Vite with `--host` and open `http://<mac-ip>:5173`.
- **Do not run heavy builds or deploy anywhere.** Everything is local.

### docker-compose.yml
```yaml
services:
  db:
    image: postgres:16
    environment:
      POSTGRES_USER: planet
      POSTGRES_PASSWORD: planet
      POSTGRES_DB: planetcuny
    ports: ["5432:5432"]
    volumes: [pgdata:/var/lib/postgresql/data]
  mailpit:
    image: axllent/mailpit
    ports: ["8025:8025", "1025:1025"]
volumes:
  pgdata:
```

### .env.example (apps/api)
```
DATABASE_URL=postgresql://planet:planet@localhost:5432/planetcuny
PORT=4000
WEB_ORIGIN=http://localhost:5173
SESSION_SECRET=change-me
SMTP_HOST=localhost
SMTP_PORT=1025
UPLOAD_DIR=./uploads
```

---

## 8. Database schema (core tables)

| Table | Key columns |
|---|---|
| `users` | id, email, password_hash, email_verified, role, birth_year, created_at |
| `profiles` | user_id, username, display_name, avatar_url, banner_url, bio, pronouns, campus_id, major, class_year, interests[], theme (JSON), visibility |
| `campuses` | id, name, short_code, borough, type (senior / community / graduate) |
| `spaces` | id, type (page / group), forum_mode, name, slug, description, campus_id (null = all CUNY), category, visibility, join_policy (open / request / invite), verified |
| `space_members` | space_id, user_id, role (owner / admin / editor / moderator / member / follower), status, joined_at |
| `posts` | id, author_id, space_id, profile_user_id, post_type, body, media (JSON), meta (JSON), is_anonymous, created_at, deleted_at |
| `comments` | id, post_id, author_id, parent_comment_id, body, created_at |
| `reactions` | user_id, target_type, target_id, kind (like / upvote / downvote) |
| `wall_notes` | id, profile_user_id, author_id, body, status (visible / pending / hidden), pinned |
| `connections` | requester_id, addressee_id, status (pending / accepted) |
| `card_saves` | user_id, saved_user_id, saved_at, met_at_event_id |
| `events` | id, space_id, title, description, starts_at, ends_at, campus_id, location, online_url, capacity, tags[], checkin_method, badge_id |
| `event_rsvps` | event_id, user_id, status (going / interested) |
| `event_checkins` | event_id, user_id, method, checked_in_at |
| `badges` | id, name, icon_url, description, type (event / achievement / role), criteria (JSON) |
| `user_badges` | user_id, badge_id, earned_at, source_event_id, pinned |
| `recruitment_posts` | id, space_id, title, role_type, commitment, skills[], deadline, form (JSON) |
| `applications` | id, recruitment_post_id, user_id, answers (JSON), status |
| `notifications` | id, user_id, type, payload (JSON), read_at |
| `reports` | id, reporter_id, target_type, target_id, reason, status, handled_by |

Seed data must include all **25 CUNY colleges** and some demo users, spaces, posts, and events.

---

## 9. API outline (REST, base URL http://localhost:4000)

```
AUTH        POST /auth/signup  /auth/verify  /auth/login  /auth/logout   GET /auth/me
PROFILES    GET/PATCH /users/:username   GET /users/:username/card
            GET /users/:username/badges  /events-attended  /spaces
WALL NOTES  GET/POST /users/:username/notes   PATCH/DELETE /notes/:id
CONNECT     POST /connections   PATCH /connections/:id   GET /cards/discover
            POST /cards/save
SPACES      GET/POST /spaces   GET/PATCH /spaces/:slug
            POST /spaces/:slug/join  /follow  /leave   GET/PATCH /spaces/:slug/members
POSTS       GET /feed?tab=following|campus|all|trending
            GET/POST /spaces/:slug/posts   GET/PATCH/DELETE /posts/:id
            POST /posts/:id/comments  /posts/:id/react
EVENTS      GET /events?when=now|today|week&campus=   POST /spaces/:slug/events
            GET/PATCH /events/:id   POST /events/:id/rsvp
            GET /events/:id/checkin-code (organizer only)   POST /events/:id/checkin
RECRUITING  GET /recruitment   POST /spaces/:slug/recruitment
            POST /recruitment/:id/apply   PATCH /applications/:id
CAMPUSES    GET /campuses   GET /campuses/:code
SEARCH      GET /search?q=&type=
NOTIFS      GET /notifications   PATCH /notifications/read
MODERATION  POST /reports   GET/PATCH /admin/reports
UPLOADS     POST /uploads/image

SOCKET.IO   notification:new   post:new (space room)   event:checkin-count   badge:earned
```

---

## 10. Key flows

**Sign-up:** enter cuny.edu email + password → API checks domain → emails 6-digit code (Mailpit)
→ user enters code → account verified → onboarding → suggestions.

**Event check-in → badge:** organizer opens check-in mode (QR rotates every 30s) → student scans
→ `POST /events/:id/checkin` with token → API validates token, event is live, not already checked in
→ save check-in → award badge → notification → badge + event appear on profile → live count updates.

**Joining a group:** open = instant; request = pending → moderator approves → notification;
invite-only = invite link from a member.

**Wall note:** A writes note on B's profile → visible immediately or pending (if B requires approval)
→ B can hide, pin, or report.

---

## 11. Security, privacy, safety

- Only verified `cuny.edu` emails can sign up.
- Hash passwords with bcrypt; httpOnly cookies; SameSite; rate-limit login and posting.
- Validate every input with Zod. Never render user-written HTML. Themes are presets only (no custom CSS = no XSS).
- Uploads: images only, size limit, **strip EXIF/GPS data** from photos.
- **Under-18 users** (College Now, early college high schools): stricter defaults: no messages from
  non-connections, hidden from "Meet Students".
- Secrets only in `.env`; never commit `.env` or `uploads/`.
- Footer disclaimer (see section 1).

---

## 12. Folder structure

```
planet-cuny/
├── docker-compose.yml
├── .env.example
├── docs/
│   └── PROJECT_CONTEXT.md      # this file
├── apps/
│   ├── web/                    # React + Vite
│   │   └── src/
│   │       ├── pages/          # Feed, Profile, Space, Events, Campus, Search
│   │       ├── components/     # PostCard, StudentCard, BadgeShelf, EventCard
│   │       ├── features/       # auth, posts, events, spaces, badges (hooks + API calls)
│   │       ├── themes/         # preset profile themes
│   │       └── lib/            # api client, socket client
│   └── api/                    # Node + Express
│       ├── prisma/             # schema.prisma, migrations, seed.ts
│       ├── uploads/            # local images (gitignored)
│       └── src/
│           ├── modules/        # auth, users, spaces, posts, events, badges, recruitment...
│           ├── middleware/     # auth, rate limit, validation, errors
│           ├── sockets/        # Socket.IO handlers
│           └── server.ts
└── packages/
    └── shared/                 # shared TypeScript types + Zod schemas
```

---

## 13. Coding conventions

- TypeScript everywhere, `strict` mode on.
- Each backend module has: `routes.ts`, `controller.ts`, `service.ts`, `schemas.ts` (Zod).
- Shared types and Zod schemas live in `packages/shared` and are imported by both apps.
- API responses: `{ data }` on success, `{ error: { code, message } }` on failure.
- Use Prisma for all database access (no raw SQL unless needed for full-text search).
- Soft-delete posts (`deleted_at`) instead of hard-deleting.
- Small commits, one feature per branch, descriptive names (e.g. `feat/events-checkin`).

---

## 14. Roadmap

**MVP (local demo)**
- Sign-up + verification + onboarding
- Profiles with preset themes, wall notes, student cards
- Pages, groups, forums
- Posts, comments, reactions
- Events, RSVP, live dashboard
- Check-in + event badges
- Campus browser with seed data for all 25 colleges

**Phase 2**
- Club recruitment board + applications
- Forum voting + best answers
- Real-time notifications
- Search
- Moderation + reports

**Phase 3:** standout features from section 5.

---

## 15. Build stages with IBM Bob and MCP

IBM Bob is the team's AI coding agent (VS Code-based IDE + Bob Shell). It can connect to MCP
(Model Context Protocol) servers to use outside tools.

| Stage | Work | MCP servers |
|---|---|---|
| 0. Setup | GitHub repo, add this file to `docs/` | GitHub MCP (issues per feature) |
| 1. Scaffolding | Monorepo, Docker, React + Express skeletons | none |
| 2. Database | Prisma schema (section 8), migrations, seed 25 campuses | PostgreSQL MCP (once DB runs) |
| 3. Features | Build modules one at a time, in roadmap order | PostgreSQL MCP |
| 4. Testing | Tests, fix failures, click-through testing | Playwright MCP (browser testing) |
| 5. Planet CUNY MCP server (if required) | Expose events, clubs, groups as AI tools, e.g. "What events are at Hunter today?" | Own MCP server |
| 6. Review + demo | Security review, cleanup, README | none |

- The IBM Bob free trial is 30 days with limited Bobcoins; spend them on scaffolding, schema, and reviews.
- The team must review and understand all generated code.

---

## 16. Open questions

1. Do instructors want us to **use** MCP servers while building, **build** a Planet CUNY MCP server, or both?
2. Default check-in method for most events: QR (secure) or button (simple)?
3. Should wall notes require owner approval by default?
4. Hosting later? (Earlier plan if needed: Cloudflare for domain + React, DigitalOcean $6–12/month Droplet for API + Postgres.)
