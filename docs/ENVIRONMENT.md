# Environment variables: what goes where

Local development needs **none** of these. Secrets are generated into `apps/api/.data/` on first run.

## Never commit

| File (on your machine or server) | Holds | Template to copy |
|---|---|---|
| `apps/api/.env` | API secrets, only if you test production settings locally | `apps/api/.env.example` |
| `apps/web/.env` | Public web settings for local builds | `apps/web/.env.example` |
| `infra/.env` (server, `chmod 600`) | Tunnel token, backup keys, image name | written by `infra/server/configure.sh` |
| `infra/api.env` (server, `chmod 600`) | API production secrets | written by `infra/server/configure.sh` |
| `apps/api/.data/` | Local database and dev secrets | none |

`.gitignore` covers all of them. Run `npm run secrets:check` before pushing (CI runs it too).

## API (server only: `infra/api.env`)

| Variable | Secret | Needed in production |
|---|---|---|
| `JWT_PRIVATE_JWK`, `OTP_PEPPER`, `EMAIL_ENC_KEY`, `EMAIL_HMAC_KEY` | yes | yes. Generate: `npm run admin -w @ark/api -- secrets` |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `MAIL_FROM` | no | yes |
| `SMTP_PASS` | yes | yes |
| `EMAIL_DOMAIN_CHECK=true` | no | recommended: rejects addresses that cannot receive mail |
| `LOGIN_CODE` | no | `new_device` (default) or `always` to email a code on every login |
| `MAIL_DAILY_LIMIT` | no | what the mail account may send per day (Brevo free: 300). Sign-ups stop at 85 % |
| `SMTP2_…`, `MAIL2_FROM`, `MAIL2_DAILY_LIMIT` | `SMTP2_PASS` | optional second mail account, used when the first runs out or fails |
| `TURNSTILE_SECRET` | yes | yes (or `off`) |
| `NODE_ENV=production`, `COOKIE_SECURE=true`, `WEB_ORIGINS`, `JWT_ISSUER`, `TRUST_CF` | no | yes |
| `PROXY_SECRET`: only when Vercel forwards to the API; the same value in both | **yes** | yes |

### Sending real email (free)

Until this is set, codes appear on screen and in the terminal: local test mode only, never in production.

1. Make a free Brevo account, then SMTP & API → generate an SMTP key.
2. Copy `apps/api/.env.example` to `apps/api/.env`. Set `NODE_ENV=development`, `HOST=127.0.0.1`, `DATABASE_PATH=.data/ark.db`, `COOKIE_SECURE=false`, `TRUST_CF=false`, `WEB_ORIGINS=http://localhost:5173`, the `SMTP_*` values and a `MAIL_FROM` address you verified in Brevo.
3. Test it: `npm run admin -w @ark/api -- test-mail you@gmail.com`

For production, verify your domain in Brevo (SPF, DKIM, DMARC records in Cloudflare DNS), or codes will land in spam.

Keep `EMAIL_ENC_KEY` and `EMAIL_HMAC_KEY` backed up somewhere safe: without them stored emails cannot be read or matched.
The API refuses to start in production if a required value is missing or still says localhost or example, so a bad deploy fails loudly and the old version stays up.

## Web (GitHub → Settings → Environments → production → Variables)

Everything starting with `VITE_` is **built into the public site**. Never put a secret in one.

Needed for a deploy: `VITE_SITE_URL`, `VITE_API_URL`, `VITE_CONTACT_EMAIL`, `VITE_TURNSTILE_SITE_KEY`

Optional: `VITE_OPERATOR_NAME`, `VITE_GOOGLE_SEARCH_CODE` (Google Search Console's code, from its "HTML tag" method), `VITE_ADSENSE_CLIENT`, `VITE_ADSENSE_SLOT_HOME_TOP`, `VITE_ADSENSE_SLOT_HOME_BOTTOM`, `VITE_ADSENSE_SLOT_READ`

`VITE_ADSENSE_CLIENT` (your `ca-pub-…` id) is already filled in, in `.github/workflows/deploy.yml`. It writes `ads.txt` and puts Google's ownership tag on every page. Leave the three slots empty until Google approves the site: ads start when a slot is set.

## Backups and tunnel (server only: `infra/.env`)

`CLOUDFLARE_TUNNEL_TOKEN`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY` are secrets. `R2_ENDPOINT`, `R2_BUCKET`, `API_IMAGE` are not.
