# Video sources for Planet CUNY

These files describe Planet CUNY accurately, so AI tools can make a video or presentation about it without guessing. They're based on the code in this repository as of December 5, 2026.

| File | Contents |
|---|---|
| `01-overview.md` | Problem, solution, who it's for, why it matters |
| `02-features-and-demo.md` | Every feature with its status (Working, Prototype, Planned), demo logins, a 90-second walkthrough |
| `03-design-orbital-station.md` | The app's actual "Orbital Station" design: colors, fonts, logo, vocabulary |
| `04-technology-ai-safety.md` | How it's built, the AI plan (IBM Bob, MCP, IBM Granite), privacy and safety |
| `05-video-brief.md` | Audience, structure, sample narration, do's and don'ts, NotebookLM prompt, screens to record |
| `Planet-CUNY-Video-Sources.pdf` | All five files in one PDF, for tools that take a single upload |

## Making a video with NotebookLM

1. Create a new notebook and add the **PDF** (or the five `.md` files) as sources.
2. In the Studio panel, choose **Video Overview → Explainer** and click the pencil icon.
3. Paste the steering prompt from `05-video-brief.md` and generate.

## Making a video with RepoClip

RepoClip reads this repository's root `README.md`. Replace it with `README-suggested.md` from this folder first, so the video reflects the full project.

## Keeping these files accurate

When a feature changes from Prototype or Planned to Working, update its label in `02-features-and-demo.md`.
