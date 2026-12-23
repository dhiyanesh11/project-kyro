import { useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { pageInfo } from '../lib/pages';

/** Tab title for the current page, spoken by screen readers when the page changes without a reload. */
export function PageMeta() {
  const { pathname } = useLocation();
  const first = useRef(true);
  const [spoken, setSpoken] = useState('');
  useEffect(() => {
    const { title } = pageInfo(pathname);
    document.title = title;
    if (first.current) first.current = false;
    else setSpoken(title.split(' | ')[0]!);
  }, [pathname]);
  return (
    <div className="visually-hidden" aria-live="polite">
      {spoken}
    </div>
  );
}
