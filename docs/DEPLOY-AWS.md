# Go live on AWS Lightsail and Cloudflare

One small AWS server runs the API and the database. Cloudflare serves the website and handles HTTPS, backups and bots. Nothing else in AWS is needed: no RDS, S3, load balancer or Route 53.

| Piece | Where | Cost |
|---|---|---|
| API and database | Lightsail, 1 GB memory | $7 a month, paid by your credits first |
| Website, HTTPS, tunnel, bot check | Cloudflare | free |
| Backups | Cloudflare R2 | free at this size, asks for a card |
| Login codes | Brevo | free up to 300 a day |
| Domain | any registrar | yearly |

**AWS Free plan:** when the credits or the six months run out, AWS closes the account and the site with it. Click **Upgrade plan** before you share the link; the credits stay.

**No domain yet?** Do [the version without a domain](#without-a-domain) at the end instead of steps 1 and 3 to 7.

Below, the website is `ark.<domain>` and the API is `api.<domain>`.

## 1. Accounts
1. **Domain:** add it to Cloudflare (Free) and set the two nameservers it gives you at your registrar. This can take a day.
2. **Cloudflare > SSL/TLS:** Full (strict), Always Use HTTPS on. Leave **Bot Fight Mode off**: it can block the site's own calls.
3. **Brevo:** add `mail.<domain>` as a sending domain, copy its DNS records into Cloudflare, make an SMTP key and ask for SMTP access. They approve by hand.

## 2. The server
1. Lightsail > Create instance: **Virginia**, Linux, OS Only, **Ubuntu 24.04**, the **$7 plan with 1 GB**.
2. Networking: attach a **static IP**. Delete the firewall rule for port 80. Keep SSH (22).
3. Account > SSH keys: download the key for Virginia. Keep it out of the project folder.

## 3. Cloudflare
Keep these in your password manager. You paste them in steps 4 and 5.
1. **Networking > Tunnels > Create tunnel.** Copy the install command, but don't run it: it contains the token. Then Routes > Add route > Published application: `api.<domain>` with the service URL `http://api:8787`.
2. **R2:** make a bucket called `ark100k-backups`, then an API token with **Object Read & Write** on that bucket only. Note the access key id, the secret and the endpoint.
3. **Turnstile:** add a widget for `ark.<domain>`. Note the site key and the secret key.
4. **My Profile > API Tokens:** make one with **Cloudflare Pages: Edit**. Also note your **Account ID**.
5. Make the website's project from your PC:
   ```powershell
   npx wrangler login
   npx wrangler pages project create ark100k --production-branch main
   ```

## 4. Set up the server
In PowerShell, in the project folder. Use your own key file and static IP:
```powershell
$KEY = "$HOME\Downloads\LightsailDefaultKey-us-east-1.pem"
$IP = "1.2.3.4"
ssh -i $KEY ubuntu@$IP "mkdir -p ark100k"
scp -i $KEY -r infra "ubuntu@${IP}:ark100k/"
ssh -i $KEY ubuntu@$IP "sudo bash ark100k/infra/server/harden.sh any"
ssh -t -i $KEY ubuntu@$IP "bash ark100k/infra/server/configure.sh"
ssh -i $KEY ubuntu@$IP "bash ark100k/infra/server/github-secrets.sh $IP"
```
- `harden.sh` installs updates, the firewall and Docker. It takes a few minutes.
- `configure.sh` asks for the values from step 3 and Brevo, and makes the site's own secrets. **Save the two `EMAIL_…` lines it prints.** Run it again to change a value, then deploy.
- `github-secrets.sh` prints four secrets for the next step.

If ssh says the key is "too open": `icacls $KEY /inheritance:r /grant:r "${env:USERNAME}:R"`

## 5. GitHub
The repository's owner does this: **Settings > Secrets and variables > Actions**.

| Secrets | |
|---|---|
| `SSH_HOST`, `SSH_USER`, `SSH_KEY`, `SSH_KNOWN_HOSTS` | from `github-secrets.sh` |
| `CLOUDFLARE_API_TOKEN`, `CLOUDFLARE_ACCOUNT_ID` | from step 3 |

| Variables | |
|---|---|
| `VITE_SITE_URL` | `https://ark.<domain>` |
| `VITE_API_URL` | `https://api.<domain>` |
| `VITE_CONTACT_EMAIL` | shown on the privacy page |
| `VITE_TURNSTILE_SITE_KEY` | Turnstile's site key |
| `CF_PAGES_PROJECT` | `ark100k` |

## 6. Deploy
**Actions > Deploy > Run workflow**, pick the branch `deployment`, target **both**. Every later update is this one step.

It runs the tests, starts the new API and publishes the website. If the new API doesn't answer within 90 seconds, the old one comes back.

After the first time: Cloudflare > Workers & Pages > `ark100k` > Custom domains > add `ark.<domain>`.

## 7. Check it
```powershell
ssh -i $KEY ubuntu@$IP "docker exec ark100k-api-1 node dist/admin.js test-mail you@gmail.com"
ssh -i $KEY ubuntu@$IP "bash ark100k/infra/server/restore.sh --test"
```
The email should be in the inbox, not in spam. The second command proves the backup works; give it a few minutes after the first deploy.

Then sign up on a phone, and do sections 8 to 10 of [DEPLOY.md](DEPLOY.md): Cloudflare's rules, the checklist and the daily commands.

## Without a domain
The website runs on Vercel's free address and forwards `/api` to this server over HTTPS. Vercel's free plan is non-commercial, so no ads. Codes sent from a Gmail address often land in spam, so treat this as a test version.

1. **Lightsail > Networking:** add a rule for **HTTPS (443)**. Keep SSH (22). Port 80 stays closed.
2. **Brevo:** make an account, verify your own address as a sender, make an SMTP key and ask for SMTP access.
3. **Server:** `harden.sh` as in step 4, then `bash ark100k/infra/server/configure.sh`. Answer **n** to the domain question. It prints `API_ORIGIN` and `PROXY_SECRET` for Vercel.
4. **GitHub:** run `github-secrets.sh` and add its four `SSH_` secrets. Then Actions > Deploy > branch `deployment`, target **api**.
5. **Check:** `https://<IP with dashes>.sslip.io/healthz` says `"ok":true`.
6. **Vercel:** import the repository. Add `API_ORIGIN`, `PROXY_SECRET`, `VITE_CONTACT_EMAIL` and `VITE_TURNSTILE_SITE_KEY` (or `off`) for Production, and deploy. If the address isn't the one you gave `configure.sh`, run that again and deploy the API once more.

**When you buy a domain:** do steps 1 and 3 to 7, answering **y** this time. The accounts and secret keys stay. Then remove the rule for port 443.
