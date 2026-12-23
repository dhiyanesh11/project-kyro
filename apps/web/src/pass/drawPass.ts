import { FOUNDING_CREW, formatPod } from '@ark/shared';
import { encode } from 'uqr';
import { cropOf, jobOf, posterUrl, tintOf } from './theme';

export interface PassData {
  pod: number;
  deck: number;
  department: string;
  /** Null when the passenger keeps their name to themselves. */
  name: string | null;
  boardingNo: number | null;
  boardedAt: number | null;
  /** Opens the public copy of this pass. */
  link: string;
}

/** Size of the pass in its own units. Everything below is placed on this grid. */
export const PASS_W = 860;
export const PASS_H = 1330;

const PAPER = '#eef1f5';
const INK = '#0b1322';
const SOFT = '#4d5b74';
const POSTER_H = 590;
const TEAR = 1064;
const M = 48;

const title = (size: number) => `800 ${size}px 'Sofia Sans Extra Condensed', 'Arial Narrow', sans-serif`;
const body = (size: number, weight: 400 | 700 = 400) => `${weight} ${size}px B612, Verdana, sans-serif`;

export const passName = (p: Pick<PassData, 'name'>) => p.name ?? 'Crew member';
export const passNumber = (n: number) => String(n).padStart(4, '0');
export const passDate = (ms: number) => new Date(ms).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });

const pictures = new Map<string, Promise<HTMLImageElement>>();
export function loadPicture(url: string): Promise<HTMLImageElement> {
  let p = pictures.get(url);
  if (!p) {
    p = new Promise<HTMLImageElement>((ok, no) => {
      const img = new Image();
      img.onload = () => ok(img);
      img.onerror = () => no(new Error(`Could not load ${url}`));
      img.src = url;
    });
    p.catch(() => pictures.delete(url));
    pictures.set(url, p);
  }
  return p;
}

/** Fonts and the poster. A pass without its poster still prints. */
export async function loadPassParts(department: string): Promise<HTMLImageElement | null> {
  const [poster] = await Promise.all([
    loadPicture(posterUrl(department)).catch(() => null),
    document.fonts.load(title(90)).catch(() => undefined),
    document.fonts.load(body(24)).catch(() => undefined),
    document.fonts.load(body(24, 700)).catch(() => undefined),
  ]);
  return poster;
}

/** Text that shrinks until it fits. */
function fit(c: CanvasRenderingContext2D, text: string, x: number, y: number, max: number, size: number) {
  let s = size;
  do c.font = title(s);
  while (c.measureText(text).width > max && (s -= 2) > 24);
  c.fillText(text, x, y);
}

function outline(c: CanvasRenderingContext2D) {
  const r = 30;
  const notch = 21;
  c.beginPath();
  c.moveTo(r, 0);
  c.arcTo(PASS_W, 0, PASS_W, r, r);
  c.lineTo(PASS_W, TEAR - notch);
  c.arc(PASS_W, TEAR, notch, -Math.PI / 2, Math.PI / 2, true);
  c.arcTo(PASS_W, PASS_H, PASS_W - r, PASS_H, r);
  c.arcTo(0, PASS_H, 0, PASS_H - r, r);
  c.lineTo(0, TEAR + notch);
  c.arc(0, TEAR, notch, Math.PI / 2, -Math.PI / 2, true);
  c.arcTo(0, 0, r, 0, r);
  c.closePath();
}

/** The fine crossing waves on banknotes and tickets. */
function guilloche(c: CanvasRenderingContext2D, tint: string, y0: number, y1: number) {
  c.save();
  c.beginPath();
  c.rect(0, y0, PASS_W, y1 - y0);
  c.clip();
  c.strokeStyle = tint;
  c.lineWidth = 1;
  c.globalAlpha = 0.17;
  const mid = (y0 + y1) / 2;
  for (let k = 0; k < 26; k++) {
    c.beginPath();
    for (let x = 0; x <= PASS_W; x += 6) {
      const envelope = 60 + 150 * Math.sin((x / PASS_W) * Math.PI);
      const y = mid + Math.sin(x / 74 + k * 0.242) * envelope + Math.cos(x / 31 - k * 0.12) * 12;
      if (x === 0) c.moveTo(x, y);
      else c.lineTo(x, y);
    }
    c.stroke();
  }
  c.restore();
}

