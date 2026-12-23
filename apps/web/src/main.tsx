import { watchForCrashes } from './lib/report';
import { recoverFromStaleChunks } from './lib/safe';
import { StrictMode } from 'react';
import { createRoot, hydrateRoot } from 'react-dom/client';
import '@fontsource/b612/latin-400.css';
import '@fontsource/b612/latin-700.css';
import '@fontsource/sofia-sans-extra-condensed/latin-800.css';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App';
import { preloadPage } from './routes';

recoverFromStaleChunks();
watchForCrashes();

const root = document.getElementById('root')!;
const app = (
  <StrictMode>
    <App />
  </StrictMode>
);
// Public pages arrive with their text already in place (see prerender.tsx): keep it on screen and bring it to life.
if (root.firstElementChild) {
  void preloadPage(location.pathname)
    .catch(() => undefined)
    .then(() => hydrateRoot(root, app));
} else createRoot(root).render(app);
