# Planet CUNY design system: "Transit Cosmos"

Planet CUNY looks like a **printed transit map of a galaxy**: warm newsprint paper, real ink, flat color. Campuses are stations on route lines. Events depart from a board. Your student card is a transit pass. Badges are ink stamps, enamel pins, tickets and sewn patches.

All values live in `apps/web/src/styles/tokens.css`. **Never hard-code a color, font, size, spacing or shadow in a component.** Use the variables. `apps/web/src/lib/design.ts` has helpers for accents (`onAccent`, `campusLine`, `accentStyle`). The Station Check page (`/station`) is a working reference for the board, bullets, pass, split-flap and buttons.

---

## 1. Principles

1. **Print, not screen.** Flat fills, solid ink rules, square corners, print offsets. No gradients, glows, blur or glass.
2. **Signage speaks, body explains.** Big decisions (titles, buttons, tabs, times) use condensed heavy uppercase signage. Everything you read in sentences uses IBM Plex Sans.
3. **Color means a line.** Accent colors are route colors. Use them for bullets, rules, stripes, stamps and fills, not for paragraphs of text.
4. **Numbers are mono.** Times, codes, counts, serials and dates use IBM Plex Mono with tabular figures.
5. **One live thing at a time.** Signal yellow means "live" or "look here". Don't use it for decoration.

## 2. Color

| Token | Hex | Use |
|---|---|---|
| `--paper` | #F3EEE3 | Page background |
| `--paper-2` | #E9E2D3 | Panels, inset areas, stripes |
| `--paper-3` | #DDD4C1 | Pressed states, dividers on paper-2 |
| `--ink` | #17171A | Text, borders, offsets |
| `--ink-2` | #3A3A40 | Secondary text |
| `--ink-3` | #5E5D59 | Muted text (smallest allowed contrast for small text) |
| `--signal` | #F5C518 | Live markers, focus ring, highlights |
| `--steel` | #8B8E91 | Disabled, inactive lines. Not for text on paper. |

**The 7 accents** (the only colors users can choose for profiles, notes, badges and spaces):

| Line | Token | Hex | Text on this fill (`onAccent`) | As text on paper? |
|---|---|---|---|---|
| Manhattan | `--line-manhattan` | #1C3FAA | white | yes (7.8:1) |
| Brooklyn | `--line-brooklyn` | #E8432E | white, bold ≥ 14px only | large only |
| Queens | `--line-queens` | #9B3FB5 | white | yes (4.8:1) |
| Bronx | `--line-bronx` | #138A4A | white, bold ≥ 14px only | large only |
| Staten Island | `--line-staten` | #FF6319 | ink | no |
| Signal | `--line-signal` | #F5C518 | ink | no |
| Steel | `--line-steel` | #8B8E91 | ink | no |

- Set the current accent on a subtree with `style={accentStyle(hex)}`; children use `var(--accent)` and `var(--on-accent)`.
- Campus bullets are colored by **borough** (`campusLine(campus)`); all-CUNY spaces use steel.
- Semantic: `--success` (Bronx green), `--danger` (Brooklyn red), `--info` (Manhattan), `--warning`/`--live` (signal). Show errors as an ink sentence on a pale tinted panel with a 4px red left rule; never red text alone.
- **Departures board** colors (`--board`, `--board-2`, `--board-ink`, `--board-muted`, `--board-amber`) stay dark in every theme.

## 3. Typography

| Role | Font | Recipe |
|---|---|---|
| Signage: page titles, card names, buttons, tabs, board rows | Archivo (variable width) | `.sign` class: `font-stretch: var(--sign-stretch)` (68%), weight 850, uppercase, line-height 1 |
| Body | IBM Plex Sans | 16px / 1.5. Bold 600–700 for emphasis. |
| Data: times, codes, counts, serials | IBM Plex Mono | `.mono` class: tabular figures, slight tracking |
| Labels above values | IBM Plex Sans | `.caps` class: 12px, 600, uppercase, tracked, `--ink-3` |

Scale: `--text-2xs` 11 · `xs` 12 · `sm` 14 · `md` 16 · `lg` 19 · `xl` 24 · `2xl` 32 · `3xl` 44 · `4xl` 60 (px). Use at most three sizes per component. Keep line length under `--content-max` (40rem) for reading.

## 4. Space, lines, corners, depth