/** The ARK side on, nose to the right. */
function smallShip(c: CanvasRenderingContext2D, x: number, y: number, tint: string) {
  c.save();
  c.translate(x, y);
  c.fillStyle = INK;
  c.beginPath();
  c.moveTo(46, 0);
  c.bezierCurveTo(26, -17, 0, -17, -34, -15);
  c.lineTo(-34, 15);
  c.bezierCurveTo(0, 17, 26, 17, 46, 0);
  c.fill();
  c.beginPath();
  c.moveTo(-2, -14);
  c.quadraticCurveTo(-22, -34, -42, -36);
  c.lineTo(-38, -14);
  c.moveTo(-2, 14);
  c.quadraticCurveTo(-22, 34, -42, 36);
  c.lineTo(-38, 14);
  c.fill();
  c.fillStyle = tint;
  c.fillRect(-28, -3, 48, 6);
  c.fillRect(-46, -9, 9, 18);
  c.restore();
}

function qr(c: CanvasRenderingContext2D, text: string, x: number, y: number, size: number) {
  const code = encode(text, { ecc: 'M', border: 0 });
  const cell = size / code.size;
  c.fillStyle = '#fff';
  c.fillRect(x - 14, y - 14, size + 28, size + 28);
  c.fillStyle = INK;
  // Whole pixels, one path: no hairlines between the squares.
  c.beginPath();
  code.data.forEach((row, j) =>
    row.forEach((on, i) => {
      if (on) c.rect(x + i * cell, y + j * cell, cell + 0.35, cell + 0.35);
    }),
  );
  c.fill();
}

/** Rubber stamp for the first passengers. */
function stamp(c: CanvasRenderingContext2D, x: number, y: number, tint: string) {
  c.save();
  c.translate(x, y);
  c.rotate(-0.24);
  c.globalAlpha = 0.9;
  c.strokeStyle = tint;
  c.fillStyle = tint;
  c.lineWidth = 5;
  for (const r of [90, 62]) {
    c.beginPath();
    c.arc(0, 0, r, 0, Math.PI * 2);
    c.stroke();
    c.lineWidth = 2.5;
  }
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.font = title(28);
  const around = (text: string, from: number, dir: 1 | -1) => {
    // Each letter takes the arc its own width needs.
    const wide = [...text].map((ch) => (c.measureText(ch).width + 2.6) / 76);
    let at = -wide.reduce((x, y) => x + y, 0) / 2;
    [...text].forEach((ch, i) => {
      const a = from + dir * (at + wide[i]! / 2);
      at += wide[i]!;
      c.save();
      c.rotate(a);
      c.translate(0, dir * -76);
      c.fillText(ch, 0, 1);
      c.restore();
    });
  };
  around('Founding crew', 0, 1);
  around('Kepler-452b', 0, -1);
  c.font = title(50);
  c.fillText('ARK', 0, -11);
  c.font = title(34);
  c.fillText('100K', 0, 24);
  c.restore();
}

