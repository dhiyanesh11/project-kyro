# Go live: domain to launch, ₹0 hosting

This is the version with Oracle's free server. For AWS, follow [DEPLOY-AWS.md](DEPLOY-AWS.md).

You pay for the domain only. Free plans change, so check each one when you sign up (last checked 22 December 2026).

| Piece | Service | Free limit that matters |
|---|---|---|
| Domain | GoDaddy or any registrar | look at the renewal price, not the first year |
| DNS, SSL, protection | Cloudflare Free | 1 rate-limit rule, counted over 10 seconds |
| Website | Cloudflare Pages | 500 builds a month |
| API server | Oracle Always Free (Arm: 2 cores, 12 GB since August 2026) | often "out of capacity"; idle servers can be taken back |
| API address | Cloudflare Tunnel | none |
| Backups | Cloudflare R2 | asks for a card, stays free at this size |
| Email codes | Brevo | 300 a day, with a "Sent with Brevo" line |
| Human check | Cloudflare Turnstile | none |

**Emails are your real ceiling.** One sign-up is one email. With 300 a day, new sign-ups stop at 255, so existing passengers can still log in. Everyone else is told when to come back. Add a second mail account (`SMTP2_…`) before you post a big video.

## 1. Domain and Cloudflare
1. Buy the domain. Add it to Cloudflare (Free) and copy the two nameservers it gives you.
2. GoDaddy → Domain → DNS → Nameservers → "I'll use my own" → paste both. This can take a day.
3. In Cloudflare: SSL/TLS **Full (strict)**, **Always Use HTTPS** on, minimum TLS **1.2**.
4. Leave **Bot Fight Mode off**. It can block the site's own calls to the API, and the Free plan cannot make an exception. Turnstile does this job here.

Addresses used below: `ark.<domain>` for the site, `api.<domain>` for the API.

## 2. Server
1. Create an Oracle VM: Ubuntu 24.04, shape `VM.Standard.A1.Flex`, **2 cores and 12 GB at most**. If it says out of capacity, try another availability domain or later, or use `VM.Standard.E2.1.Micro` (1 GB): the API needs about 100 MB.
2. In the VCN Security List keep only port 22 open.
3. From the project folder on your PC, copy the server files across, then harden the server and log in again:
   ```bash
   ssh <user>@<server> mkdir -p ark100k
   scp -r infra <user>@<server>:ark100k/
   ssh <user>@<server> sudo bash ark100k/infra/server/harden.sh any
   ```
4. Oracle can take back a server that is idle for 7 days. The backups below are your safety net. Upgrading the account to Pay As You Go is commonly reported to prevent it and costs nothing inside the free limits, but then set a budget alert.

## 3. Email (Brevo)
1. Make the account and ask for SMTP access early: they approve it by hand.
2. Add your domain, then copy the DKIM and SPF records into Cloudflare DNS.
3. Add a TXT record `_dmarc` with `v=DMARC1; p=quarantine; rua=mailto:you@<domain>`.
4. Send from a subdomain, such as `no-reply@mail.<domain>`.

For `hello@<domain>`, Cloudflare **Email Routing** forwards to your Gmail for free. This is your `VITE_CONTACT_EMAIL`.

## 4. Turnstile, tunnel, R2
1. **Turnstile** → add a widget for `ark.<domain>` → note the site key and the secret.
2. **Zero Trust → Networks → Tunnels** → create one → copy the token. Add a public hostname `api.<domain>` → `http://api:8787`.
3. **R2** → bucket `ark100k-backups` → API token with read and write on that bucket only.

## 5. Settings on the server
```bash
bash ~/ark100k/infra/server/configure.sh                       # asks for the values above, makes the site's own secrets
bash ~/ark100k/infra/server/github-secrets.sh <server IP>      # prints four secrets for step 6
```
Save the two `EMAIL_…` lines it prints in a password manager. Without them, stored emails can never be read again.

The API refuses to start, and says why, if an address still says localhost or example, or if the human check is missing.

## 6. Settings on GitHub
**Settings → Secrets and variables → Actions**. The repository's owner does this.

