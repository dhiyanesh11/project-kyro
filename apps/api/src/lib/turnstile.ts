import { AppError } from './errors.js';

/** Cloudflare Turnstile server-side check. Disabled when no secret is configured. */
export async function assertHuman(secret: string | undefined, token: string | undefined, ip: string): Promise<void> {
  if (!secret) return;
  if (!token) throw new AppError(400, 'bot_check', 'Please complete the human check.');
  try {
    const res = await fetch('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(5000),
    });
    const data = (await res.json()) as { success?: boolean };
    if (data.success) return;
  } catch {
    // fall through: verification service unreachable counts as failure
  }
  throw new AppError(400, 'bot_check', 'Human check failed. Please try again.');
}
