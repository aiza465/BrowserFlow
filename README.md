# BrowserFlow

No-code browser automation platform. Users visually build workflows (navigate,
click, type, extract data, download files, conditionals, loops) and run them
on-demand or on a schedule, without writing code.

## Architecture

```
┌─────────────┐      REST/JWT      ┌──────────────────┐
│   React     │ ─────────────────▶ │   API Server      │
│  (builder,  │ ◀───────────────── │  (Express)        │
│   runs UI)  │                    │  - CRUD workflows │
└─────────────┘                    │  - enqueue runs   │
                                    │  - schedules      │
                                    └─────────┬─────────┘
                                              │ enqueue job
                                              ▼
                                    ┌──────────────────┐
                                    │     BullMQ        │◀── Redis
                                    │  "workflow-runs"  │
                                    │  queue + repeat-  │
                                    │  able cron jobs   │
                                    └─────────┬─────────┘
                                              │ pick up job
                                              ▼
                                    ┌──────────────────┐
                                    │  Worker process    │
                                    │  - Playwright      │
                                    │  - step executor    │
                                    │  - writes Run rows  │
                                    │  - saves screenshots │
                                    │    & downloads       │
                                    └─────────┬─────────┘
                                              ▼
                                    ┌──────────────────┐
                                    │   PostgreSQL       │
                                    │  Users/Workflows/   │
                                    │  Runs/Schedules      │
                                    └──────────────────┘
```

- **Workflows** are stored as JSON step trees (`backend/src/engine/steps.js` defines
  every step type). No code is generated or executed — steps are *interpreted*
  by the executor, which is what makes this safe and truly "no-code".
- **API server** (`backend/src/server.js`) only handles CRUD + enqueueing. It never
  touches a browser.
- **Worker** (`backend/src/worker.js`) is a separate process (scale horizontally)
  that pulls jobs off BullMQ, spins up a Playwright browser context, and walks
  the step tree via `engine/executor.js`.
- **Scheduler** (`backend/src/scheduler.js`) turns `Schedule` rows into BullMQ
  repeatable jobs (cron syntax), so scheduled runs are just normal jobs enqueued
  automatically.

## Supported step types (v1)

| Type | What it does |
|---|---|
| `navigate` | Go to a URL |
| `click` | Click a selector (or text=... ) |
| `type` | Type text into a selector |
| `selectOption` | Choose a `<select>` option |
| `waitForSelector` | Wait for an element to appear |
| `wait` | Fixed delay (ms) |
| `extract` | Scrape text/attribute from selector(s) into the run result, supports lists |
| `screenshot` | Capture a screenshot, saved as a run artifact |
| `download` | Click something that triggers a file download, save it as a run artifact |
| `condition` | If selector exists/matches → run child steps, else run `else` steps |
| `loop` | Repeat child steps N times or once per element matching a selector |
| `submitForm` | Fill multiple fields (map of selector→value) then click submit, one step |

Steps nest via `children` (for `condition`/`loop`), so the JSON is a tree, and the
React builder renders/edits that tree with plain forms — no drag-and-drop canvas
needed for v1, which keeps the no-code UI honest and fast to build on.

## Running locally

### 1. Infra
```bash
docker run -d --name bf-postgres -e POSTGRES_PASSWORD=postgres -e POSTGRES_DB=browserflow -p 5432:5432 postgres:16
docker run -d --name bf-redis -p 6379:6379 redis:7
```

### 2. Backend
```bash
cd backend
cp .env.example .env      # edit DATABASE_URL / REDIS_URL / JWT_SECRET if needed
npm install
npx prisma migrate dev --name init
npx playwright install --with-deps chromium

npm run dev        # API server on :4000
npm run worker      # in a second terminal: the Playwright execution worker
```

### 3. Frontend
```bash
cd frontend
npm install
npm run dev         # Vite dev server on :5173, proxies /api to :4000
```

Open http://localhost:5173, register a user, build a workflow, hit "Run now",
and watch the run history for logs / screenshots / downloaded files.

## Scaling notes for production

- Run multiple `npm run worker` processes (or containers) — BullMQ handles
  concurrency and locking, so this is horizontal scaling for free.
- Put downloaded files / screenshots in S3-compatible storage instead of local
  disk (swap the two `fs.writeFile` calls in `worker.js`/`executor.js`).
- Add a per-workflow concurrency limit and per-user rate limiting on the queue.
- Add a `browser pool` (reuse warm Chromium contexts) if run volume is high —
  v1 launches a fresh context per run for isolation/simplicity.
