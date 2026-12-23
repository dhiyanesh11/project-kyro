import { StrictMode } from 'react';
import { renderToString } from 'react-dom/server';
import { StaticRouter } from 'react-router-dom';
import { Site } from './App';
import { ErrorBoundary } from './components/ErrorBoundary';
import { preloadPage } from './routes';

/** Used by the build only (build/site.ts): one page as HTML, so its text is there before any script runs. */
export async function render(path: string): Promise<string> {
  await preloadPage(path);
  const html = renderToString(
    <StrictMode>
      <ErrorBoundary>
        <StaticRouter location={path}>
          <Site />
        </StaticRouter>
      </ErrorBoundary>
    </StrictMode>,
  );
  if (html.includes('<!--$!-->')) throw new Error(`${path}: part of the page was still loading when it was written`);
  // React puts hints for pictures in front. They belong in <head>, where build/site.ts already has the one that matters.
  return html.replace(/^(?:<link rel="preload"[^>]*>)+/, '');
}
