/** Names that impersonate the channel/staff or are system words. */
const RESERVED = new Set([
  'admin', 'administrator', 'root', 'system', 'support', 'help', 'mod', 'moderator', 'staff',
  'kyro', 'storiesbykyro', 'stories_by_kyro', 'captain', 'ark', 'ark100k', 'pod069', 'official',
  'api', 'www', 'mail', 'security', 'null', 'undefined',
]);

/** Never fine, wherever they appear in a name. English and common Hindi/Hinglish. Extend in one place. */
const BLOCKED_PARTS = [
  'fuck', 'fuk', 'shit', 'bitch', 'cunt', 'pussy', 'porn', 'hitler', 'nigg', 'faggot', 'slut', 'whore', 'suicide', 'xvideo', 'pedo',
  'chutiya', 'chutiye', 'madarchod', 'madrchod', 'maderchod', 'behenchod', 'bhenchod', 'benchod', 'bhosdi', 'bhosad', 'gaandu', 'lauda', 'lavda', 'jhaatu', 'jhatu', 'kutiya', 'haramkhor', 'haraami',
];

/** Crude on their own, harmless inside other words (sussex, brandi, skills, drapes): matched as whole parts of a name. */
const BLOCKED_WORDS = new Set(['sex', 'sexy', 'dick', 'fag', 'rape', 'rapist', 'nazi', 'kill', 'killer', 'gandu', 'randi', 'lund', 'lodu', 'chod', 'tatti', 'harami', 'mc', 'bc', 'bkl']);

const LOOKALIKES: Record<string, string> = { '0': 'o', '1': 'i', '3': 'e', '4': 'a', '5': 's', '7': 't', '8': 'b' };

export function isBlockedName(name: string): boolean {
  const n = name.toLowerCase();
  const squashed = n.replace(/[._]/g, '');
  if (RESERVED.has(n) || RESERVED.has(squashed)) return true;
  if (squashed.startsWith('kyro') || squashed.includes('storiesbykyro')) return true;
  const plain = squashed.replace(/[0134578]/g, (d) => LOOKALIKES[d] ?? d);
  if (BLOCKED_PARTS.some((p) => squashed.includes(p) || plain.includes(p))) return true;
  const words = [...n.split(/[._\d]+/), n.replace(/[._\d]+/g, ''), plain];
  return words.some((w) => BLOCKED_WORDS.has(w));
}
