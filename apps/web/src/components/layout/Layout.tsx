import { useEffect, useState } from 'react';
import { Link, NavLink, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../../lib/auth';
import { INSTAGRAM, YOUTUBE } from '../../lib/site';
import { faceUrl } from '../../pass/theme';
import { HudPill } from '../HudPill';
import s from './Layout.module.css';

export function Layout() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const { pathname } = useLocation();

  useEffect(() => {
    setOpen(false);
    window.scrollTo({ top: 0 });
  }, [pathname]);

  return (
    <>
      <a href="#main" className="visually-hidden">
        Skip to content
      </a>
      <header className={s.header}>
        <div className={`container ${s.bar}`}>
          <Link to="/" className={s.logo}>
            ARK-100K
          </Link>
          <div className={s.hud}>
            <HudPill />
          </div>
          <button className={s.menuBtn} aria-expanded={open} aria-controls="site-nav" onClick={() => setOpen((v) => !v)} aria-label="Menu">
            <svg viewBox="0 0 22 16" aria-hidden>
              <path d={open ? 'M4 1l14 14M18 1L4 15' : 'M0 2h22M0 8h22M0 14h22'} />
            </svg>
          </button>
          <nav id="site-nav" className={`${s.nav} ${open ? s.navOpen : ''}`} aria-label="Main">
            <NavLink to="/ship">Visit</NavLink>
            {!user?.pod && <NavLink to="/book">Book</NavLink>}
            <NavLink to="/story">Story</NavLink>
            <NavLink to="/science">Science</NavLink>
            <NavLink to="/specs">The ship</NavLink>
            <NavLink to="/crew">Crew</NavLink>
          </nav>
          <div className={s.account}>
            {user ? (
              <Link to="/me" className={s.me}>
                {user.pod && <img src={faceUrl(user.pod.department)} alt="" width={240} height={200} />}
                <span>{user.username}</span>
              </Link>
            ) : (
              <>
                <Link to="/login" className={s.login}>
                  Log in
                </Link>
                <Link to="/join" className={s.signup}>
                  Sign up
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      <main id="main" className={s.main}>
        <Outlet />
      </main>
      <Footer />
    </>
  );
}

export function Footer() {
  return (
    <footer className={s.footer}>
      <div className={`container ${s.footerGrid}`}>
        <div>
          <p className={s.footerLead}>A story from @storiesbykyro</p>
          <p>The ship is fictional. The names on it are real people.</p>
        </div>
        <nav aria-label="Read more">
          <Link to="/story">The story so far</Link>
          <Link to="/pod-069">Pod 069</Link>
          <Link to="/kepler-452b">Kepler-452b</Link>
          <Link to="/science">The real science</Link>
          <Link to="/making">How it was built</Link>
        </nav>
        <nav aria-label="Watch the story">
          <a href={YOUTUBE} target="_blank" rel="noopener noreferrer">
            Watch on YouTube
          </a>
          <a href={INSTAGRAM} target="_blank" rel="noopener noreferrer">
            Follow on Instagram
          </a>
        </nav>
        <nav aria-label="About this site">
          <Link to="/about">About</Link>
          <Link to="/contact">Contact</Link>
          <Link to="/privacy">Privacy</Link>
          <Link to="/terms">Terms</Link>
        </nav>
      </div>
    </footer>
  );
}

/** Full-bleed layout for the 3D pages. */
export function BareLayout() {
  return <Outlet />;
}