- 4px grid: `--space-1` (4) … `--space-16` (64). Page gutter `--gutter` (24). Max page width `--page-max`.
- Rules: `--border` (2px ink) is the default outline. `--border-heavy` (3px) for page chrome and the main panel. `--border-hair` (1px) for lists.
- Corners: **square by default** (`--radius-0`). `--radius-1` (2px) for inputs. `--radius-2` (6px) only for the transit pass. `--radius-pill` only for route bullets and toggles.
- **Print offsets instead of shadows:** `--offset-sm` (2px), `--offset` (4px), `--offset-lg` (6px), `--offset-accent`. Solid, no blur. Pressed: `transform: translate(2px, 2px); box-shadow: none`.
- Paper grain is applied once on `body` (`--grain`). Don't add other textures.

## 5. Components (recipes)

### Route bullet (campus)
Circle of `--bullet-size` (28px; `-sm` 20, `-lg` 40) filled with `campusLine(campus)`, text `onAccent(color)`, Archivo at 62% width, weight 900. Codes of 3–4 letters (CCNY, BMCC, KBCC, GIT) become a pill: `width: auto; min-width: var(--bullet-size); padding: 0 .45em`. Tooltip/`title` = full campus name. Always pair a bullet with the short name the first time it appears on a screen.

### Buttons
- **Primary:** ink fill, paper text, `--border`, `--offset-sm`, signage text. Pressed shifts into its offset.
- **Secondary:** paper fill, ink text, same border.
- **Accent:** `--accent` fill, `--on-accent` text (follow, join, RSVP).
- **Quiet:** text only, underline on hover.
- Disabled: 55% opacity, no offset, `cursor: not-allowed`. Minimum target 44×44 on touch.

### Inputs
Paper fill, `--border`, `--radius-1`, 8×12px padding, `.caps` label above, help text below in `--ink-3`. Error: red left rule + sentence from `fieldErrors(err)`. Character counters (posts 500, notes 280) in mono, turning `--danger` near the limit.

### Tabs (feed tabs, profile sections)
A "line selector": a row of signage labels sitting on a 3px ink rule; the active tab gets a 6px bar in `--accent` under it and full ink; inactive tabs `--ink-3`. Use `role="tablist"`.

### Departures board (live events)
Dark panel (`--board`), 3px ink border, `--offset-lg`. Header in amber signage with a split-flap clock, amber 2px rule beneath. Rows: **time** (mono, amber, split-flap), **route bullet**, **title** (signage) with "via" line (space · room) in `--board-muted`, **status** chip at the end:
`NOW` (amber fill, slow blink, no blink under reduced motion) · `BOARDING` (check-in window open, amber outline) · `ON TIME` · `DEPARTED` · `CANCELLED` (muted). Sections on the events dashboard: *Happening now*, *Later today*, *This week*. The Station Check board is the reference implementation.

### Split-flap
Each character on its own dark flap with a hinge line; changed characters flip in, staggered by `--flap-dur`. Wrap the real value in a visually hidden span for screen readers. Use for times, live counts and codes only. Reference: `pages/StationCheck/SplitFlap.tsx`.

### Student card (transit pass)
- ID-1 ratio: `aspect-ratio: var(--card-ratio)`, width `--card-width` (≈344px), `--radius-2`, `--border`, `--offset`.
- **Front:** 10px accent stripe on the left edge, a **punch hole** (14px circle, top-right), avatar (square, 1px ink frame), name in signage, pronouns, route bullet + campus, major and class year, up to 3 interests as small outlined tags, serial `PC-XXXXXX` in mono at the bottom, "Member since" in `.caps`.
- **Back:** QR of `window.location.origin + card.qrPath` (qrcode.react, ink on paper), top 3 badges (small), top 3 spaces with role, serial again.
- **Flip:** 3D rotateY on click/Enter/Space, 400ms; under reduced motion, cross-fade instead. A "Show QR" button flips it too (accessible name changes).
- Theme: the card takes the owner's `theme.accent`; the card face stays paper even in Night Service so it reads as a printed object.
- Restricted cards (`restricted: true`): show only name, avatar, pronouns, campus and a note "This student shares their card with {visibility} only".

