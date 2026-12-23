import { useEffect, useState } from 'react';
import type { ShipStatus } from '@ark/shared';
import { api } from './api';

/** Checking by request is slower but always works; the timing is spread so crowds don't arrive together. */
const POLL_MS = 30_000;
const jitter = (ms: number) => ms * (0.75 + Math.random() * 0.5);

let status: ShipStatus | null = null;
let source: EventSource | null = null;
let timer: ReturnType<typeof setTimeout> | undefined;
let polling = false;
const listeners = new Set<(s: ShipStatus) => void>();

function publish(next: ShipStatus): void {
  status = next;
  listeners.forEach((l) => l(next));
}

function poll(delay: number): void {
  clearTimeout(timer);
  timer = setTimeout(() => {
    api.get<ShipStatus>('/ship/status').then(publish, () => undefined).finally(() => {
      if (polling) poll(jitter(POLL_MS));
    });
  }, delay);
}

function stop(): void {
  clearTimeout(timer);
  polling = false;
  source?.close();
  source = null;
}

/** Some proxies hold back a live connection. Then this fills in the numbers, once. */
function fillIn(): void {
  setTimeout(() => {
    if (!status && source) api.get<ShipStatus>('/ship/status').then(publish, () => undefined);
  }, 4000);
}

/** Live connection first. If the server is full or a network blocks it, fall back to checking every 30 seconds. */
function start(): void {
  if (source || polling || document.hidden || listeners.size === 0) return;
  source = new EventSource(api.streamUrl('/ship/stream'), { withCredentials: true });
  source.addEventListener('status', (e) => publish(JSON.parse((e as MessageEvent<string>).data) as ShipStatus));
  fillIn();
  source.onerror = () => {
    if (source?.readyState !== EventSource.CLOSED) return; // the browser is already retrying
    source = null;
    polling = true;
    poll(status ? jitter(POLL_MS) : 0);
  };
}

// A tab nobody is looking at doesn't hold a connection open.
if (typeof document !== 'undefined') document.addEventListener('visibilitychange', () => (document.hidden ? stop() : start()));

/** Live ship counters: one connection per tab, shared by every component. */
export function useShipStatus(): ShipStatus | null {
  const [value, setValue] = useState<ShipStatus | null>(status);
  useEffect(() => {
    listeners.add(setValue);
    if (status) setValue(status);
    start();
    return () => {
      listeners.delete(setValue);
      if (listeners.size === 0) stop();
    };
  }, []);
  return value;
}
