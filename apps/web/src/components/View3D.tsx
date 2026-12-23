import { type ReactNode, useEffect, useRef, useState } from 'react';
import { report } from '../lib/report';
import { Button, ButtonLink } from './ui';
import { ErrorBoundary } from './ErrorBoundary';
import s from './View3D.module.css';

let works: boolean | undefined;
function canDraw3D(): boolean {
  if (works === undefined) {
    try {
      const gl = document.createElement('canvas').getContext('webgl2');
      works = !!gl;
      gl?.getExtension('WEBGL_lose_context')?.loseContext(); // hand the slot back
    } catch {
      works = false;
    }
    if (!works) report('webgl', 'WebGL 2 not available');
  }
  return works;
}

/**
 * Everything 3D sits in one of these. No 3D support: a picture and a way on.
 * Phone ran out of graphics memory: a button to start again instead of a black screen.
 */
export function View3D({ picture, quiet, children }: { picture: string; quiet?: boolean; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [lost, setLost] = useState(false);
  const ok = canDraw3D();

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    let timer: ReturnType<typeof setTimeout>;
    const onLost = (e: Event) => {
      e.preventDefault(); // lets the browser give the context back
      timer = setTimeout(() => {
        if (!el.isConnected) return; // leaving the page also releases it
        report('webgl', 'graphics context lost');
        setLost(true);
      }, 1500);
    };
    const onBack = () => {
      clearTimeout(timer);
      setLost(false);
    };
    el.addEventListener('webglcontextlost', onLost, true);
    el.addEventListener('webglcontextrestored', onBack, true);
    return () => {
      clearTimeout(timer);
      el.removeEventListener('webglcontextlost', onLost, true);
      el.removeEventListener('webglcontextrestored', onBack, true);
    };
  }, [ok]);

  if (!ok) {
    return (
      <div className={s.flat}>
        <img src={picture} alt="" />
        {!quiet && (
          <div className={s.note} role="status">
            <h2>This browser can’t show 3D</h2>
            <p>Open the page in Chrome or Safari to walk around. Booking works here too.</p>
            <ButtonLink to="/book" size="small">
              Book your pod
            </ButtonLink>
          </div>
        )}
      </div>
    );
  }
  return (
    <div className={s.box} ref={box}>
      <ErrorBoundary {...(quiet ? { fallback: <img className={s.behind} src={picture} alt="" /> } : {})}>{children}</ErrorBoundary>
      {lost && (
        <div className={s.note} role="alert">
          <h2>The 3D view stopped</h2>
          <p>Your phone ran low on graphics memory. Closing other apps helps.</p>
          <Button size="small" onClick={() => location.reload()}>
            Start it again
          </Button>
        </div>
      )}
    </div>
  );
}
