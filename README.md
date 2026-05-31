# Opportunity Hunter AI

A personalised opportunity discovery dashboard that aggregates live jobs, hackathons, fellowships, and remote roles from multiple sources, then uses an LLM to score and explain each match against your declared skills.

Built with Next.js 16 (App Router, Turbopack) and Llama 3.3 70B running on Cerebras Cloud (free tier).

## Features

- **Multi-source aggregation** — Live jobs from RemoteOK plus curated entries from Indeed, We Work Remotely, Jobicy, Meetup, Luma, Devpost, and Unstop.
- **Two-stage matching** — Every opportunity gets an instant heuristic score (skill overlap + location). The top 12 candidates are upgraded with LLM-generated reasoning, a `whyItMatches` paragraph, and a `skillsGap` array.
- **Interest filtering** — Toggle Jobs, Hackathons, and Remote Work to narrow the feed.
- **In-dashboard AI assistant** — A chat sidebar that knows your skills and current matches. Ask things like "What should I apply for?" or "What skills am I missing?" and get markdown-formatted advice.
- **One-click "Ask Assistant"** — Each opportunity card has a button that scrolls to the chat and sends a context-aware question about that role.
- **Heuristic fallback** — If no API key is configured (or the LLM call fails), a deterministic engine still produces scores, reasons, and gap analysis so the app never goes blank.

## Tech stack

- Next.js 16 (App Router, Turbopack, React 19)
- TypeScript
- Tailwind CSS v4 + custom CSS variables for the dark/glass theme
- Axios for client-side API calls
- Cerebras Cloud Chat Completions API (`llama-3.3-70b` by default)

## Project layout

```
src/
  app/
    api/
      chat/route.ts            # POST /api/chat       — career advice chat
      opportunities/route.ts   # POST /api/opportunities — fetch + score listings
    dashboard/page.tsx         # Matched opportunities + chat assistant
    profile/page.tsx           # Skills, interests, API key configuration
    page.tsx                   # Landing page
    layout.tsx                 # Root layout, header, footer
    globals.css                # Theme tokens and component styles
  lib/
    wire.ts                    # Multi-source opportunity aggregator
    cerebras.ts                # LLM matching + chat advice + heuristic fallback
```

## Getting started

### Prerequisites

- Node.js 20+
- npm (lockfile is `package-lock.json`)

### Install

```bash
npm install
```

### Configure API keys

Two keys are used. Both are optional — the app degrades gracefully without them.

| Key | Used for | Where to get it |
|---|---|---|
| `CEREBRAS_API_KEY` | LLM-powered match reasoning and chat replies | https://cloud.cerebras.ai/ (free tier, ~1M tokens/day) |
| `WIRE_API_KEY` | Reserved for future Anakin Wire integration | https://anakin.io |

You can provide them in either way:

**Option A — Through the UI (recommended for local dev):**

Open `/profile`, paste keys into the API Keys section, save. Keys are stored in `localStorage` and forwarded with each request.

**Option B — As environment variables:**

Create `.env.local` in the project root:

```env
CEREBRAS_API_KEY=csk-...
```

Server-side code falls back to `process.env.CEREBRAS_API_KEY` if no key is supplied per-request.

### Run the dev server

```bash
npm run dev
```

Open http://localhost:4000 (configured in `package.json` via `next dev -p 4000`).

### Build for production

```bash
npm run build
npm start
```

## Usage flow

1. Visit `/profile`, add your skills (Enter or comma to add a tag), pick interest categories, paste your Cerebras key, save.
2. You're redirected to `/dashboard`. The app:
   - Pulls live jobs from RemoteOK and merges curated listings.
   - Filters by interests and prioritises by skill overlap.
   - Scores everything with the heuristic engine.
   - Sends the top 12 to Cerebras for richer reasoning.
3. Cards show a match meter, the LLM rationale, required-skill tags, and two actions:
   - **Apply Now** — opens a search/listing page on the original source.
   - **Ask Assistant** — scrolls to the chat and asks why you're a good match.

## Design notes

### Why two-stage matching?

A single dashboard load can produce 30+ opportunities. Sending each one to the LLM blows past free-tier rate limits and adds noticeable latency. Instead:

- Cheap heuristic runs synchronously over every listing.
- Only the top 12 by heuristic score are enriched with the LLM, with `AI_CONCURRENCY = 3` parallel requests.
- The remaining listings keep their heuristic scores and reasons. Their cards still render with sensible content.

Tunable in `src/app/api/opportunities/route.ts` (`MAX_AI_ENRICHMENTS`, `AI_CONCURRENCY`).

### Switching models or providers

`src/lib/cerebras.ts` is OpenAI-compatible. To swap models, change `CEREBRAS_MODEL`. To use a different provider (Groq, Together, OpenRouter, local Ollama), change `CEREBRAS_URL` and the auth header — the request/response shapes are the same.

### Heuristic fallback

`calculateHeuristicMatch` in `src/lib/cerebras.ts`:

- Computes skill overlap ratio against `skills_required`.
- Adds a small bonus for remote roles.
- Clamps the score to `[45, 98]`.
- Generates a templated `reason`, `whyItMatches`, and `skillsGap` so the UI always has content to render.

## Available scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the Turbopack dev server |
| `npm run build` | Production build |
| `npm start` | Run the built app |
| `npm run lint` | ESLint check |

## Known limitations

- RemoteOK is the only live data source. Other sources are templated; the `fetchOpportunities` function is the place to wire them up via real APIs (Anakin Wire actions, scraper services, etc.).
- Cerebras' free tier is generous, but if it's ever down, the heuristic engine renders sensible scores so the dashboard never goes blank.
- API keys live in `localStorage` for convenience. Don't ship this pattern to production without moving keys server-side.
- The heuristic injects a couple of the user's skills into `skills_required` to seed matches. This is a UX nicety for the demo; replace with real parsed requirements when wiring real listing APIs.

## License

MIT — see [LICENSE](./LICENSE).
