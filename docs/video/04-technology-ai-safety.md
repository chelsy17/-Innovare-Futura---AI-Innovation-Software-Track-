# Planet CUNY: Technology, AI and Safety

## How it's built

| Part | Technology |
|---|---|
| Web app | React 18, Vite, TypeScript, React Router, TanStack Query, CSS Modules |
| API server | Node.js, Express, TypeScript |
| Database | PostgreSQL with Prisma |
| Live updates | Socket.IO (check-in counts, notifications, new posts) |
| Images | Uploads converted to WebP; location and camera data removed |

Everything runs locally on a laptop (Mac or Windows). The web app and API run together with one command, and the database is filled with demo data with another.

**Live updates:** when a student checks in at an event, the organizer's screen updates instantly. Notifications (new comment, new connection request, badge earned) arrive without refreshing the page.

## How the team built it with AI

The project was built by a student team working with several AI tools, each with a clear role:

| Tool | Role |
|---|---|
| **Claude** | Backend API, database, data contract between frontend and backend, demo data, testing |
| **Gemini** | Every screen and component, and the "Orbital Station" visual design and badge art |
| **IBM Bob** | AI coding agent used with MCP servers for building, database checks, browser testing and the AI features |

The frontend and backend share one written contract (`apps/web/src/lib/types.ts` and `api.ts`), so the API is checked against it automatically and the two sides can't drift apart. An automated test script checks 131 behaviors end to end, including privacy rules, minors' protections, check-in, badges, live updates and uploads.

## AI features

### Rover (working)

Rover is the built-in campus assistant. It grew out of MindMate, the team's earlier BMCC advisor chatbot (Python FastAPI + Ollama), and now runs inside the Planet CUNY API, so students must be signed in and there is no second server.

```
Student → Rover button → Planet CUNY API (/api/ai/chat)
             │ 1. event finder: reads time, campus and topic from the question,
             │    queries the database, ranks by the student's profile
             │ 2. adds profile, clubs and groups, CUNY links, BMCC program pages
             ▼
   Ollama (phi3:mini) on the team's server, behind Cloudflare Access
             └ backup: Ollama on the laptop → else "offline", but event cards still shown
```

- **Event search from the database:** "today", "this weekend", "on Friday", "at City Tech", "free food", "CSC 220" and similar are understood. Results only include events in spaces the student is allowed to see, and only upcoming ones unless the student asks about the past.
- **Grounded answers:** the model may only mention events and links it was given, and the event cards come straight from the database, not from the model.
- **Secure model server:** Ollama runs on the team's own machine and is reachable only with a Cloudflare Access service token kept on each developer's computer (never in GitHub).
- **Privacy:** Rover uses the same data and rules as the app. Chats are not saved.
- **Safety:** crisis or self-harm messages get a fixed reply pointing to the 988 Suicide & Crisis Lifeline and campus counseling. Every answer carries "AI can make mistakes." 12 messages a minute per student.

### Next steps

- **IBM Granite 4** as the model, served through Ollama (a larger model on the home PC, a smaller one on the laptop).
- **MCP (Model Context Protocol):** one Planet CUNY MCP server with read-only tools such as "list events at a campus" or "find study groups for a course", shared by Rover and **IBM Bob** so developers can query live app data while building.
- **More helpers:** a safety check for posts and wall notes, an event description writer and forum thread summaries.

## Safety and privacy

- **CUNY emails only:** sign-up requires an address ending in cuny.edu, verified with a code.
- **Passwords** are stored hashed; sessions use secure, http-only cookies.
- **Profile visibility:** all of CUNY, my campus only, or connections only. Restricted profiles show only a basic card.
- **Students under 18** (College Now, early college) are hidden from Meet Riders and people search, and only their connections can leave them wall notes.
- **Wall notes:** owners choose open, approval required, or off.
- **Anonymous forum posts** are allowed only in forums that enable them; moderators can still see the author.
- **Photos:** location (GPS) and camera data are removed from every upload.
- **Rate limits** on sign-in and posting reduce spam.
- **Check-in QR codes** change every 30 seconds, so a screenshot can't be shared for fake attendance.
