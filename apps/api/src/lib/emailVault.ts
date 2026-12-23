import { decrypt, encrypt, hmac } from './crypto.js';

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
