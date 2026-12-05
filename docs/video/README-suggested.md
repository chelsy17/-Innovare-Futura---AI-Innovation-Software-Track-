# Planet CUNY

**Every campus, one map.** One place where students from all 25 CUNY colleges find events, clubs and each other.

*Innovare Futura · AI Innovation Software Track · AI for Student Community & Digital Access*

> Planet CUNY is a student project, not affiliated with or endorsed by The City University of New York.

## The problem

Many students across CUNY miss valuable opportunities because information about events, clubs, workshops and community activities is spread across many websites and social media platforms. First-year students, transfer students and commuters are the least likely to know about the resources available to support them personally, academically and professionally.

## The solution

Planet CUNY is a social networking and campus-life platform for students across every CUNY campus.

- **Departures:** a live events board (happening now, today, this week) across all 25 campuses, with free-food markers, RSVPs and calendar export.
- **QR check-in and badges:** organizers show a QR code that changes every 30 seconds; attendance updates live and students earn collectible badges.
- **Stations:** club pages, student groups (open, request-to-join or private) and cross-CUNY forums, including anonymous posting in the wellness forum.
- **Orbit Feed:** Following, My Campus, All CUNY and Trending, with photos, reactions, threaded comments, Lost & Found and scholarship posts.
- **Orbital Pass:** a digital student card with campus, major and interests that flips to a QR code. Scan to connect, and save cards to your Card Deck.
- **Profiles:** themes, wall notes from friends, pinned badges and privacy controls.
- **Launchpad:** Campus Passport, Study Matcher, Free Food Radar, plus Commute Crew and a first-semester checklist (prototypes).
- **25 campus hubs**, live notifications, search, and light and dark mode.

**Rover:** a built-in campus assistant that finds events for each student from the database (today, this weekend, by campus or topic) and answers with a model served by Ollama. **Next:** IBM Granite and an **MCP** server shared with **IBM Bob**.

## Safety by design

- CUNY email sign-up only.
- Profile visibility controls.
- Extra protections for students under 18.
- Wall-note approval.
- Location data removed from photos.
- Rate limits.

## Built with

React 18 · Vite · TypeScript · TanStack Query · Node.js · Express · PostgreSQL · Prisma · Socket.IO · Claude · Gemini · IBM Bob

## Run it locally

See [SETUP.md](SETUP.md). Demo login: `maya.demo@login.cuny.edu` / `planetcuny`.

## Presentation

https://docs.google.com/presentation/d/1VelzJHfh6EscjZFxozChgbCilpc2aoW8bCnQxRlecZQ/edit?usp=sharing

## More detail

See [`docs/video/`](docs/video/) for the full feature list, design system, technology and AI plan.
