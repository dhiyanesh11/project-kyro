import type { ApiError } from '@ark/shared';

const BASE = `${import.meta.env.VITE_API_URL ?? ''}/api/v1`;

export class HttpError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiError,
  ) {
    super(body.message);
  }
}

let csrfToken: string | null = null;
let refreshing: Promise<boolean> | null = null;

async function ensureCsrf(): Promise<string> {
  if (csrfToken) return csrfToken;
  const res = await fetch(`${BASE}/auth/csrf`, { credentials: 'include' });
  csrfToken = ((await res.json()) as { csrfToken: string }).csrfToken;
  return csrfToken;
}

/** One refresh at a time per tab; concurrent 401s wait for the same attempt. */
function refreshSession(): Promise<boolean> {
  refreshing ??= raw('POST', '/auth/refresh')
    .then((r) => r.ok)
    .catch(() => false)
    .finally(() => {
      refreshing = null;
    });
  return refreshing;
}

async function raw(method: string, path: string, body?: unknown): Promise<Response> {
  const headers: Record<string, string> = {};
  if (method !== 'GET') headers['x-csrf-token'] = await ensureCsrf();
  if (body !== undefined) headers['content-type'] = 'application/json';
  return fetch(`${BASE}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

async function request<T>(method: string, path: string, body?: unknown, retry = true): Promise<T> {
  let res = await raw(method, path, body);
  if (res.status === 403 && retry) {
    const err = (await res.clone().json().catch(() => null)) as ApiError | null;
    if (err?.error === 'csrf') {
      csrfToken = null;
      return request(method, path, body, false);
    }
  }
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    if (await refreshSession()) res = await raw(method, path, body);
  }
  if (res.status === 204) return undefined as T;
  const data = (await res.json().catch(() => ({ error: 'network', message: 'Connection problem. Try again.' }))) as T | ApiError;
  if (!res.ok) throw new HttpError(res.status, data as ApiError);
  return data as T;
}

export const api = {
  get: <T>(path: string) => request<T>('GET', path),
  post: <T>(path: string, body?: unknown) => request<T>('POST', path, body ?? {}),
  patch: <T>(path: string, body: unknown) => request<T>('PATCH', path, body),
  del: <T>(path: string, body?: unknown) => request<T>('DELETE', path, body),
  streamUrl: (path: string) => `${BASE}${path}`,
};

export function errorMessage(err: unknown): string {
  return err instanceof HttpError ? err.body.message : 'Connection problem. Try again.';
}

export function fieldErrors(err: unknown): Record<string, string> {
  return err instanceof HttpError ? (err.body.fields ?? {}) : {};
}