### Badges (render from `BadgeArt`)
SVG, `viewBox="0 0 120 120"`, sized 48 / 72 / 120. `color` from art, glyph in Archivo 900, label in Plex Mono uppercase.
- **stamp** (ink stamp): circle r=54 with 3px dashed ring in color, inner solid circle r=40 in color, glyph centered in `onAccent(color)`, label set on a circular path around the ring. Slight rotation (−6°) and 0.92 opacity "ink" look; an optional rough edge via `feTurbulence` displacement at low scale.
- **pin** (enamel pin): solid rounded shield or circle with a 4px ink outline and a paper-colored 2px inner highlight line at top-left (not a gradient), glyph centered, label on a small ribbon below.
- **ticket**: horizontal rectangle with semicircle notches on both short sides, perforation dots (mono "·") down one third, glyph in the big part, label in mono in the stub.
- **patch** (sewn patch): circle or rounded hexagon filled with color, a dashed "stitch" stroke 5px inside the edge in `onAccent(color)`, thick 4px ink outline, glyph centered.
Event badges show "Earned at {event} · {date}" on hover/focus. Never use emoji.

### Wall notes (flyers taped to a station wall)
Notes sit on a `--paper-2` "wall" in a loose masonry grid. Each note: paper card (or tinted 12% with `note.color`), `--border-hair`, small random rotation (−2° to 2°, derived from the note id so it's stable), and a strip of **tape** (a 48×16 translucent `--paper-3` rectangle, rotated) at the top. Pinned notes get a pushpin dot in signal yellow and come first. Pending notes (owner view) show a dashed border and Approve / Hide buttons. Body text is Plex Sans; author line in `.caps`.

### Post card
Paper panel with `--border`, `--offset-sm`. Header: avatar, display name, route bullet, space name (or the page as author when `postedAsSpace`), time in mono. Type banners:
- `LOST_FOUND`: a full-width signage strip "LOST" (Brooklyn red) or "FOUND" (Bronx green) with the location.
- `SCHOLARSHIP`: a ticket-like aside with amount and deadline (mono), signal yellow edge.
- `EVENT_SHARE`: a mini departures row (time, bullet, title) linking to the event.
- Anonymous: "Anonymous rider" with a steel bullet "?"; moderators also see a small "visible to moderators: @user" line.
Footer actions: Like, Up/Down (show `score`), comments count. Images: 1 full width, 2–4 in a 2×2 grid, square corners, 1px ink frame.

### Profile page
Wrapper element gets `data-theme={theme.preset}` and `data-pattern={theme.pattern}` and `style={accentStyle(theme.accent)}`. Banner (if any) in a 3:1 frame with an accent rule under it. Sections as tabs: Posts · Wall · Badges · Events · Spaces. Pinned badges (≤ 6) sit in a "badge rail" under the name.

### Empty states, loading, errors
Empty: a short signage line plus one sentence and one action ("NO DEPARTURES TODAY" · "Check this week's board"). Loading: skeleton blocks in `--paper-2` (no shimmer under reduced motion). Errors: `errorMessage(err)` in the error panel recipe.

## 6. Themes and patterns (profiles)

| Preset | Look |
|---|---|
| `subway` | Default newsprint |
| `night` | "Night Service": dark paper, light ink, offsets in the accent |
| `riso` | Risograph: pink-cream paper, navy ink, offsets misregistered in the accent |
| `hudson` | Hudson River morning: cool grey-green paper, slate ink, thinner rules |

Patterns: `none`, `halftone`, `grid`, `stars`, tinted with `--accent`. Apply `data-theme` and `data-pattern` on the **profile wrapper only**, never on `<html>`; the rest of the app stays default. Themes are presets only: never accept custom CSS or HTML from users.

## 7. Motion
Durations `--dur-fast` (120ms), `--dur` (200), `--dur-slow` (400), `--flap-dur` (60 per step). Ease `--ease-out`. Motion is for state changes (flap, flip, press), not decoration. `prefers-reduced-motion` sets every duration to 0; also turn off blink and 3D flips there.

## 8. Accessibility
- Contrast: body text ≥ 4.5:1 (use `--ink`/`--ink-2`/`--ink-3` only). Accent text only per the table above.
- Focus: global `:focus-visible` ring (signal yellow + ink). Don't remove it.
- Every icon-only button has an `aria-label`. Live counts use `aria-live="polite"`. Split-flap exposes the plain value.
- Color is never the only signal: statuses also have words (NOW, LOST, FOUND, PENDING).
- Forms: real `<label>`s, errors linked with `aria-describedby`.

## 9. Avoid
Purple/blue gradients · glassmorphism or blur · emoji icons · KPI stat-card dashboards · generic rounded white cards with soft shadows · drop shadows with blur · Tailwind or UI kits · CUNY's official logo, seals or brand colors · custom user CSS/HTML.

## 10. Footer (every page)
> Planet CUNY is a student project, not affiliated with or endorsed by The City University of New York.

It's already in `src/app/AppShell.tsx` (`SiteFooter`). Keep the wording exact.
