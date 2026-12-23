# ARK-100K

The website for **@storiesbykyro**'s *ARK-100K* story: a home page, a view-only **visit** of the 3D ship with nine walkable compartments, a separate **booking** page (pod, job, details, email code), a **boarding pass** to share, passenger accounts (OTP on new devices, remembered devices) and ad space on the home page. What changed in this version: `CHANGELOG.md`. Variables and secrets: `docs/ENVIRONMENT.md`.

## Run it locally

Needs **Node 20.12+** (22 recommended). From this folder:

```bash
npm install
npm run dev
```

- Website: http://localhost:5173 (the API runs on :8787 behind Vite's proxy)
- **Email codes print in the terminal** (look for `DEV MAIL`). No email account is needed locally.
- Data lives in `apps/api/.data/` (SQLite + auto-generated dev secrets). Delete that folder to start fresh.

Other commands:

```bash
npm test          # API tests: sign-up OTP, device binding, lockout, token theft, CSRF, pods
npm run check     # typecheck + lint + tests (same as CI)
npm run build     # production build of API (apps/api/dist) and site (apps/web/dist)
npm run admin -w @ark/api -- stats                # passengers, sign-ups, emails sent today
npm run admin -w @ark/api -- promote <username>   # make someone admin
```

3D assets are pre-built and committed in `apps/web/public/ship/`. To change them, see `blender/README.md`.

## What's inside

```
apps/
  api/            Fastify + SQLite API
    src/config/     env validation (refuses to start in production without secrets)
    src/db/         migrations (append-only), settings
    src/lib/        crypto, email vault, argon2id, JWT (Ed25519), mailer, Turnstile, limiter
    src/plugins/    security (helmet, CORS, rate limits, CSRF, errors), cookies, auth guards
    src/modules/    auth · me · pods · ship (status, pods map, SSE) · admin
    src/jobs/       hourly cleanup
    test/           integration tests (real HTTP through the full plugin stack)
  web/            Vite + React + react-three-fiber site
    src/pages/      Home, Ship, Room, Book, Pass (a shared boarding pass), Specs, Crew, Join/Login/Verify/Forgot, Me, Legal
    src/pass/       the boarding pass: one drawing for the screen and the shared picture, share and copy buttons
    src/three/      shaders (baked light, fog, halos, beams, X-ray glass), exterior (launch site,
                    atmosphere, X-ray pods, engines), interior (walkable rooms), camera rig
    src/components/ ui kit, job picker, cutaway, ad slot, Turnstile
blender/          procedural Blender scripts that build, light, bake and render every 3D asset and poster
packages/shared   zod schemas, story canon, pod mapping, API types (used by both apps)
infra/            production compose (API + Cloudflare Tunnel + Litestream), hardening, release, restore
.github/          CI (check + docker build) and manual deploy workflow
docs/DEPLOY.md    domain → Cloudflare → server → live, step by step
docs/DEPLOY-AWS.md  website on Cloudflare, API on AWS Lightsail
docs/DEPLOY-VERCEL-RENDER.md  website on Vercel, API on Render
```

## How booking works (one email = one seat)

1. **Board the ship** → the hull turns to X-ray glass and shows all 4,824 drawn pods. Each stands for about 21 real pods.
2. **Tap anywhere on the grid** → the camera glides to that section, and a stadium-style seat map shows its real pods: free, booked, someone-else-is-booking, sealed (069), or reserved (067, 777, 999, 100,000).
3. **Tap a free seat** → it is **held for you for 10 minutes** and nobody else can take it. One hold per browser; choosing another seat releases the first. Passengers who have a pod can't hold any. At most 60 open holds per network: room for many phones behind one mobile address, not for a script.
4. **Book it**:
   - **New passengers** pick a job, then fill in username, email, password, date of birth and the terms. They pass the bot check and enter the 6-digit email code. The pod becomes theirs only when the code is confirmed, and their boarding pass prints. The hold lasts longer than any code, so the pass always shows the pod and job they picked. If they let go of the seat first, they choose again.
   - **Signed-in passengers** without a pod pick a job and confirm. Those who already have a pod see it, with a button to their boarding pass. **A booked pod is final:** no second booking, no moving.
   - **Logged out, but someone boarded from this browser before:** the page asks them to log in first. Someone else on the same device can still go on.
