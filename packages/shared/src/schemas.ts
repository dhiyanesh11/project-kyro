import { z } from 'zod';
import { DEPARTMENT_SLUGS, SPOTS, TOTAL_PODS } from './canon.js';
import { isBlockedName } from './moderation.js';

/** People type their name the way they write it elsewhere: "@_asha_". The @ is not part of it. */
const withoutAt = (v: string) => v.replace(/^@/, '');

/**
 * The same names Instagram allows, so people can use the one they already have: letters, numbers, _ and .
 * anywhere, except a dot at either end or two dots in a row.
 */
export const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .transform(withoutAt)
  .pipe(
    z
      .string()
      .min(3, 'At least 3 characters')
      .max(20, 'At most 20 characters')
      .regex(/^[a-z0-9_.]+$/, 'Use only letters, numbers, _ and .')
      .refine((v) => !/^\.|\.$|\.\./.test(v), 'A dot can’t be first, last or twice in a row')
      .refine((v) => /[a-z0-9]/.test(v), 'Add a letter or a number')
      .refine((v) => !isBlockedName(v), 'That username is not available'),
  );

export const emailSchema = z.string().trim().toLowerCase().max(254).email('Enter a valid email');

/** OWASP: length over composition rules. Breach check happens server-side. */
export const passwordSchema = z.string().min(8, 'At least 8 characters').max(128, 'At most 128 characters');

export const dobSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, 'Use YYYY-MM-DD')
  .refine((v) => {
    const t = Date.parse(`${v}T00:00:00Z`);
    return Number.isFinite(t) && t < Date.now() && t > Date.parse('1900-01-01');
  }, 'Enter a real date');

export const otpCodeSchema = z.string().regex(/^\d{6}$/, 'Enter the 6-digit code');
export const challengeIdSchema = z.string().uuid();

const podNumber = z.number().int().min(1).max(TOTAL_PODS);

/** What a passenger chooses when booking a pod. */
export const bookingSchema = z.object({
  number: podNumber,
  department: z.enum(DEPARTMENT_SLUGS),
  showPublic: z.boolean().default(false),
});

export const signupSchema = z.object({
  username: usernameSchema,
  email: emailSchema,
  password: passwordSchema,
  dob: dobSchema,
  acceptTerms: z.literal(true, { error: 'Please accept the terms to board' }),
  /** Every account is a passenger: sign-up always books the seat this browser holds. */
  booking: bookingSchema,
  turnstileToken: z.string().max(4096).optional(),
});

export const loginSchema = z.object({
  identifier: z.string().trim().toLowerCase().min(3).max(254).transform(withoutAt),
  password: z.string().min(1).max(128),
  turnstileToken: z.string().max(4096).optional(),
});

export const otpVerifySchema = z.object({ challengeId: challengeIdSchema, code: otpCodeSchema });
export const otpResendSchema = z.object({ challengeId: challengeIdSchema });
export const forgotSchema = z.object({ email: emailSchema, turnstileToken: z.string().max(4096).optional() });
export const resetSchema = z.object({ challengeId: challengeIdSchema, code: otpCodeSchema, password: passwordSchema });

/** Hold a seat by number, or let the ship pick the best free one for a spot. */
export const holdSchema = z
  .object({ number: podNumber.optional(), spot: z.enum(SPOTS).optional() })
  .refine((v) => (v.number === undefined) !== (v.spot === undefined), 'Pick a pod number or a spot');

export const claimSchema = bookingSchema;

export const deleteAccountSchema = z.object({ password: z.string().min(1).max(128) });

export const adminShipSchema = z.object({ day: z.number().int().min(1).max(10_000) });

export type SignupInput = z.infer<typeof signupSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type ClaimInput = z.infer<typeof claimSchema>;
export type HoldInput = z.infer<typeof holdSchema>;
export type BookingInput = z.infer<typeof bookingSchema>;
