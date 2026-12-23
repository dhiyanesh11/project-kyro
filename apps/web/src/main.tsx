import { watchForCrashes } from './lib/report';
import { recoverFromStaleChunks } from './lib/safe';
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import '@fontsource/b612/latin-400.css';
import '@fontsource/b612/latin-700.css';
import '@fontsource/sofia-sans-extra-condensed/latin-800.css';
import './styles/tokens.css';
import './styles/base.css';
import { App } from './App';

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
recoverFromStaleChunks();
watchForCrashes();
