import { decrypt, encrypt, hmac } from './crypto.js';

/** Mail services where everything after a + lands in the same inbox. */
const PLUS_ALIASES = /^(gmail\.com|(outlook|hotmail|live)\.[a-z.]+|msn\.com|(icloud|me|mac)\.com|proton\.me|protonmail\.com|pm\.me|fastmail\.com)$/;

/**
 * One inbox, one passenger: ravi.k+2@gmail.com and ravik@gmail.com are the same person.
 * Other domains are left alone, because there the dot or the + can be somebody else.
 */
export function inboxOf(email: string): string {
  const clean = email.trim().toLowerCase();
  const at = clean.lastIndexOf('@');
  let local = clean.slice(0, at);
  let domain = clean.slice(at + 1);
  if (domain === 'googlemail.com') domain = 'gmail.com';
  if (PLUS_ALIASES.test(domain)) local = local.replace(/(?!^)\+.*$/, '');
  if (domain === 'gmail.com') local = local.replaceAll('.', '');
  return `${local}@${domain}`;
}

/**
 * Emails are encrypted at rest (AES-256-GCM) and looked up by a keyed HMAC
 * "blind index", so a leaked database alone exposes no addresses.
 */
export class EmailVault {
  constructor(
    private readonly encKey: Buffer,
    private readonly indexKey: Buffer,
  ) {}

  index(email: string): Buffer {
    return hmac(this.indexKey, inboxOf(email));
  }

  /** How addresses were looked up before aliases counted as one inbox. */
  indexExact(email: string): Buffer {
    return hmac(this.indexKey, email.trim().toLowerCase());
  }

  seal(email: string, userId: string): Buffer {
    return encrypt(this.encKey, email.trim().toLowerCase(), `user:${userId}`);
  }

  open(blob: Buffer, userId: string): string {
    return decrypt(this.encKey, blob, `user:${userId}`);
  }
}

/** "a***@g***.com" — enough for a user to recognise, useless for harvesting. */
export function maskEmail(email: string): string {
  const [local = '', domain = ''] = email.split('@');
  const dot = domain.lastIndexOf('.');
  const host = dot > 0 ? domain.slice(0, dot) : domain;
  const tld = dot > 0 ? domain.slice(dot) : '';
  return `${local.slice(0, 1)}***@${host.slice(0, 1)}***${tld}`;
}
