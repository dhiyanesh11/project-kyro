import { useCallback, useEffect, useRef, useState } from 'react';
import { formatPod } from '@ark/shared';
import { Button } from '../components/ui';
import type { PassData } from './drawPass';
import { copyText, exitFor, saveFile, sharePicture, storyPicture, type Exit } from './share';
import s from './pass.module.css';

const LABEL: Record<Exit, string> = { share: 'Share my pass', save: 'Save the picture', hold: 'Share my pass' };

/** Two actions, never more: get the picture out, or copy the link. */
export function ShareActions({ data }: { data: PassData }) {
  const [exit] = useState(exitFor);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const [sheet, setSheet] = useState<string | null>(null);
  const [error, setError] = useState(false);
  const dialog = useRef<HTMLDialogElement>(null);
  const made = useRef<{ key: string; file: Promise<File> } | null>(null);
  const key = JSON.stringify(data);

  // Phones only open the share sheet straight after a tap, so the picture is made ahead of it.
  const picture = useCallback(() => {
    if (made.current?.key !== key) {
      const file = storyPicture(data).then((b) => new File([b], `ARK-100K pod ${formatPod(data.pod).replace(',', '')}.jpg`, { type: 'image/jpeg' }));
      file.catch(() => (made.current = null));
      made.current = { key, file };
    }
    return made.current.file;
  }, [key]); // eslint-disable-line react-hooks/exhaustive-deps -- key is data, by value

  useEffect(() => {
    if (exit === 'save') return;
    const t = setTimeout(() => void picture().catch(() => undefined), 1200);
    return () => clearTimeout(t);
  }, [exit, picture]);

  useEffect(() => {
    if (sheet) dialog.current?.showModal();
  }, [sheet]);

  const showSheet = async (file: File) => {
    const url = await new Promise<string>((ok) => {
      const r = new FileReader();
      r.onload = () => ok(r.result as string);
      r.readAsDataURL(file);
    });
    setSheet(url);
  };

  const send = async () => {
    setBusy(true);
    setError(false);
    try {
      const file = await picture();
      if (exit === 'save') saveFile(file);
      else if (exit === 'hold') await showSheet(file);
      else await sharePicture(file, data.link, data.name).catch(() => showSheet(file));
    } catch {
      setError(true);
    } finally {
      setBusy(false);
    }
  };

  const copy = async () => {
    if (!(await copyText(data.link))) return setError(true);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  };

  return (
    <div className={s.share}>
      <div className={s.two}>
        <Button onClick={send} disabled={busy}>
          {busy ? 'One moment' : LABEL[exit]}
        </Button>
        <Button variant="ghost" onClick={copy}>
          {copied ? 'Link copied' : 'Copy link'}
        </Button>
      </div>
      {error && <p role="alert">That didn’t work in this browser. A screenshot of the pass works too.</p>}
      {sheet && (
        <dialog ref={dialog} className={s.sheet} onClose={() => setSheet(null)} aria-label="Your pass as a picture">
          <p>Press and hold the picture to save it, then add it to your story.</p>
          <img src={sheet} alt="Your boarding pass, ready for a story" />
          <Button variant="cyan" wide onClick={() => dialog.current?.close()}>
            Done
          </Button>
        </dialog>
      )}
    </div>
  );
}
