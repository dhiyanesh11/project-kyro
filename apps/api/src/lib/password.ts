import { type Algorithm, hash, verify } from '@node-rs/argon2';
import { createHash } from 'node:crypto';

/** OWASP Password Storage Cheat Sheet minimum for argon2id (19 MiB, t=2, p=1). */
// Algorithm is a const enum (not importable under verbatimModuleSyntax); 2 === Algorithm.Argon2id.
const OPTIONS = { algorithm: 2 as Algorithm, memoryCost: 19_456, timeCost: 2, parallelism: 1 };

export const hashPassword = (password: string): Promise<string> => hash(password, OPTIONS);

let dummyHash: Promise<string> | undefined;

/**
 * Always spends one argon2 verify, even for unknown users, so response time
 * doesn't reveal whether an account exists.
 */
export async function verifyPassword(stored: string | undefined, password: string): Promise<boolean> {
  dummyHash ??= hashPassword('ark-100k-timing-equaliser');
  const target = stored ?? (await dummyHash);
  const ok = await verify(target, password).catch(() => false);
  return stored !== undefined && ok;
}

/**
 * Have I Been Pwned range API (k-anonymity: only 5 hex chars of the SHA-1 leave
 * the server). Fails open: an outage must not block signups.
 */
export async function isBreachedPassword(password: string, timeoutMs = 2500): Promise<boolean> {
  const digest = createHash('sha1').update(password).digest('hex').toUpperCase();
  const prefix = digest.slice(0, 5);
  const suffix = digest.slice(5);
  try {
    const res = await fetch(`https://api.pwnedpasswords.com/range/${prefix}`, {
      headers: { 'Add-Padding': 'true', 'User-Agent': 'ark100k-auth' },
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) return false;
    const body = await res.text();
    return body.split('\n').some((line) => {
      const [s, count] = line.trim().split(':');
      return s === suffix && Number(count) > 0;
    });
  } catch {
    return false;
  }
}
