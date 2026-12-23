// Fails if a secret file or a filled-in secret is about to be committed.  npm run secrets:check
import { execFileSync } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';

let files;
try {
  files = execFileSync('git', ['ls-files', '-z', '--cached', '--others', '--exclude-standard'], { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] })
    .split('\0')
    .filter(Boolean);
} catch {
  console.info('secrets:check skipped (not a git repository yet)');
  process.exit(0);
}

const BAD_NAME = /(^|\/)(\.env(\..+)?|[^/]*\.env|dev-secrets\.json|[^/]*\.(pem|key|db))$/;
const EXAMPLE = /\.example$/;
const FILLED =
  /^[ \t]*(JWT_PRIVATE_JWK|OTP_PEPPER|EMAIL_ENC_KEY|EMAIL_HMAC_KEY|SMTP_PASS|SMTP2_PASS|TURNSTILE_SECRET|CLOUDFLARE_TUNNEL_TOKEN|R2_ACCESS_KEY_ID|R2_SECRET_ACCESS_KEY)[ \t]*=[ \t]*[^\s#$<]+/m;

const problems = [];
for (const file of files) {
  if (BAD_NAME.test(file) && !EXAMPLE.test(file)) problems.push(`${file}: this file holds secrets`);
  else if (/\.(env|ya?ml|json|md|example|txt)$/.test(file) && !file.endsWith('package-lock.json')) {
    try {
      if (statSync(file).size < 200_000 && FILLED.test(readFileSync(file, 'utf8'))) problems.push(`${file}: a secret has a real value`);
    } catch {
      /* deleted but still listed */
    }
  }
}

if (problems.length) {
  console.error(`Do not commit these:\n  ${problems.join('\n  ')}`);
  process.exit(1);
}
console.info(`secrets:check passed (${files.length} files)`);