5. **Passengers on board = booked pods**, and an account can only ever have one. The counter starts at 0 and moves live.

Rules enforced on the server:
- One pod per account; the email is unique and encrypted. Aliases count as the same inbox: dots and `+` on Gmail, `+` on Outlook, iCloud, Proton and Fastmail (`inboxOf` in `apps/api/src/lib/emailVault.ts`).
- Nobody can sign up while logged in.
- Seats are checked inside a database transaction, so two people can never get the same seat.
- Under-18 names are never public.
- Unconfirmed sign-ups are deleted after 7 days.
- Deleting an account frees its pod.

## The boarding pass

- **Passenger number:** given once, in the order people board (migration 4). It never changes and is never reused. Numbers up to 1,000 get a "Founding crew" stamp (`FOUNDING_CREW` in `packages/shared/src/canon.ts`).
- **Picture:** drawn in the browser on a canvas (`apps/web/src/pass/drawPass.ts`), so the server does no image work. The shared copy is 1080×1920, with the pass clear of the bars Instagram draws over a story. Phones open their share sheet, computers download it, and browsers inside Instagram and Facebook show it to press and hold.
- **Link and QR code:** `/p/<pod>` shows the pass and offers the closest free pod, next door if possible. It answers from `GET /api/v1/ship/pass/:pod`, which holds nothing the seat map doesn't already show.
- **Names:** hidden until the passenger turns on "Show my name to others". Always hidden for under-18s, on the server.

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

## Decisions you should know about

- **SQLite, not Vercel.** The database is a file on a real server, backed up continuously to Cloudflare R2 by Litestream. This avoids Vercel's read-only filesystem and its non-commercial Hobby rule.
- **Minors:** under-18 crew can never show their username publicly (enforced server-side). Under-13 sign-up is blocked.
- **Department slots from the videos (e.g. 24/40) are not shown or enforced.** Enforcing them would lock most crew out of popular departments.
- **Ads:** two labelled slots on the home page, away from the 3D view, lazy-loaded with a fixed height (no layout shift). They request non-personalised ads only. Without an AdSense id they don't appear.
- **3D quality:** LITE (half-size textures, fewer fog puffs) is picked automatically on phones and slow devices, and when the frame rate drops. The HD/LITE button overrides it and is remembered.
- **3D download:** about 1.4 MB on HD and 0.7 MB on LITE for the launch pad, plus 0.3–2 MB per compartment when entered. Lighting is baked, so there are no real-time shadows or post-processing.
- **On-board number:** this is the real count of booked pods (= verified passengers). It is no longer the Instagram follower count. The admin can still set the story `DAY` (`POST /api/v1/admin/ship`).

## Written pages

The text lives in `apps/web/src/content/`, apart from the code. `[words](/address)` makes a link.

- **New episode:** add it to `episodes.ts` and its text to `story.ts`. The page, menu entry, sitemap and home page follow.
- **Rooms and jobs:** `rooms.ts` and `jobs.ts`. **Pod 069, Kepler-452b, how it was built:** `pages.ts`.
- `npm run build` writes each public page as finished HTML (`apps/web/src/prerender.tsx`, `apps/web/build/site.ts`). `npm run dev` skips that step.

## Not included yet (doc phases 2–3)

Instagram handle verification by comment code, Pod 069 clue drops and theory board, daily check-ins and badges, polls and idea submissions, web push, an episode-alert email queue, and mini-games. The structure has a place for each: add a module under `apps/api/src/modules/` and a page under `apps/web/src/pages/`.
