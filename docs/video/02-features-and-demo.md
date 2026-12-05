# Planet CUNY: Features and Demo Walkthrough

Status labels used below:

- **Working:** built end to end, saved in the database, and tested.
- **Prototype:** the screen exists, but it uses sample data or isn't saved yet.
- **Planned:** designed, not built yet.

Only describe a feature as working if it's labeled Working here.

---

## Feature list

### Sign-up and onboarding · Working
- Sign up only with an email ending in **cuny.edu**, verified with a 6-digit code.
- Onboarding: choose campus, major, class year, interests and a profile theme, then get suggested clubs, events and people.
- Reserved usernames and rate limits protect accounts.

### Orbit Feed · Working
- Four tabs: **Following, My Campus, All CUNY, Trending** (last 7 days, ranked by votes, likes and comments).
- Posts up to 500 characters with up to 4 photos.
- Reactions (like, upvote, downvote) and threaded comments.
- Special post types: **Lost & Found** (lost or found, with a location) and **Scholarship** (deadline, amount, link), and **event shares**.

### Stations: clubs, groups and forums · Working
- **Official pages** for clubs: students follow them, and only club officers post.
- **Groups** that are open, request-to-join, or invite-only. Private groups show posts and members to members only.
- **Cross-CUNY forums** such as Computer Science and Wellness Check-In. The wellness forum allows **anonymous posts**; moderators can still see who wrote them.
- Member roles: owner, admin, editor, moderator, member, follower. Moderators approve join requests.

### Departures: live events board · Working
- Filters: **Happening Now, Today, This Week**, by campus and by tag.
- **LIVE NOW** and **FREE FOOD** markers.
- RSVP as Going or Interested, with capacity limits, and see which of your connections are going.
- Add to calendar (.ics download).

### Event check-in and badges · Working
- Organizers open a check-in screen showing a **QR code that changes every 30 seconds** (so it can't be shared and reused), a **6-digit code**, or an **honor button**.
- Check-in opens 15 minutes before an event and closes 15 minutes after.
- The organizer's **live attendance count** updates instantly as people check in.
- Every event creates its own badge. Badges are drawn in four shapes: stamp, pin, ticket and patch.
- Badges awarded automatically: **First Signal** (first post), **Campus Hopper** (events at 3 campuses), **Regular Rider** (5 check-ins), **Club Officer** (promoted to a club role). Every verified student also sees a **First Orbit** welcome badge, which is display-only and not stored.
- Students pin up to 6 badges on their profile.

### Orbital Pass, Meet Riders and Card Deck · Working
- **Orbital Pass:** digital student card with name, campus, major, class year, interests, top badges, top clubs and a serial number like PC-XXXXXX. It flips to a **QR code**; scanning it opens that student's card with a Connect button.
- **Meet Riders:** browse students from all campuses by campus, major or interest.
- **Card Deck:** save the cards of people you've met, including which event you met at.
- **Connections:** request, accept, decline, remove.

### Profiles and wall notes · Working
- Four themes: **Orbital Slate, Deep Nebula, Solar Rose, Aurora Mint**.
- Four background patterns: **Clean, Starfield, Orbital Grid, Nebula Dots**.
- Seven accent colors; profile photo and banner.
- **Wall notes:** friends leave short public notes (up to 280 characters). The owner chooses open, require approval, or off, and can hide or pin notes.
- **Visibility:** all of CUNY, my campus only, or connections only.

### Campuses · Working
- All **25 CUNY colleges**, each with its own hub: its clubs and groups, upcoming events and top forum threads.

### Notifications and search · Working
- Instant notifications for connection requests, wall notes, comments, replies, badges and join requests.
- Search across people, clubs and groups, events and posts.

### Launchpad: new-student tools
| Tool | Status | What it does |
|---|---|---|
| Campus Passport | Working | Counts the campuses where you've checked in toward the Campus Hopper badge |
| Free Food Radar | Working | Events tagged free food |
| Study Matcher | Working | Finds study groups by course code (e.g. CSC 220), or creates one |
| First-Semester Checklist | Prototype | Four setup steps; checkmarks aren't saved yet |
| Commute Crew | Prototype | Meet classmates on the same subway line; rider counts are sample numbers |

### Moderation console · Prototype
- Report queue, blocked-word filter and the badge catalog. The screen exists; reports and the word filter aren't saved to the database yet.

### Light and dark mode · Working
- A toggle in the top bar switches the whole app between dark (default) and light.

### Rover assistant · Working
- A round **Rover** button (a little planet rover) sits in the bottom-right corner of every page, above the bottom bar on phones. It opens a chat panel.
- **Finds events for you:** ask "what's happening today?", "free food this weekend", "any coding events at Hunter?" or "CSC 220 review session". Rover searches the Planet CUNY database by time (now, today, tomorrow, a weekday, this weekend, this week, next week, upcoming), campus and topic. It ranks results by the student's campus, major, interests, clubs and RSVPs, and shows them as tappable event cards with the reason each was picked. Past events only appear when you ask about the past.
- Answers questions about the app, clubs and study groups, and links to Brightspace, CUNYfirst, Handshake and CUNY Login.
- Knows BMCC program pages (computer science, business, nursing, psychology, liberal arts, engineering), carried over from the team's earlier MindMate prototype.
- Runs `phi3:mini` through Ollama on the team's own server, with a local Ollama as backup. If no model answers, Rover still shows matching events from the database.
- Safety: messages about self-harm or crisis get a fixed reply with the 988 Suicide & Crisis Lifeline, without going to the model. Limited to 12 messages a minute per student.

### Planned
- **More AI helpers:** event description writer, safety check for posts and wall notes, forum thread summaries.
- **IBM Granite and MCP:** switch Rover to IBM Granite and connect it to Planet CUNY data through an MCP server shared with IBM Bob.

---

## Demo data

The demo comes with all 25 campuses, 4 students, 7 clubs and groups, 5 events (one always live) and sample posts. Password for all: `planetcuny`.

| Login | Student |
|---|---|
| maya.demo@login.cuny.edu | Maya, Hunter, Computer Science. Runs the live Hack Night. |
| dev.demo@login.cuny.edu | Dev, Baruch, Finance |
| amara.demo@login.cuny.edu | Amara, Queens College, Pre-Med |
| leo.demo@login.cuny.edu | Leo, City Tech, Game Design |

These are fictional demo students, not real people.

---

## 90-second demo walkthrough (for screen recording)

Record at 1920×1080 in dark mode, logged in as Maya unless noted.

| # | Screen | What to show | Seconds |
|---|---|---|---|
| 1 | Sign-in page | "Sign in with CUNY email" | 5 |
| 2 | Orbit Feed | Switch tabs: All CUNY, My Campus, Trending | 10 |
| 3 | Departures | "Happening Now" with the LIVE NOW Hack Night; toggle Free Food | 10 |
| 4 | Event page → organizer check-in | Rotating QR code and the live count | 10 |
| 5 | Second browser as Dev | Check in; Maya's count goes up instantly; Dev sees "Badge earned" | 12 |
| 6 | Stations | CS forum thread with comments; the Wellness forum's anonymous post | 10 |
| 7 | Maya's profile | Theme, pinned badges, wall notes | 10 |
| 8 | Orbital Pass | Flip the card to its QR side; Meet Riders grid | 10 |
| 9 | 25 Campuses | Click a campus hub | 6 |
| 10 | Launchpad | Campus Passport and Study Matcher | 7 |
