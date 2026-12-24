import { CONTACT_EMAIL, INSTAGRAM } from '../lib/site';
import { useMounted } from '../lib/useMounted';

/**
 * Our address. The finished HTML leaves it out: Cloudflare scrambles any address it finds there to keep
 * spam bots away, and the page would then no longer match what React expects.
 */
export function ContactLink() {
  const mounted = useMounted();
  if (!CONTACT_EMAIL) {
    return (
      <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
        @storiesbykyro on Instagram
      </a>
    );
  }
  return mounted ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <span>our email address</span>;
}
