# Planet CUNY

A social and campus-life network for students across CUNY's 25 colleges: profiles with themes and wall notes, digital student cards, pages, groups and forums, a live events board with QR check-in, and collectible badges.

> Planet CUNY is a student project, not affiliated with or endorsed by The City University of New York.

| | |
|---|---|
| Web | React 18 · Vite 5 · TypeScript · React Router 6 · TanStack Query 5 · CSS Modules |
| API | Node 20+ · Express 4 · TypeScript (tsx) · Prisma 6 · Zod 3 · Socket.IO 4 |
| Database | PostgreSQL, installed locally (Postgres.app or Homebrew). No Docker. |

## Run it on a Mac (no Docker)

### 1. Install Node 20 or newer

```bash
node -v          # needs v20.9+
# If missing:  brew install node    (or use nvm: nvm install 20)
```

### 2. Install and start PostgreSQL (pick one)

**Postgres.app (easiest):** download from postgresapp.com, drag it to Applications, open it and click **Initialize**. Then add its command-line tools to your PATH once:

```bash
sudo mkdir -p /etc/paths.d && echo /Applications/Postgres.app/Contents/Versions/latest/bin | sudo tee /etc/paths.d/postgresapp
# open a new Terminal window afterwards
```

**Homebrew:**

```bash
brew install postgresql@16
brew services start postgresql@16
```

Both create a database user named after your Mac username, with no password. That's what `npm run setup` puts in `apps/api/.env`.

### 3. Install, configure, create the database, seed

From the project folder:

```bash
npm install          # also downloads Prisma's engine for your Mac
npm run setup        # creates apps/api/.env (your Mac username + a random session secret)
npm run db:reset     # creates the "planetcuny" database, applies the migration, loads seed data
```

`db:reset` wipes and re-seeds the database. Run it any time you want a fresh demo. Seeded event times are relative to "now", so there is always one live event.

### 4. Start both apps

```bash
npm run dev
```

- Web: **http://localhost:5173/station** (Station Check: the wiring demo)
- API: http://localhost:4000/api/health

Sign in with a demo rider (password `planetcuny`):

| Email | Who |
|---|---|
| `maya.demo@login.cuny.edu` | Hunter, Computer Science. Organizer of the live Hack Night. |
| `dev.demo@login.cuny.edu` | Baruch, Finance. Wall notes need approval. |
| `amara.demo@login.cuny.edu` | Queens College, Pre-Med. Editor of Scholarship Signal. |
| `leo.demo@login.cuny.edu` | City Tech, Game Design. Has a pending request to Maya. |

**Try the check-in flow:** sign in as Maya in one browser and pick *Hack Night* to see the rotating QR. In a private window, open `/checkin/<eventId>?t=<token>` (or just scan the QR with your phone, see below), sign in as Dev and check in. Maya's counter updates live and Dev gets the event badge.

**New accounts:** sign up with any address ending in `cuny.edu`. The 6-digit verification code is **printed in the API terminal** (no email is sent unless you set `SMTP_HOST` in `apps/api/.env`).

### Optional: demo on your phone (same Wi-Fi)

```bash
npm run dev:api                  # terminal 1
npm run dev:lan -w apps/web      # terminal 2: Vite listens on your network
```

Open `http://<your-mac-ip>:5173/station` on the Mac (find the IP in System Settings → Wi-Fi → Details). QR codes use the page's address, so a phone camera scan opens the check-in page directly.

### Useful commands

| Command | What it does |
|---|---|
| `npm run dev` | API + web together |
| `npm run dev:api` / `npm run dev:web` | One at a time |
| `npm run db:reset` | Drop, migrate, seed |
| `npm run db:seed` | Re-seed only (clears tables first) |
| `npm run db:migrate` | After editing `schema.prisma`: create and apply a migration |
| `npm run db:studio` | Browse the database in Prisma Studio |
| `npm run typecheck` | Type-check API and web (also checks the API matches `types.ts`) |
| `npm run smoke` | 131 end-to-end checks against the running API (run `db:reset` after) |

### Troubleshooting

- **`role "…" does not exist` / authentication failed:** edit `DATABASE_URL` in `apps/api/.env` to match your Postgres user (and password if you set one).
- **`Database "planetcuny" does not exist`:** run `createdb planetcuny`, then `npm run db:reset` again.
- **`Can't reach database server at localhost:5432`:** Postgres isn't running. Open Postgres.app, or `brew services start postgresql@16`.
- **Port 5173 or 4000 in use:** stop the other process, or change `PORT` in `apps/api/.env` (and the proxy target in `apps/web/vite.config.ts`).
- **Prisma prints "package.json#prisma is deprecated":** harmless with Prisma 6.
- **Fonts look plain:** Archivo and IBM Plex load from Google Fonts; offline you get system fallbacks.

## Project map

```
planet-cuny/
├── apps/api/                  Express + Prisma + Socket.IO (Claude)
│   ├── prisma/                schema.prisma, migrations/, seed.ts
│   ├── scripts/smoke.ts       end-to-end checks
│   └── src/
│       ├── modules/<name>/    routes.ts · controller.ts · service.ts · schemas.ts
│       ├── lib/               env, prisma, errors, serializers (dto.ts), viewer/privacy rules
│       ├── middleware/        auth, rate limits, errors
│       └── sockets/           rooms and emitters
├── apps/web/                  React + Vite
│   └── src/
│       ├── lib/api.ts         ← the ONLY way the UI talks to the API (Claude)
│       ├── lib/types.ts       ← response/input contract, checked against the API (Claude)
│       ├── lib/socket.ts      ← real-time helpers (Claude)
│       ├── lib/design.ts      accent helpers
│       ├── styles/tokens.css  ← design tokens (Claude)
│       ├── pages/StationCheck the wiring demo (Claude)
│       └── …                  every other screen and component (Gemini)
└── docs/
    ├── DECISIONS.md           what changed from PROJECT_CONTEXT.md (read first)
    ├── PROJECT_CONTEXT.md     original plan
    ├── DESIGN.md              "Transit Cosmos" design system
    ├── HANDOFF.md             frontend build guide (screens, API per screen, rules)
    └── GEMINI_PROMPT.md       ready-to-paste prompt for Gemini
```
