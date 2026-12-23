# Website on Vercel, API on Render

The browser only ever talks to the Vercel address. Vercel forwards everything under `/api` to Render, so log-in cookies work without owning a domain.

    browser -> Vercel (pages, 3D models) -> /api -> Render (log-ins, pods, database, email)

`vercel.json` and `render.yaml` hold the settings. Secrets go into the two dashboards, never into a file on GitHub.

## Before you start

- **Render must be the paid plan** in `render.yaml` plus the 1 GB disk (about $7.25 a month). The free plan deletes the database whenever the server sleeps or restarts, and blocks the ports that send email.
- **Vercel's free plan is for personal, non-commercial sites.** Ads or sponsors need Vercel Pro, or the Cloudflare setup in `DEPLOY.md`.
- **Private repository on Vercel's free plan:** only commits made by the owner of the Vercel account go live. Make the repository public, or let that person push.
- A Brevo account with a sender address you verified (sends the codes), and a Cloudflare Turnstile widget for your Vercel address (stops bots).

## 1. Make the secrets

On your own computer, in the project folder:

    npm run admin -w @ark/api -- secrets

It prints five lines. Save them in a password manager. If `EMAIL_ENC_KEY` or `EMAIL_HMAC_KEY` is lost, stored emails can't be read again.

## 2. Render

1. New > Blueprint, and pick the repository. The repository's owner has to give Render access to it.
2. Fill in what it asks for:

| Name | Value |
|---|---|
| `WEB_ORIGINS` | the website, like `https://project-kyro.vercel.app` (no slash at the end) |
| `PROXY_SECRET`, `JWT_PRIVATE_JWK`, `OTP_PEPPER`, `EMAIL_ENC_KEY`, `EMAIL_HMAC_KEY` | the part after `=` from step 1 |
| `SMTP_USER`, `SMTP_PASS` | Brevo > SMTP & API |
| `MAIL_FROM` | `ARK-100K <your verified sender>` |
| `TURNSTILE_SECRET` | Turnstile's secret key, or `off` |

3. When it's live, open `https://<your-service>.onrender.com/healthz`. It should say `"ok":true`. Every other address there answers "Open the website instead"; that is on purpose.

## 3. Vercel

1. Add New > Project, and pick the same repository. Leave the root directory and build settings as they are.
2. Add these for **Production**, then deploy:

| Name | Value |
|---|---|
| `API_ORIGIN` | the Render address, like `https://ark100k-api.onrender.com` (no slash at the end) |
| `PROXY_SECRET` | the same value as on Render |
| `VITE_CONTACT_EMAIL` | the address shown on the privacy page |
| `VITE_TURNSTILE_SITE_KEY` | Turnstile's site key, or `off` |

3. If Vercel gave you a different address than you typed in step 2, change `WEB_ORIGINS` on Render. Otherwise sign-up is refused.

With your own domain later: add it in Vercel, set `VITE_SITE_URL` there, and put the new address in `WEB_ORIGINS`.

## 4. Check it

- Sign up with a real email address and enter the code.
- Open the site on a second device: it should ask for a new code.
- In Render, press Manual Deploy, then log in again. The account must still be there.

## Good to know

- A push to `main` updates both. Render waits for the tests on GitHub to pass, and is away for a few seconds while it restarts.
- Preview links from other branches can't log in; only addresses in `WEB_ORIGINS` can.
- Render keeps a daily copy of the disk for 7 days. For copies elsewhere, see the backup part of `DEPLOY.md`.
- Vercel ends live connections after two minutes. The passenger counter reconnects by itself.
- To make yourself admin: Render > Shell, then `npm run admin -w @ark/api -- promote <username>`.
