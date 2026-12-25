# ARK-100K

**A spaceship with 100,000 beds, and real people booking them.**

ARK-100K turns an animated story on Instagram into a place its audience can enter. Viewers watch a reel by [@storiesbykyro](https://www.instagram.com/storiesbykyro/), open the site, walk through a 3D ship in the browser, book one numbered pod, choose a job and get a boarding pass to share. Every booking moves the same live counter for everyone.

**Live:** [ark100k.space](https://ark100k.space)

![The ARK-100K on its launch pad](apps/web/public/ship/hero.webp)

## Contents

- [Impact](#impact)
- [What passengers can do](#what-passengers-can-do)
- [Tech stack](#tech-stack)
- [System architecture](#system-architecture)
- [How booking works](#how-booking-works-one-email--one-seat)
- [Roles and tasks: system design](#roles-and-tasks-system-design)
- [CI/CD pipeline](#cicd-pipeline)
- [Deployment](#deployment)
- [Security and privacy](#how-sign-in-works)
- [Run it locally](#run-it-locally)
- [Project structure](#project-structure)
- [Roadmap](#roadmap)

## Impact

| | |
|---|---|
| **Audience** | 6,600+ Instagram followers on @storiesbykyro, the community the ship is built for |
| **Passengers** | 166 people with a confirmed email and a booked pod, one day after launch |
| **Response to the story** | 1,400+ comments on the first ARK reel, many of them choosing a pod or a job |
| **Capacity** | 100,000 individually numbered pods, 99,995 of them bookable |
| **Running cost** | One $7 a month server, plus free tiers |

Figures from 25 December 2026. Followers and passengers are different numbers: a passenger has an account, a confirmed email and a pod. The [live passenger count](https://api.ark100k.space/api/v1/ship/status) is public and always real.

**Why it matters:** a comment under a video is gone in a day. A pod number, a job and a passenger number stay, and they give people a reason to come back for the next episode.

**What passengers chose:** flight crew 60, observation deck 25, engineering 23, survival academy 20, kitchen 15, med bay 12, garden 9, library 2.

## What passengers can do

- **Explore the ship:** the launch pad, an X-ray view of all pods, and nine rooms to walk through in first person.
- **Book a pod:** type any number from 1 to 100,000, or ask for a window, the engines or a place near the sealed Pod 069.
- **Choose one of eight jobs**, each with its own room and page.
- **Get a boarding pass** with a permanent passenger number, a QR code and a story-sized picture.
- **Invite a friend:** a shared pass offers the closest free pod.
- **Read** the story, the jobs, the rooms and six science pages with sources.
- **Control their data:** hide their name, download everything, or delete the account.

## Tech stack

| Layer | Technology |
|---|---|
| **Language** | TypeScript across website, API and shared code, Python for the 3D pipeline, Bash for the server |
| **Website** | React 19, Vite 7, React Router 7, CSS Modules |
| **3D in the browser** | three.js, React Three Fiber, drei, custom GLSL shaders, meshopt-compressed GLB |
| **3D production** | Blender (`bpy`) with Cycles, OpenCV, Pillow, NumPy. Every model is built by script and its light is baked |
| **API** | Node.js 22, Fastify 5, Zod, Pino |
| **Database** | SQLite in WAL mode through better-sqlite3, STRICT tables, append-only migrations |
| **Live updates** | Server-Sent Events |
| **Sign-in** | Ed25519 JWTs (jose), rotating refresh tokens, argon2id, emailed one-time codes |
| **Email** | Nodemailer over SMTP, with daily allowances and a second sender as fallback |
| **Bot protection** | Cloudflare Turnstile, rate limits per network and per account |
| **Hosting** | Cloudflare Pages (website), AWS Lightsail (API), Cloudflare Tunnel and DNS |
| **Containers** | Docker, Docker Compose, GitHub Container Registry |
| **Backup** | Litestream to Cloudflare R2, switched on by adding R2 keys |
| **CI/CD** | GitHub Actions, Wrangler, Dependabot |
| **Quality** | Vitest, ESLint, TypeScript checks, secret scan, `npm audit` |
| **Monorepo** | npm workspaces, with one shared package for rules, types and story facts |

## System architecture

```mermaid
flowchart LR
  V[Visitor's browser<br/>React + three.js]
  subgraph CF[Cloudflare]
    P[Pages<br/>website and 3D files]
    T[Turnstile]
    E[DNS, edge cache<br/>and tunnel]
  end
  subgraph AWS[AWS Lightsail, one server]
    C[cloudflared]
    A[Fastify API<br/>Docker container]
    D[(SQLite, WAL)]
    L[Litestream<br/>optional]
  end
  M[SMTP mail senders]
  R[(Cloudflare R2)]
  V --> P
  V --> T
  V -->|REST and live events| E
  E --> C --> A
  A --> D
  A -->|one-time codes| M
  D --> L --> R
```

**The main design choices**

| Problem | Decision |
|---|---|
| Two people tap the same pod | Check and write happen in one database transaction, with primary key and unique constraints behind it |
| Slow email while booking | The pod is held for 10 minutes, and for 15 once the sign-up form is sent, so it outlives the code |
| A reel sends everyone at once | Public answers are cached at the edge and in memory. The pod list is built once and sent to everyone |
| Everyone wants the live count | One event stream, at most one update a second, capped at 2,000 open connections |
| Free mail plans have a daily limit | Usage is counted in the database. New sign-ups stop at 85%, so existing passengers can still log in |
| 3D on ordinary phones | Light is baked in Blender, so there are no real-time shadows. Slow devices switch to a lighter version |
| 100,000 pods in one drawing | 4,824 lights stand for all pods, about 21 real pods to a light |
| One small server | One process and one database file: nothing to synchronise, and simple to restore |

**Limits today:** the API runs on one server, so a restart is a short interruption. Moving to several servers would mean replacing SQLite with PostgreSQL and sharing the live events through a message bus such as Redis.

### Data model

```mermaid
erDiagram
  users ||--o| pods : "sleeps in"
  users ||--o{ devices : trusts
  users ||--o{ sessions : opens
  devices ||--o{ sessions : carries
  sessions ||--o{ refresh_tokens : rotates
  users ||--o{ otp_challenges : confirms
  users ||--o{ pod_holds : reserves
  users {
    text id PK
    text username UK
    blob email_hash UK
    blob email_enc
    text age_band
    int boarding_no UK
  }
  pods {
    int number PK
    text user_id UK
    text status
    text department
    int show_public
  }
  pod_holds {
    int number PK
    blob device_hash
    int expires_at
  }
```

### Main API routes (`/api/v1`)

| Area | Routes |
|---|---|
| **Ship** | `GET /ship/status`, `/ship/pods`, `/ship/visual/:index`, `/ship/pass/:pod`, `/ship/stream` (live) |
| **Pods** | `GET /pods/availability`, `GET, POST, DELETE /pods/hold`, `POST /pods/claim`, `PATCH /pods/visibility` |
| **Sign-in** | `POST /auth/signup`, `/login`, `/otp/verify`, `/otp/resend`, `/refresh`, `/logout`, `/password/forgot`, `/password/reset` |
| **Account** | `GET /me`, `GET /me/devices`, `DELETE /me/devices/:id`, `GET /me/export`, `DELETE /me` |

## How booking works (one email = one seat)

```mermaid
sequenceDiagram
  actor P as Passenger
  participant W as Website
  participant A as API
  participant D as SQLite
  participant M as Mail
  P->>W: Chooses a pod and presses Take pod
  W->>A: POST /pods/hold
  A->>D: Check and hold in one transaction
  A-->>W: Held for 10 minutes
  P->>W: Job, details, bot check
  W->>A: POST /auth/signup
  A->>D: Link the hold to the new account
  A->>M: 6-digit code
  P->>W: Enters the code
  W->>A: POST /auth/otp/verify
  A->>D: Hold becomes the pod, passenger number given
  A-->>W: Boarding pass
  A-->>W: New count to everyone on the live stream
```

1. **Choose a pod.** The number box starts with a random free pod. People can type their own, use the place buttons, or tap the X-ray ship. If a pod is taken, the closest free one is offered.
2. **Take it.** Only now is it held. One hold per browser, and at most 60 per network in ten minutes, which leaves room for many phones behind one mobile address.
3. **Pick a job and fill in the form.** The pod is theirs only after the email code is confirmed.
4. **It's final.** One pod per account, with no moving and no second booking.

Rules enforced on the server:
- Email addresses are unique. Aliases count as the same inbox: dots and `+` on Gmail, `+` on Outlook, iCloud, Proton and Fastmail.
- Nobody can sign up while logged in.
- Under-18 names are never public.
- Unconfirmed sign-ups are deleted after 7 days. Deleting an account frees its pod.
- Five pods can't be booked: 069 is sealed, and 067, 777, 999 and 100,000 are kept by the story.

## The boarding pass

- **Passenger number:** given once, in the order people board (migration 4). It never changes and is never reused. Numbers up to 1,000 get a "Founding crew" stamp (`FOUNDING_CREW` in `packages/shared/src/canon.ts`).
- **Picture:** drawn in the browser on a canvas (`apps/web/src/pass/drawPass.ts`), so the server does no image work. The shared copy is 1080×1920, with the pass clear of the bars Instagram draws over a story. Phones open their share sheet, computers download it, and browsers inside Instagram and Facebook show it to press and hold.
- **Link and QR code:** `/p/<pod>` shows the pass and offers the closest free pod, next door if possible. It answers from `GET /api/v1/ship/pass/:pod`, which holds nothing the seat map doesn't already show.
- **Names:** hidden until the passenger turns on "Show my name to others". Always hidden for under-18s, on the server.

## Roles and tasks: system design

> **Status:** choosing a role, the role pages and the rooms are **live**. The daily tasks, ship systems and crew missions below are the **design for the next version** and are not in the code yet.

Each passenger has one role. It decides which room they work in, which task they get and which part of the ship depends on them.

| Role | Room | Daily task (30 to 60 seconds) | Ship system | What everyone sees change |
|---|---|---|---|---|
| **Flight crew** | Bridge | Steer around debris and correct the course | Course | The line and distance on the bridge |
| **Med bay** | Med bay | Find the heartbeat that is out of rhythm | Crew health | Lights on the pods |
| **Garden** | Garden | Water, tend and harvest a bed | Food grown | Plants grow or wilt |
| **Engineering** | Engine bay | Keep the reactor in its safe zone | Power | Brightness of the core |
| **Library** | Library | Put a damaged log page back in order | Knowledge | New entries in the ship's log |
| **Observation deck** | Observation deck | Find and mark an object in the sky | Sky map | New objects beyond the dome |
| **Kitchen and pantry** | Galley | Plan the day's meals from what is in stock | Rations | Shelves fill or empty |
| **Survival academy** | Cargo hold B | Pack for a landing problem and choose a plan | Landing readiness | Crates packed for Kepler-452b |

### Roles depend on each other

```mermaid
flowchart LR
  EN[Engineering<br/>power] --> GA[Garden<br/>food grown]
  EN --> FL[Flight crew<br/>course]
  GA --> KI[Kitchen<br/>rations]
  KI --> ME[Med bay<br/>crew health]
  OB[Observation<br/>sky map] --> FL
  LI[Library<br/>knowledge] --> AC[Academy<br/>landing readiness]
  FL --> K((Kepler-452b))
  ME --> K
  AC --> K
```

If engineering has a bad week, the garden gets less light and the kitchen feels it next. No role can carry the ship alone.

### One shift, from start to finish

```mermaid
sequenceDiagram
  actor C as Crew member
  participant R as Room
  participant A as API
  participant D as SQLite
  C->>R: Opens their work station
  R->>A: POST /shifts
  A->>D: One shift per person per day
  A-->>R: Task and random seed
  C->>R: Plays the task
  R->>A: POST /shifts/:id/finish with the moves
  A->>A: Replays the moves from the seed and scores them
  A->>D: Save score, progress and ship system together
  A-->>R: Result and rank
  A-->>R: New ship state to everyone on the live stream
```

### Planned data and routes

| Table | Holds |
|---|---|
| `shifts` | user, role, day, seed, score, start and finish. Unique on user and day |
| `ship_systems` | one row per system: level from 0 to 100, last change |
| `missions` | weekly goal: role, target, progress, end, result |
| `crew_progress` | shifts done and rank per passenger |

| Route | Does |
|---|---|
| `GET /shifts/today` | today's task for the signed-in passenger's role |
| `POST /shifts` | starts a shift and returns its seed |
| `POST /shifts/:id/finish` | checks and scores it. Sending it twice counts once |
| `GET /ship/systems` | all eight levels, cached like the ship status |
| `GET /missions/current` | this week's goal and progress |

### Rules of the design

- **The server decides the score.** The browser sends moves, not points, so points can't be made up.
- **Small crews count as much as big ones.** Targets follow the number of active people in a role. With 60 pilots and 2 librarians, a fixed target would be unfair.
- **A mission can fail.** The result changes the ship, and the next episode can tell it.
- **No punishment for a day off.** Part of the audience is under 18, so there are no lost streaks and no reminders that push.
- **Roles give no advantage in booking**, and nothing about a role can be bought.
- **Same building blocks as today:** a new API module, one append-only migration, the existing sign-in and the existing live stream.

### The journey

| People on board | What happens |
|---|---|
| **1,000** | Engines on |
| **5,000** | Observation deck, kitchen and survival academy open |
| **10,000** | Lift-off |
| **100,000** | Kepler-452b |

The first two already happened in the story, on day 2. The milestones are in `packages/shared/src/canon.ts`.

## CI/CD pipeline

```mermaid
flowchart LR
  subgraph CI[CI: every push to main and every pull request]
    direction LR
    I[Clean install] --> S[Secret scan] --> TY[Type check] --> LN[Lint] --> TE[85 API tests] --> B[Build] --> AU[Dependency audit] --> DK[Docker build]
  end
  subgraph CD[Deploy: started by hand]
    direction LR
    CK[All checks again] --> IM[API image to GHCR] --> RE[Release over SSH] --> HE{Healthy?}
    HE -->|yes| WE[Website to<br/>Cloudflare Pages]
    HE -->|no| RB[Back to the<br/>last version]
    WE --> IX[Tell search engines]
  end
  CI --> CD
```

- **CI** ([`ci.yml`](.github/workflows/ci.yml)) stops at the first problem. A newer push cancels the older run.
- **Deploy** ([`deploy.yml`](.github/workflows/deploy.yml)) is manual on purpose. Choose the branch and what to release: `both`, `web` or `api`.
- **Traceable:** each API image is tagged with its commit.
- **Safe order:** the API goes first. The website follows only if the API is healthy.
- **Automatic rollback:** the server waits up to 90 seconds for the health check, then returns to the last image if it fails ([`release.sh`](infra/server/release.sh)).
- **No half-finished releases:** the website build stops if a required setting is missing, and the API won't start without its secrets.
- **Registry access** uses a token that only works during the run. SSH only trusts the server's saved fingerprint.
- **Updates:** Dependabot checks npm packages, GitHub Actions and the Docker base image every week.

## Deployment

| Part | Where | Details |
|---|---|---|
| **Website** | Cloudflare Pages | Every public page is built as finished HTML. 3D files have versioned addresses and are cached for a year |
| **API** | AWS Lightsail, 1 GB, Ubuntu 24.04, N. Virginia | One Docker container, close to a mostly US audience |
| **Connection** | Cloudflare Tunnel | The server dials out, so the API needs no open port |
| **Database** | SQLite on a Docker volume | Migrations run on start |
| **Backup** | Litestream to Cloudflare R2 | Changes copied every 10 seconds and kept for a week, once R2 keys are set |

**Server hardening** ([`harden.sh`](infra/server/harden.sh)): keys-only SSH, firewall, fail2ban, automatic security updates and swap space.

**Container hardening** ([`docker-compose.prod.yml`](infra/docker-compose.prod.yml)): read-only file system, no Linux capabilities, no privilege gain, a non-root user, a 512 MB memory limit, health checks and rotating logs.

Step by step: [AWS and Cloudflare](docs/DEPLOY-AWS.md) (used live), [any server](docs/DEPLOY.md), [Vercel and Render](docs/DEPLOY-VERCEL-RENDER.md). Settings and secrets: [ENVIRONMENT.md](docs/ENVIRONMENT.md).

## How sign-in works

1. **Sign up** with username, email, password, date of birth. The date of birth is only used to apply age rules and is not stored. Under-13s are blocked.
2. A **6-digit code** is emailed. It is bound to this browser's device cookie, expires in 10 minutes and allows 5 attempts.
3. Verifying marks this browser **trusted** and starts a session:
   - access JWT (Ed25519, 15 minutes)
   - refresh token (opaque, rotated on every use, 30-day sliding, 90-day maximum)
4. **Next sign-in on a trusted browser:** no code needed. **On a new browser:** a new-device code is emailed, naming the browser and OS.
5. A **stolen refresh token** that gets replayed revokes that session and emails the owner.

Security in depth:
- Passwords: argon2id at OWASP parameters, plus an optional breached-password check (k-anonymity).
- Emails: encrypted at rest with AES-256-GCM and looked up by keyed HMAC.
- Enumeration: a generic error for a wrong username or password, and an equal-time password check for unknown users. Sign-up with an existing email behaves like a normal sign-up (a decoy challenge) and emails the real owner instead.
- Request protection: CSRF via SameSite cookies, an exact Origin allow-list and a double-submit token.
- Rate limits: per IP (global plus strict auth limits), per account (8 failures in 15 minutes), and SSE connection caps.

## Run it locally

Needs **Node 20.12+** (22 recommended). From this folder:

```bash
npm install
npm run dev
```

- Website: http://localhost:5173 (the API runs on :8787 behind Vite's proxy)
- **Email codes print in the terminal** (look for `DEV MAIL`). No email account is needed locally.
- Data lives in `apps/api/.data/` (SQLite and generated dev secrets). Delete that folder to start fresh.

```bash
npm test          # API tests
npm run check     # type check, lint and tests
npm run build     # production build of the API and the website
npm run admin -w @ark/api -- stats                # passengers, sign-ups, emails sent today
npm run admin -w @ark/api -- promote <username>   # make someone admin
```

The 3D files are already built, in `apps/web/public/ship/`. To change them, see [blender/README.md](blender/README.md).

## Project structure

```
apps/
  api/            Fastify + SQLite API
    src/config/     settings (refuses to start in production without secrets)
    src/db/         migrations (append-only), settings
    src/lib/        encryption, email vault, passwords, JWT, mail routing, Turnstile
    src/plugins/    security (headers, CORS, rate limits, CSRF, errors), cookies, sign-in guards
    src/modules/    auth, me, pods, ship (status, pod map, live stream), admin
    src/jobs/       hourly cleanup
    test/           integration tests: real requests through the whole API
  web/            React + three.js website
    src/pages/      home, ship, rooms, booking, passes, jobs, story, science, account
    src/pass/       the boarding pass: one drawing for the screen and the shared picture
    src/three/      shaders, launch site, X-ray pods, walkable rooms, camera
    src/compartments/  one file per room: walkable area, doors, things to tap
    src/content/    all written pages
    build/          finished HTML, sitemap, headers
blender/          scripts that build, light, bake and render every 3D file and poster
packages/shared/  validation rules, story facts, pod mapping and types used by both apps
infra/            production stack, server setup, release, restore
.github/          CI, deploy and Dependabot
docs/             deployment guides and settings
```

## Written pages

The text lives in `apps/web/src/content/`, apart from the code. `[words](/address)` makes a link.

- **New episode:** add it to `episodes.ts` and its text to `story.ts`. The page, menu entry, sitemap and home page follow.
- **Rooms and jobs:** `rooms.ts` and `jobs.ts`. **Pod 069, Kepler-452b, how it was built:** `pages.ts`.
- `npm run build` writes each public page as finished HTML (`apps/web/src/prerender.tsx`, `apps/web/build/site.ts`). `npm run dev` skips that step.

## Decisions you should know about

- **SQLite, not a hosted database.** One file on a real server is fast, cheap and easy to back up at this size.
- **Real numbers only.** The counter shows booked pods, not followers.
- **Minors:** under-13s can't sign up, and under-18s can never show their name. Both are enforced on the server.
- **Job slots from the videos (such as 24/40) aren't enforced.** That would lock most people out of the popular jobs.
- **Ads:** none on the 3D views, booking, log-in or boarding passes. Their places have a fixed size, so nothing moves, and they stay hidden until ad units are set.
- **3D download:** about 1.4 MB for the launch pad, or 0.7 MB in Lite, plus 0.3 to 2 MB for each room when it is opened.

## Roadmap

- [x] 3D ship, X-ray hull and nine walkable rooms
- [x] Pod booking, email codes and trusted devices
- [x] Boarding passes to share
- [x] Eight roles, story and science pages
- [x] CI/CD with automatic rollback, live on AWS and Cloudflare
- [ ] Daily tasks for each role
- [ ] Ship systems that react to the crew
- [ ] Weekly crew missions and votes that shape the next episode
- [ ] Pod 069 clues
- [ ] Lift-off at 10,000 and the journey to Kepler-452b

What changed and when: [CHANGELOG.md](CHANGELOG.md).

---

ARK-100K is fiction. The names on board belong to real people who chose to show them.
