import { Component, type ReactNode } from 'react';
import { report } from '../lib/report';
import { Button } from './ui';

/** A crash in one part (3D, a lazy page) never blanks the whole site. */
export class ErrorBoundary extends Component<{ children: ReactNode; fallback?: ReactNode }, { failed: boolean }> {
  override state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  override componentDidCatch(error: unknown) {
    console.error(error);
    report('crash', error);
  }
  override render() {
    if (!this.state.failed) return this.props.children;
    return (
      this.props.fallback ?? (
        <div role="alert" style={{ display: 'grid', gap: 14, placeContent: 'center', justifyItems: 'center', minHeight: '60dvh', padding: 24, textAlign: 'center' }}>
          <h2 style={{ margin: 0 }}>This part of the ship stopped working</h2>
          <p style={{ margin: 0 }}>Reload the page. If you were booking, your pod is still held.</p>
          <Button onClick={() => location.reload()}>Reload</Button>
          <a href="/">Back to the home page</a>
        </div>
      )
    );
  }
}
