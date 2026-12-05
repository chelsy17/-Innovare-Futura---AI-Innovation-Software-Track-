# Rover assistant

Rover is Planet CUNY's built-in AI assistant. Like a rover exploring a planet, it explores Planet CUNY and reports back: events that fit the student, clubs and study groups, and where to find things like grades and registration. It grew out of MindMate, the team's earlier BMCC advisor chatbot, and now runs inside the Planet CUNY API.

## What students see

- A round **Rover** button (a little planet rover) in the bottom-right corner of every page once they're signed in. On phones it sits above the bottom bar.
- A chat panel with suggestion chips, an online/offline dot, a bigger/smaller toggle, and under answers: **event cards** (time, Live and Free food tags, campus, why it was picked) and link chips.
- Enter sends, Shift+Enter adds a new line, Escape closes the panel.

## How it finds events

`apps/api/src/modules/ai/eventFinder.ts` reads the question and queries the database directly:

| The student says | Rover searches |
|---|---|
| "right now", "happening now" | events live at this moment |
| "today", "tonight" | the rest of today |
| "tomorrow", "Friday", "this weekend", "this week", "next week" | that period |
| anything else | all upcoming events |
| "last week", "yesterday", "did I miss" | past events (only when asked) |
| "Hunter", "City Tech", "BMCC", "my campus" | that campus |
| "free food", "pizza", "hungry" | events tagged free food |
| "CSC 220", "coding", "scholarship", ... | course codes and topics in title, tags and description |

Results are ranked by topic match, then the student's profile: their campus, major, interests, the clubs and groups they belong to, and events they RSVP'd to. Only events in spaces the student can see are returned (the same rule as Departures). The top 5 are shown as cards, and the model is told to mention only those.

If the AI server is down, Rover still shows the matching event cards from the database.

## Files

| File | Purpose |
|---|---|
| `apps/api/src/modules/ai/eventFinder.ts` | Understands the question and finds and ranks events |
| `apps/api/src/modules/ai/service.ts` | Builds the prompt from live data and calls the model |
| `apps/api/src/modules/ai/knowledge.ts` | Assistant name, app guide, CUNY links, BMCC programs, crisis reply |
| `apps/api/src/modules/ai/ollama.ts` | Ollama client: team server first, local Ollama as backup |
| `apps/api/src/modules/ai/{routes,controller,schemas}.ts` | `GET /api/ai/status`, `POST /api/ai/chat` |
| `apps/web/src/components/Assistant.tsx` + `.module.css` | Button, chat panel and event cards |
| `apps/web/public/rover-logo.svg` | The button logo (replace this file to change it) |

To rename the assistant, change `ASSISTANT_NAME` in `knowledge.ts` and in `Assistant.tsx`.

## Model server

Rover uses the team's Ollama server at `https://ollama-pcuny.mipilar.com`, protected by Cloudflare Access. Each computer needs the service token in **`apps/api/.env.local`**:

```
OLLAMA_CF_CLIENT_ID=...
OLLAMA_CF_CLIENT_SECRET=...
```

`.env.local` is git-ignored. **Never put the token in `.env` or `.env.example`**: `apps/api/.env` is committed to the public repo, so anything in it is public.

Without the token (or if the server is off), Rover tries Ollama on the same computer (`http://localhost:11434`). If that isn't running either, Rover says it's offline but still shows event cards.

Optional settings in `apps/api/.env` (defaults shown):

```
OLLAMA_URL=https://ollama-pcuny.mipilar.com
OLLAMA_MODEL=phi3:mini
OLLAMA_FALLBACK_URL=http://localhost:11434
OLLAMA_FALLBACK_MODEL=phi3:mini
OLLAMA_TIMEOUT_MS=90000
AI_WEB_LOOKUP=true
```

### Check the server from a terminal

macOS:

```
curl https://ollama-pcuny.mipilar.com/api/tags -H "CF-Access-Client-Id: YOUR_ID" -H "CF-Access-Client-Secret: YOUR_SECRET"
```

A list of models means it works. An HTML page or a redirect means the token is wrong or the Cloudflare Access policy doesn't include it. The API terminal also prints `[rover] ... Cloudflare login redirect` in that case.

## Safety

- Signed-in students only; 12 messages a minute per student.
- Messages about self-harm or crisis get a fixed reply with the 988 Suicide & Crisis Lifeline and campus counseling, without going to the model.
- The model is told to use only the data it's given. Event cards come straight from the database, not from the model.
- Chats are not stored in the database.
- The BMCC lookup only fetches six fixed bmcc.cuny.edu program pages. Set `AI_WEB_LOOKUP=false` to turn it off.
