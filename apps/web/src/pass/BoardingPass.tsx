import { useEffect, useRef, useState, type PointerEvent } from 'react';
import { describePass, drawPass, loadPassParts, PASS_H, PASS_W, type PassData } from './drawPass';
import s from './pass.module.css';

/**
 * The pass itself. The same drawing goes on screen and into the shared picture, so they can't drift apart.
 * `print` slides it out of the machine once, right after booking.
 */
export function BoardingPass({ data, print = false }: { data: PassData; print?: boolean }) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const card = useRef<HTMLDivElement>(null);
  const [ready, setReady] = useState(false);
  const { pod, deck, department, name, boardingNo, boardedAt, link } = data;

  useEffect(() => {
    let alive = true;
    void loadPassParts(department).then((poster) => {
      const el = canvas.current;
      if (!alive || !el) return;
      // About twice the size it is shown at, so small text stays sharp on phones.
      const k = Math.min(2, Math.max(1, window.devicePixelRatio)) * 0.62;
      el.width = Math.round(PASS_W * k);
      el.height = Math.round(PASS_H * k);
      const c = el.getContext('2d')!;
      c.imageSmoothingQuality = 'high';
      c.scale(k, k);
      drawPass(c, { pod, deck, department, name, boardingNo, boardedAt, link }, poster);
      setReady(true);
    });
    return () => {
      alive = false;
    };
  }, [pod, deck, department, name, boardingNo, boardedAt, link]);

  const tilt = (e: PointerEvent<HTMLDivElement>) => {
    if (e.pointerType !== 'mouse' || !card.current) return;
    const r = e.currentTarget.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5;
    const y = (e.clientY - r.top) / r.height - 0.5;
    card.current.style.setProperty('--rx', `${(-y * 7).toFixed(2)}deg`);
    card.current.style.setProperty('--ry', `${(x * 9).toFixed(2)}deg`);
    card.current.style.setProperty('--shine', `${(50 + x * 90).toFixed(1)}%`);
    card.current.style.setProperty('--lit', '1');
  };
  const rest = () => {
    for (const v of ['--rx', '--ry', '--shine', '--lit']) card.current?.style.removeProperty(v);
  };

  return (
    <div className={`${s.machine} ${print ? s.print : ''} ${ready ? s.ready : ''}`} onPointerMove={tilt} onPointerLeave={rest}>
      {print && <div className={s.slot} aria-hidden />}
      <div className={s.feed}>
        <div className={s.card} ref={card}>
          <canvas ref={canvas} role="img" aria-label={describePass(data)} width={PASS_W} height={PASS_H} />
          <i className={s.foil} aria-hidden />
        </div>
      </div>
    </div>
  );
}
