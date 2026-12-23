import { useEffect, useRef, useState, type ReactNode } from 'react';

/** Loads its contents just before they scroll into view, so the first screen stays light. */
export function WhenNear({ className, children }: { className?: string; children: ReactNode }) {
  const box = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(false);
  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const io = new IntersectionObserver((e) => e.some((x) => x.isIntersecting) && setNear(true), { rootMargin: '500px' });
    io.observe(el);
    return () => io.disconnect();
  }, []);
  return (
    <div ref={box} className={className}>
      {near && children}
    </div>
  );
}