/** Draws the whole pass at (0,0) in its own units. Scale and move the canvas first. */
export function drawPass(c: CanvasRenderingContext2D, p: PassData, poster: HTMLImageElement | null) {
  const tint = tintOf(p.department);
  c.save();
  outline(c);
  c.fillStyle = PAPER;
  c.fill();
  c.clip();

  // Poster
  if (poster) {
    const sw = poster.naturalWidth;
    const sh = (sw * POSTER_H) / PASS_W;
    c.drawImage(poster, 0, Math.min(poster.naturalHeight - sh, poster.naturalHeight * cropOf(p.department)), sw, sh, 0, 0, PASS_W, POSTER_H);
  } else {
    c.fillStyle = '#131e35';
    c.fillRect(0, 0, PASS_W, POSTER_H);
  }
  const shade = c.createLinearGradient(0, 0, 0, 210);
  shade.addColorStop(0, 'rgb(11 19 34 / 0.82)');
  shade.addColorStop(1, 'rgb(11 19 34 / 0)');
  c.fillStyle = shade;
  c.fillRect(0, 0, PASS_W, 210);
  c.fillStyle = '#fff';
  c.textBaseline = 'alphabetic';
  c.font = title(100);
  c.fillText('ARK-100K', M - 3, 110);
  c.textAlign = 'right';
  c.font = body(27, 700);
  c.fillText('Boarding pass', PASS_W - M, 106);
  c.textAlign = 'left';

  // The hull's double stripe, in the colour of the job
  c.fillStyle = tint;
  c.fillRect(0, POSTER_H, PASS_W, 13);
  c.fillRect(0, POSTER_H + 19, PASS_W, 4);
  guilloche(c, tint, POSTER_H + 23, TEAR);

  // Route
  const ry = 716;
  c.fillStyle = INK;
  c.font = title(88);
  c.fillText('Earth', M, ry);
  const from = M + c.measureText('Earth').width + 28;
  const toW = c.measureText('Kepler-452b').width;
  c.fillText('Kepler-452b', PASS_W - M - toW, ry);
  const to = PASS_W - M - toW - 28;
  const mid = (from + to) / 2;
  c.strokeStyle = INK;
  c.lineWidth = 5;
  c.lineCap = 'round';
  c.setLineDash([0.1, 15]);
  c.beginPath();
  c.moveTo(from, ry - 27);
  c.lineTo(mid - 62, ry - 27);
  c.moveTo(mid + 64, ry - 27);
  c.lineTo(to, ry - 27);
  c.stroke();
  c.setLineDash([]);
  smallShip(c, mid, ry - 27, tint);

  const label = (text: string, x: number, y: number) => {
    c.fillStyle = SOFT;
    c.font = body(23);
    c.fillText(text, x, y);
    c.fillStyle = INK;
  };
  label('Passenger', M, 786);
  fit(c, passName(p), M - 2, 860, PASS_W - 2 * M, 88);

  // Pod, deck, job
  label('Pod', M, 926);
  c.font = title(104);
  c.fillText(formatPod(p.pod), M - 3, 1012);
  const deckX = M + 280;
  label('Deck', deckX, 926);
  c.font = title(104);
  c.fillText(String(p.deck), deckX - 3, 1012);
  const jobX = deckX + 160;
  label('Job', jobX, 926);
  fit(c, jobOf(p.department), jobX, 1012, PASS_W - M - jobX, 74);

  // Tear line
  c.strokeStyle = '#8f9bb0';
  c.lineWidth = 4;
  c.setLineDash([0.1, 13]);
  c.beginPath();
  c.moveTo(38, TEAR);
  c.lineTo(PASS_W - 38, TEAR);
  c.stroke();
  c.setLineDash([]);

  // Stub
  qr(c, p.link, M + 12, TEAR + 46, 174);
  const sx = M + 246;
  const founding = p.boardingNo !== null && p.boardingNo <= FOUNDING_CREW;
  const room = PASS_W - M - sx - (founding ? 176 : 0);
  c.fillStyle = INK;
  if (p.boardingNo !== null) fit(c, `Passenger ${passNumber(p.boardingNo)}`, sx, TEAR + 92, room, 62);
  else fit(c, `Pod ${formatPod(p.pod)}`, sx, TEAR + 92, room, 62);
  c.fillStyle = SOFT;
  c.font = body(23);
  let ty = TEAR + 138;
  if (p.boardedAt) {
    c.fillText(`Boarded ${passDate(p.boardedAt)}`, sx, ty);
    ty += 35;
  }
  // Only the sample on the home page has neither number nor date: its code opens booking.
  const invite = p.boardingNo === null && !p.boardedAt ? ['Scan to book', 'your own'] : ['Scan to take the', 'pod next door'];
  invite.forEach((line, i) => c.fillText(line, sx, ty + i * 31));
  if (founding) stamp(c, PASS_W - M - 82, TEAR + 134, tint);

  // Micro-print, the way tickets are protected against copying
  c.fillStyle = tint;
  c.font = body(8.5, 700);
  const micro = 'ARK-100K Kepler-452b ';
  c.fillText(micro.repeat(12), 0, PASS_H - 13);
  c.restore();
}

/** For screen readers: everything the picture says. */
export const describePass = (p: PassData) =>
  `Boarding pass. ${passName(p)}, pod ${formatPod(p.pod)}, deck ${p.deck}, ${jobOf(p.department)}. Earth to Kepler-452b.${p.boardingNo ? ` Passenger number ${p.boardingNo}.` : ''}`;