- Secrets: `CLOUDFLARE_API_TOKEN` (Pages: Edit), `CLOUDFLARE_ACCOUNT_ID`, and `SSH_HOST`, `SSH_USER`, `SSH_KEY`, `SSH_KNOWN_HOSTS` from step 5
- Variables: `VITE_SITE_URL`, `VITE_API_URL`, `VITE_CONTACT_EMAIL`, `VITE_TURNSTILE_SITE_KEY`, `CF_PAGES_PROJECT`, and `VITE_OPERATOR_NAME` if you want your name on the privacy page. For the Arm server also `IMAGE_PLATFORMS` = `linux/arm64`

In Cloudflare, create a Pages project (Direct Upload) with that project name and add the custom domain `ark.<domain>`.

## 7. Deploy
`npm run check` on your PC, push, then **Actions → Deploy → Run workflow**.

It runs the tests, builds the API, copies the stack to the server and releases it. If the new version doesn't answer within 90 seconds, the server goes back to the old one. The website is published last. The build stops if a setting is missing.

## 8. Cloudflare rules
**Security → WAF**
- Rate limiting rule (you get one): path starts with `/api/v1/auth/`, **40 requests per 10 seconds** per IP, block for 10 seconds. Keep it this high: Indian mobile networks put many phones behind one address. The API has its own stricter limits.
- Custom rule: host is `api.<domain>` and the path starts with neither `/api/v1/` nor `/healthz` → block.

**Caching → Cache Rules** (these two carry a traffic spike)
- Path is `/api/v1/ship/status` or `/api/v1/ship/pods` → eligible for cache, use the origin's headers.

## 9. Before you post the link
- [ ] Sign up with a real Gmail address on a phone. The code arrives in the inbox, not in spam.
- [ ] Log in on a second browser: it asks for a code. The first one doesn't.
- [ ] Open the link from an Instagram DM on an Android phone and an iPhone. Walk through two rooms.
- [ ] Paste the link into WhatsApp: the picture and title show.
- [ ] On the server: `bash server/restore.sh --test` says the backup can be restored.
- [ ] Read the privacy page and the terms as if you were a parent. They describe what the code does, but they are not legal advice.
- [ ] A free uptime monitor watches `https://api.<domain>/healthz`.
- [ ] Make yourself admin: `docker compose -f docker-compose.prod.yml exec api node dist/admin.js promote <you>`

## 10. Running it
In `~/ark100k/infra`, with `dc="docker compose -f docker-compose.prod.yml"`:

| To | Run |
|---|---|
| See passengers, sign-ups and emails left | `$dc exec api node dist/admin.js stats` |
| Fix a bad username | `$dc exec api node dist/admin.js rename <old> <new>` |
| Delete an account | `$dc exec api node dist/admin.js remove <name>` |
| See crashes in visitors' browsers | `$dc logs api \| grep "client report"` |
| Go back in time | `bash server/restore.sh 2026-12-24T18:30:00Z` |

New server after a loss: steps 2 and 5, release once, then `bash server/restore.sh`.

## 11. Ads
1. Add the site in AdSense (use the account you already have for YouTube, if there is one). Set `VITE_ADSENSE_CLIENT` to your `ca-pub-…` id and deploy. The build writes `ads.txt` and the ownership tag, so AdSense can verify the site either way. No ads show yet.
2. When approved, make three display ad units, set `VITE_ADSENSE_SLOT_HOME_TOP` (first screen), `VITE_ADSENSE_SLOT_HOME_BOTTOM` (rest of the home page) and `VITE_ADSENSE_SLOT_READ` (written pages), and deploy again. Keep **Auto ads off** in AdSense: it can add full-screen ads and ads that stick to the screen.
3. With ads on, every page view passes through a small Cloudflare function, because Google only supports that kind of security policy. The free plan covers 100,000 a day.
4. Visitors from the EU, UK and Switzerland must be asked for consent first: turn on Google's own consent message in AdSense → Privacy & messaging.
5. Ads stay non-personalised, because under-18s use the site.

## 12. A date to remember
From mid-May 2027, India's DPDP rules ask for a parent's verified consent before you handle data of anyone under 18. The simple way to comply is to set `MIN_ACCOUNT_AGE = 18` in `packages/shared/src/canon.ts` and deal with existing under-18 accounts before then. Get advice for your case.

Raise `max-age` for HSTS or submit the domain for preloading only when everything on it has run on HTTPS for a while.
