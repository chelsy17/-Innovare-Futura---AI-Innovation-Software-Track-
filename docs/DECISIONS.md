# Decisions (override PROJECT_CONTEXT.md)

These come from a later planning session. Where they differ from `PROJECT_CONTEXT.md`, **this file wins**.

## Environment
- **No Docker.** PostgreSQL is installed locally (Postgres.app or Homebrew). Database `planetcuny`, URL in `apps/api/.env` (`DATABASE_URL`).
- **No Mailpit.** In development the API prints the 6-digit verification code in its terminal. It sends real email over SMTP only if `SMTP_HOST` is set.
- Vite (5173) proxies `/api`, `/uploads` and `/socket.io` to the API (4000), so the session cookie is same-origin.

## Work split
- **Claude** built: the whole backend (`apps/api`), the frontend contract (`apps/web/src/lib/api.ts`, `types.ts`, `socket.ts`), design tokens (`apps/web/src/styles/tokens.css`), `docs/DESIGN.md`, `docs/HANDOFF.md`, and the **Station Check** demo page.
- **Gemini** builds every other UI screen and component, using **only** the functions in `api.ts` (and `socket.ts` for real time).

## Stack
- npm workspaces monorepo: `apps/api`, `apps/web`. **No `packages/shared`**: `apps/web/src/lib/types.ts` is the shared contract, and the API type-checks its responses against it.
- API: Node 20+, Express 4, TypeScript via tsx, Prisma 6 (`prisma-client-js`), Zod 3, bcryptjs, jsonwebtoken, cookie-parser, express-rate-limit 7, multer 2, sharp, socket.io 4, dotenv (nodemailer only when SMTP is configured).
- Web: React 18, Vite 5, react-router-dom 6, TanStack Query 5, socket.io-client, qrcode.react.
- Styling: **CSS Modules + CSS variables.** No Tailwind, no UI kits (no shadcn, MUI, Bootstrap).

## Data model changes
- Profile fields live on `users` (no `profiles` table).
- Profile posts are posts with `spaceId = null`.
- Post types: `POST`, `LOST_FOUND`, `SCHOLARSHIP`, `EVENT_SHARE`. **No polls** in the MVP.
- Campus types: `SENIOR`, `COMMUNITY`, `GRADUATE`, `PROFESSIONAL`, `HONORS`.
- **Deferred:** recruitment board, reports and admin dashboard, blocking, DMs.

## Rules worth knowing (implemented)
- Signup only for emails ending in `cuny.edu` (`x@cuny.edu` or `x@<sub>.cuny.edu`). Code stored as sha256, 15-minute expiry, 5 attempts.
- Session: JWT in httpOnly cookie `pc_session`, 7 days, SameSite=Lax.
- Reserved usernames: me, admin, api, settings, planet, cuny.
- Visibility CUNY / CAMPUS / CONNECTIONS; restricted profiles return a basic card only.
- Minors: `currentYear − birthYear ≤ 18`. Hidden from Meet Students and people search; only connections can leave wall notes.
- Wall notes ≤ 280 chars; policy OPEN / APPROVAL / OFF.
- Pages: join = follow; only OWNER/ADMIN/EDITOR post. Groups: OPEN / REQUEST / INVITE. Private groups show posts, events and members to active members only. Forums are public open groups with `forumMode`; posting auto-joins; forums don't host events.
- Posts ≤ 500 chars, ≤ 4 images; reactions LIKE / UP / DOWN; threaded comments; anonymous only in forums with `allowAnonymous` (moderators still see the author).
- Check-in: QR token = HMAC(event secret, 30-second slot), current + previous slot accepted; 6-digit code; BUTTON honor mode; window opens 15 min before start and closes 15 min after end. The event's own method is the only one accepted.
- Achievements: First Signal (first post), Campus Hopper (check-ins at 3 campuses), Regular Rider (5 check-ins); Club Officer when promoted to ADMIN/EDITOR/MODERATOR. Pin up to 6 badges.
- Uploads: images only, 6 MB, re-encoded to WebP (EXIF/GPS stripped), max 1600 px.
- "Today" and "this week" use `APP_TIMEZONE` (default America/New_York).
