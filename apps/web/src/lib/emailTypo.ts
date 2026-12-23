const COMMON = ['gmail.com', 'yahoo.com', 'yahoo.co.in', 'outlook.com', 'hotmail.com', 'icloud.com', 'rediffmail.com', 'proton.me'];

/** Real services that look like typos of the ones above. */
const REAL = new Set(['mail.com', 'ymail.com', 'email.com', 'gmx.com', 'live.com', 'aol.com', 'zoho.com', 'zohomail.in', 'yahoo.in', 'outlook.in', 'yahoo.co.uk', 'hotmail.co.uk', 'rocketmail.com']);

/** Edits to turn a into b; two swapped letters count as one slip. */
function distance(a: string, b: string): number {
  const d = Array.from({ length: a.length + 1 }, (_, i) => Array.from({ length: b.length + 1 }, (_, j) => (i === 0 ? j : j === 0 ? i : 0)));
  for (let i = 1; i <= a.length; i++) {
    for (let j = 1; j <= b.length; j++) {
      const same = a[i - 1] === b[j - 1];
      d[i]![j] = Math.min(d[i - 1]![j]! + 1, d[i]![j - 1]! + 1, d[i - 1]![j - 1]! + (same ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) d[i]![j] = Math.min(d[i]![j]!, d[i - 2]![j - 2]! + 1);
    }
  }
  return d[a.length]![b.length]!;
}

/** `me@gmial.con` → `me@gmail.com`, or null when the address looks fine. */
export function suggestEmail(email: string): string | null {
  const at = email.lastIndexOf('@');
  const domain = email.slice(at + 1).trim().toLowerCase();
  if (at < 1 || domain.length < 5 || COMMON.includes(domain) || REAL.has(domain)) return null;
  const hit = COMMON.find((c) => distance(domain, c) <= 2);
  return hit ? `${email.slice(0, at)}@${hit}` : null;
}
