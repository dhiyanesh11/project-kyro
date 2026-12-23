import type { ZodType } from 'zod';

/** An error that is safe to show to the client. Anything else becomes a generic 500. */
export class AppError extends Error {
  constructor(
    readonly status: number,
    readonly code: string,
    message: string,
    readonly fields?: Record<string, string>,
    readonly retryAfterSec?: number,
  ) {
    super(message);
  }
}

export const Errors = {
  unauthorized: () => new AppError(401, 'unauthorized', 'Please sign in again.'),
  forbidden: (msg = 'You can’t do that.') => new AppError(403, 'forbidden', msg),
  notFound: (msg = 'Not found.') => new AppError(404, 'not_found', msg),
  invalidCredentials: () => new AppError(401, 'invalid_credentials', 'Wrong username/email or password.'),
  invalidCode: () => new AppError(400, 'invalid_code', 'That code is wrong or expired.'),
  tooMany: (retryAfterSec: number, msg = 'Too many attempts. Try again later.') =>
    new AppError(429, 'rate_limited', msg, undefined, retryAfterSec),
};

/** Validate input with a shared zod schema; field errors map to a 400. */
export function parse<T>(schema: ZodType<T>, input: unknown): T {
  const result = schema.safeParse(input);
  if (result.success) return result.data;
  const fields: Record<string, string> = {};
  for (const issue of result.error.issues) {
    const key = issue.path.map(String).join('.') || '_';
    fields[key] ??= issue.message;
  }
  throw new AppError(400, 'invalid_input', 'Please fix the highlighted fields.', fields);
}
