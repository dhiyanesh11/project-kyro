import { Resolver } from 'node:dns/promises';

const resolver = new Resolver({ timeout: 1500, tries: 1 });
const MISSING = new Set(['ENOTFOUND', 'ENODATA']);

/**
 * Can this address receive mail at all? Catches typos like gmial.con before an
 * account is made. DNS trouble on our side never blocks anyone.
 */
export async function acceptsMail(email: string, dns: Pick<Resolver, 'resolveMx' | 'resolve4'> = resolver): Promise<boolean> {
  const domain = email.slice(email.lastIndexOf('@') + 1);
  try {
    const mx = await dns.resolveMx(domain);
    return mx.some((r) => r.exchange !== '' && r.exchange !== '.');
  } catch (err) {
    if (!MISSING.has((err as { code?: string }).code ?? '')) return true;
  }
  try {
    return (await dns.resolve4(domain)).length > 0; // no MX record: mail falls back to the A record
  } catch (err) {
    return !MISSING.has((err as { code?: string }).code ?? '');
  }
}
