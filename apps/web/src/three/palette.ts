import { Color } from 'three';

/** Locked Kyro palette as three.js colours. */
export const P = {
  podEmpty: new Color('#1c2a48'),
  podAboard: new Color('#f0b43c'),
  podNamed: new Color('#ffd140'),
  podMine: new Color('#66e6ff'),
  pod069: new Color('#ff4d52'),
  podHover: new Color('#ffffff'),
  cyan: new Color('#66e6ff'),
  gold: new Color('#ffd140'),
  red: new Color('#ff4d52'),
  green: new Color('#59ff8c'),
  warm: new Color('#ffcf8a'),
  flood: new Color('#fff0d6'),
} as const;

/** Colours above 1.0 read as "glowing" after tone mapping. */
export const hdr = (c: Color, k: number) => c.clone().multiplyScalar(k);
