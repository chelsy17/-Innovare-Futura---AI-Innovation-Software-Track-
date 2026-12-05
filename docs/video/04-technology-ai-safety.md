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

## AI features (in progress)

**Goal:** a campus assistant students can ask in plain English, running on AI models the team controls, not a paid cloud chatbot.

```
Student → Planet CUNY chat → Planet CUNY API → IBM Granite (local model via Ollama)
                                                    │ asks for real data
                                                    ▼
                                    Planet CUNY MCP server (read-only tools)
                                    events · clubs · campuses · study groups · CUNY links
```

- **IBM Granite 4** runs locally through Ollama. A home PC serves the larger model, and a laptop runs a smaller one as backup. If neither is available, the app keeps working and the assistant says it's unavailable.
- **MCP (Model Context Protocol):** one Planet CUNY MCP server gives the model safe, read-only tools such as "list events at a campus" or "find study groups for a course". The same server is used by **IBM Bob**, so developers can query live app data while building.
- **Privacy:** the MCP server reads data through the same API as the app, so the assistant follows the same rules. Private groups stay private and students under 18 are never shown.

Planned AI features:
1. **Ask Planet CUNY:** chat answers about events, clubs, study groups and campuses, with links to official CUNY systems (Brightspace, CUNYfirst, each campus's Handshake).
2. **Safety check:** flags rude or unsafe posts and wall notes before they're published.
3. **Event helper:** drafts an event description, tags and badge label from a title.
4. **Thread summary:** a short summary of long forum threads.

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
