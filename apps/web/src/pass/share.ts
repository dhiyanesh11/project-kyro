import { art } from '../lib/art';
import { drawPass, loadPassParts, loadPicture, PASS_H, PASS_W, type PassData } from './drawPass';

export const STORY_W = 1080;
export const STORY_H = 1920;

/** The public copy of a pass. */
export const passLink = (pod: number) => `${window.location.origin}/p/${pod}`;

/**
 * How a picture leaves this browser:
 *  share  the phone's own share sheet
 *  save   a download
 *  hold   browsers inside Instagram and Facebook block both, but let people press and hold a picture
 */
export type Exit = 'share' | 'save' | 'hold';

export function exitFor(): Exit {
  const ua = navigator.userAgent;
  if (/Instagram|FBAN|FBAV|FB_IAB|Line\//.test(ua)) return 'hold';
  const probe = new File([''], 'pass.png', { type: 'image/png' });
  if (window.matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: [probe] })) return 'share';
  return 'save';
}

/** A story-sized picture: the pass in front of the launch pad, clear of the bars Instagram draws over the top and bottom. */
export async function storyPicture(p: PassData): Promise<Blob> {
  const [poster, sky] = await Promise.all([loadPassParts(p.department), loadPicture(art('/ship/hero_tall.webp')).catch(() => null)]);
  const canvas = document.createElement('canvas');
  canvas.width = STORY_W;
  canvas.height = STORY_H;
  const c = canvas.getContext('2d')!;
  c.fillStyle = '#0b1322';
  c.fillRect(0, 0, STORY_W, STORY_H);
  if (sky) {
    const k = Math.max(STORY_W / sky.naturalWidth, STORY_H / sky.naturalHeight);
    const w = sky.naturalWidth * k;
    c.drawImage(sky, (STORY_W - w) / 2, 0, w, sky.naturalHeight * k);
    c.fillStyle = 'rgb(11 19 34 / 0.4)';
    c.fillRect(0, 0, STORY_W, STORY_H);
  }
  const w = 752;
  const k = w / PASS_W;
  const y = 262;
  const ticket = document.createElement('canvas');
  ticket.width = w;
  ticket.height = Math.ceil(PASS_H * k);
  const t = ticket.getContext('2d')!;
  t.scale(k, k);
  drawPass(t, p, poster);
  c.save();
  c.shadowColor = 'rgb(0 0 0 / 0.55)';
  c.shadowBlur = 60;
  c.shadowOffsetY = 24;
  c.drawImage(ticket, (STORY_W - w) / 2, y);
  c.restore();
  c.textAlign = 'center';
  c.fillStyle = '#fff';
  c.font = "800 78px 'Sofia Sans Extra Condensed', sans-serif";
  c.fillText('There’s a bed on it for you too', STORY_W / 2, y + PASS_H * k + 92);
  c.fillStyle = '#f2b632';
  c.font = '700 33px B612, sans-serif';
  c.fillText(p.link.replace(/^https?:\/\//, ''), STORY_W / 2, y + PASS_H * k + 148);
  return new Promise((ok, no) => canvas.toBlob((b) => (b ? ok(b) : no(new Error('No picture'))), 'image/jpeg', 0.93));
}

/** True when it left the browser; false when the person closed the share sheet. Throws if the browser refused. */
export async function sharePicture(file: File, link: string, name: string | null): Promise<boolean> {
  try {
    await navigator.share({ files: [file], text: `${name ? `${name} is` : 'I’m'} on the ARK-100K. The pod next door: ${link}` });
    return true;
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') return false;
    throw err;
  }
}

export function saveFile(file: File) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30_000);
}

export async function copyText(text: string): Promise<boolean> {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch {
    // Older in-app browsers: the clipboard through a hidden field.
    const t = document.createElement('textarea');
    t.value = text;
    t.style.cssText = 'position:fixed;opacity:0';
    document.body.append(t);
    t.select();
    const ok = document.execCommand('copy');
    t.remove();
    return ok;
  }
}
